// The taxi job: people at the kerb raise their arms; they, or anybody walking nearby, run up to the taxi when it slows down, get in, call out the turns on the way and pay on arrival.
// State only; quest.js decides when there is work. The turns come from nav.js and always start from where the car really is.
import { PX, PZ, NI, NJ, RW, DIR, placeName } from './city.js';
import { direction } from './nav.js';
const pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HAILERS = 8, CALL = 32; // CALL: how far away somebody notices the taxi and comes running
const CHAT = ['Vy nie ste odtiaľto, však?', 'Dnes je hrozné teplo. Dá sa otvoriť okno?', 'Minulý taxikár celú cestu spieval. Vy radšej nie.', 'Idem na mahjong. Dnes určite vyhrám.', 'Kačicu? Najlepšia je pečená, hneď za rohom. Prečo sa tak mračíte?', 'Moja mačka ma ráno zobudila o piatej.', 'Šoférujete lepšie ako môj švagor. To nie je veľká pochvala.'];
const THANKS = ['Ďakujem, tu to je!', 'Výborne, presne tu.', 'Tak, sme doma. Ďakujem.', 'Ďakujem. Drobné si nechajte.'];
const SAY = { // [when the junction comes into sight, right before it]
  left: [['Na najbližšej križovatke doľava.', 'Tam vpredu doľava, prosím.', 'O chvíľu doľava.'], ['Teraz doľava!', 'Tu doľava!', 'Doľava, doľava!']],
  right: [['Na najbližšej križovatke doprava.', 'Tam vpredu doprava, prosím.', 'O chvíľu doprava.'], ['Teraz doprava!', 'Tu doprava!', 'Doprava, doprava!']],
  ahead: [['Stále rovno.', 'Cez križovatku rovno.', 'Tu pokračujte rovno.']], back: [['Musíme sa otočiť.', 'Otočte sa, prosím. Je to na druhú stranu.']]
};
const MISSED = ['Tam sme mali odbočiť! Nevadí.', 'Ale nie, to bolo tam! Dobre, inak.', 'Hm, táto cesta je nová aj pre mňa.'], PASSED = ['Stoj, stoj, už sme to prešli! Otočte sa.', 'To bolo tam vzadu! Musíme sa vrátiť.'];

export function createTaxi({ player, city, actors, ride, audio, say, paid }) {
  const J = { hailers: [], fare: null }, left = []; let wait = 0, rest = 1.5, empty = 0;
  const inTaxi = () => ride.car?.k === 'taxi', speed = c => Math.hypot(c.vx, c.vz), still = c => speed(c) < 1.3;
  // a clear place on the pavement at the kerb, between near and far metres from p; i, j, d = the stretch of road it is on
  function kerb(p, near, far) {
    for (let n = 0; n < 200; n++) {
      const i = Math.random() * (NI + 1) | 0, j = Math.random() * (NJ + 1) | 0, d = Math.random() * 4 | 0, ni = i + DIR[d][0], nj = j + DIR[d][1]; if (ni < 0 || nj < 0 || ni > NI || nj > NJ) continue;
      const t = ri(24, (d % 2 ? PZ : PX) - 22), lx = DIR[d][1], lz = -DIR[d][0], s = { i, j, d, x: i * PX + DIR[d][0] * t + lx * (RW + .6), z: j * PZ + DIR[d][1] * t + lz * (RW + .6), a: Math.atan2(-lx, -lz) }, q = dist(s, p); if (q < near || q > far) continue;
      let ok = !J.hailers.some(h => dist(h, s) < 25); for (const b of city.near(s.x, s.z)) if (b.y1 > .5 && b.y0 < 2 && s.x > b.x0 - .5 && s.x < b.x1 + .5 && s.z > b.z0 - .5 && s.z < b.z1 + .5) ok = false; if (ok) return s;
    }
    return null;
  }
  const gap = (c, p) => { const x = p.x - c.x, z = p.z - c.z, s = Math.sin(c.a), k = Math.cos(c.a); return Math.hypot(Math.max(0, Math.abs(x * s + z * k) - c.hl), Math.max(0, Math.abs(x * k - z * s) - c.hw)); }; // from the bodywork
  const clear = (a, b) => { const l = dist(a, b); for (let t = 1; t < l; t += 1) { const x = a.x + (b.x - a.x) * t / l, z = a.z + (b.z - a.z) * t / l; for (const s of city.near(x, z)) if (s.y1 > 1.2 && s.y0 < 1 && (s.x1 - s.x0 > .6 || s.z1 - s.z0 > .6) && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return false; } return true; }; // no wall between them
  const remove = p => { const i = actors.peds.indexOf(p); if (i >= 0) actors.peds.splice(i, 1); };
  const clearHailers = () => { J.hailers.forEach(remove); J.hailers.length = 0; };
  const drop = () => { J.fare = null; };
  J.stop = () => { clearHailers(); if (J.fare?.ped) remove(J.fare.ped); drop(); };

  // ---------- the passenger calling the way ----------
  const speak = (f, t, long = 6) => { f.quiet = 0; say(t, long); };
  function guide(f, c, dt) {
    const g = direction(c, f.to), w = f.way; f.quiet += dt;
    if (g.do !== 'stop' && g.do !== 'back' && g.far < 8 && g.key !== w?.key) return; // in the middle of a junction
    if (g.key !== w?.key || g.do !== w.do) { // a new stretch of road: wait until the car has settled on it
      f.settle = f.next === g.key + g.do ? f.settle + dt : 0; f.next = g.key + g.do; if (f.settle < .45) return;
      const missed = w && w.key !== g.key && ['left', 'right', 'ahead'].includes(w.do) && g.d !== w.want && g.do !== 'stop'; f.way = g; g.near = false;
      if (g.do === 'stop') speak(f, `Už sme skoro tam. Bude to na ${g.side === 'left' ? 'ľavej' : 'pravej'} strane.`); else if (g.passed) speak(f, pick(PASSED)); else { speak(f, (missed ? pick(MISSED) + '\n' : '') + pick(SAY[g.do][0])); }
      return;
    }
    if (!w.near && g.do === 'stop' && g.far < 12 + speed(c)) { w.near = true; speak(f, 'Tu! Zastavte v tom žltom kruhu, prosím.'); }
    else if (!w.near && SAY[g.do]?.[1] && g.far < 15 + speed(c) * 1.1) { w.near = true; speak(f, pick(SAY[g.do][1]), 4); }
    else if (f.quiet > 11) J.repeat();
    else if (!f.chatted && f.quiet > 5.5 && g.far > 26 && g.do !== 'stop') { f.chatted = true; say(pick(CHAT), 4); f.quiet = 4; }
  }
  J.repeat = () => { const f = J.fare, w = f?.way; if (!w || ride.car !== f.car) return; const g = direction(ride.car, f.to); if (g.key !== w.key) return; speak(f, g.do === 'stop' ? g.far < 14 ? 'Zastavte v žltom kruhu, prosím.' : `Ešte kúsok, na ${g.side === 'left' ? 'ľavej' : 'pravej'} strane.` : SAY[g.do][0][0]); };

  J.update = (dt, hired) => {
    for (let i = left.length - 1; i >= 0; i--) if (dist(left[i], player) > 120) { remove(left[i]); left.splice(i, 1); } // passengers who have walked off
    const f = J.fare, c = ride.car;
    if (!hired) { if (f || J.hailers.length) J.stop(); return; }
    if (f) {
      if (f.phase === 'board') { // walks over to the car
        const p = f.ped, dx = f.car.x - p.x, dz = f.car.z - p.z, q = Math.hypot(dx, dz) || 1, near = gap(f.car, p); f.t += dt;
        if (c !== f.car || q > CALL + 18) { p.script = p.cross = false; if (f.own) p.cross = true; else { p.hail = true; J.hailers.push(p); } rest = 1; return drop(); } // the taxi got away
        if (near < .9 && speed(c) < 4) { remove(p); audio.door(); f.phase = 'ride'; f.ped = null; f.to = kerb(f.car, 110, 260) || kerb(f.car, 60, 400); f.spot = { x: f.to.x + Math.sin(f.to.a) * 2.6, z: f.to.z + Math.cos(f.to.a) * 2.6, r: 4 }; f.stood = 0; f.pay = 20 + Math.round(dist(f.car, f.to) / 20); f.quiet = f.settle = 0; f.hello = 3.2; say(`Dobrý deň! ${placeName(f.to.x, f.to.z)[0]}, prosím.\nNepoznáte to? Nevadí, budem vás navigovať.`, 5); return; }
        p.cross = true; if (near > .6) { const s = Math.min(6.5 * dt, near); p.x += dx / q * s; p.z += dz / q * s; p.ph += s * 3; p.moving = 1; } p.a = Math.atan2(dx, dz); return;
      }
      if (f.car.mode === 'ai') { say('Zákazník nechcel čakať a odišiel.', 4); return drop(); } // left behind so long that the taxi drove off
      if (c !== f.car) return;
      // out in the yellow circle, or after a moment wherever she has stopped close enough: the circle may be blocked
      const off = dist(c, f.spot); f.stood = off < 18 && still(c) ? f.stood + dt : 0;
      if (off < 6.5 && speed(c) < 4 || f.stood > 1.2) {
        const q = dist(c, f.to) || 1, k = Math.max(c.hw + .5, q * .5);
        const out = actors.walker({ ...f.look, rode: true, x: c.x + (f.to.x - c.x) / q * k, z: c.z + (f.to.z - c.z) / q * k }); if (!f.own) left.push(out); rest = 3; audio.door(); audio.bell(); say(`${pick(THANKS)}\n+ $${f.pay}`, 4); const pay = f.pay; drop(); return paid(pay);
      }
      if (f.hello > 0) f.hello -= dt; else guide(f, c, dt); return;
    }
    if (!inTaxi()) { rest = 1.5; return clearHailers(); }
    for (let i = J.hailers.length - 1; i >= 0; i--) if (dist(J.hailers[i], c) > 230) { remove(J.hailers[i]); J.hailers.splice(i, 1); }
    if ((wait -= dt) <= 0 && J.hailers.length < HAILERS) { wait = .3; const s = kerb(c, 40, 180); if (s) J.hailers.push(actors.spawn({ k: Math.random() * 4 | 0, x: s.x, z: s.z, a: s.a, a0: s.a, x0: s.x, z0: s.z, idle: true, hail: true })); }
    if ((rest -= dt) > 0 || speed(c) > 9) return; // slow enough: whoever is nearest comes running
    let p = null, bd = CALL; for (const o of actors.peds) { if (!(o.hail || !o.idle && !o.script && !o.sit && !o.rode && !o.lane2) || o.talk > 0 || o.z < -9) continue; const d = dist(o, c); if (d < bd && clear(o, c)) { bd = d; p = o; } }
    if (!p) { rest = .4; if (++empty > 5) { empty = 0; const s = kerb(c, 10, 30); if (s) { p = actors.spawn({ k: Math.random() * 4 | 0, x: s.x, z: s.z, a: s.a, a0: s.a, x0: s.x, z0: s.z, idle: true, hail: true }); J.hailers.push(p); } } if (!p) return; } empty = 0; // an empty street: somebody turns up after all
    const own = !p.hail; if (!own) J.hailers.splice(J.hailers.indexOf(p), 1); clearHailers(); p.hail = false; p.script = true; say('「的士！的士！」\nTaxi! Taxi! Počkajte!', 2.5);
    J.fare = { phase: 'board', ped: p, own, car: c, t: 0, look: { k: p.kind, v: p.v, t1: p.t1, t2: p.t2, size: p.size } };
  };
  J.spot = () => { const f = J.fare; return f?.phase === 'ride' && ride.car === f.car && dist(f.spot, f.car) < 90 ? f.spot : null; }; // the circle to stop in, once it is close
  J.inTaxi = inTaxi;
  return J;
}
