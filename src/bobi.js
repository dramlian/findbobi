// Gradsey the duck and Bobi the cat in the city: the duck waits at the lookout, leads the way to the temple, is turned back into Bobi there, and Bobi then rides on her shoulder.
// The story itself is in quest.js; this file only moves the animal about.
import { cat, duck, newMesh } from './story/figures.js';
import { BOBI, GRADSEY } from './story/looks.js';
import { LX, L3, L4, MONK } from './city.js';
const START = { x: LX + 2.4, z: L3 + 4.2 }, SPOT = { x: MONK.x + 1.7, z: MONK.z + 1.5 }, PATH = [[LX, L3 - .5], [LX, L4 - 3], [LX + 2.4, -424], [LX + 2.4, -435], [SPOT.x, SPOT.z]], CALLS = ['Kvak!', 'Kvak! Kvak!', 'Kvaaak!'];

const shoulder = p => ({ x: p.x - Math.cos(p.a) * .19, y: p.y + UP, z: p.z + Math.sin(p.a) * .19 }), UP = 1.36;

// the comic's figures, without the marks its ink outlines need
const plain = f => { const m = newMesh(); f(m); for (let i = 0; i < m.n; i++) m.f.fill(0, i * 16 + 13, i * 16 + 16); return m; };
export const animals = () => ({ duck: plain(m => duck(m, GRADSEY)), cat: plain(m => cat(m, BOBI, { style: 'sit', size: .8 })), leap: plain(m => cat(m, BOBI, { style: 'leap', size: .7, face: { eyes: 'wide' } })), perch: plain(m => cat(m, BOBI, { style: 'perch', size: .56, head: [-.12, 0, .05], face: { eyes: 'half' } })) });

export function createBobi({ body, player, city, actors, audio, say }) {
  const B = { duck: null, riding: false, there: false }; let at = 0, v = 0, hint = 6, hello = 0, idle = 4, magic = null;
  const gap = () => Math.hypot(B.duck.x - player.x, B.duck.z - player.z), turn = (p, a, k) => { const t = a - p.a; p.a += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, k); }, look = (p, dt) => turn(p, Math.atan2(player.x - p.x, player.z - p.z), dt * 6);
  const put = (x, z) => { if (B.duck) Object.assign(B.duck, { x, z }); else B.duck = actors.spawn({ k: 0, v: 0, x, z, a: 0, size: 1.12, mesh: 'duck', script: true, duck: true }); };
  const drop = () => { if (B.duck) actors.peds.splice(actors.peds.indexOf(B.duck), 1); B.duck = null; };
  B.go = () => { at = 0; v = 0; hint = 7; B.there = false; };

  // the monk's spell; then() runs when Bobi has settled on her shoulder
  B.magic = then => { magic = { t: 0, then, cat: false }; };
  Object.defineProperty(B, 'busy', { get: () => !!magic });
  B.spot = () => magic && magic.t < 4.4 && B.duck ? { x: B.duck.x, z: B.duck.z, r: .5 + Math.min(magic.t, 3.2) * .55 + (magic.t > 3.2 ? (magic.t - 3.2) * 6 : 0), c: magic.t > 3.2 ? [1, .95, .6] : [.45, 1, .55] } : null;
  function spell(dt) {
    const g = magic, p = B.duck, was = g.t; g.t += dt; p.moving = 0; { const a = Math.atan2(player.x - p.x, player.z - p.z), t = a + (body.third ? .55 : 0) - player.yaw; if (g.t < 5) player.yaw += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 3), player.pitch += (-.22 - player.pitch) * Math.min(1, dt * 3); }
    if (g.t < 3.2) { p.up = Math.sin(Math.min(1, g.t / 2.6) * Math.PI / 2) * 1.1; p.a += dt * g.t * 7; if (was % .4 > g.t % .4) audio.chime(g.t / 3.2); if (was < .6 && g.t >= .6) { audio.quack(); say('Kvak?!', 1.5); } return; }
    if (!g.cat) { g.cat = true; p.mesh = 'cat'; p.size = 1; p.a = Math.atan2(player.x - p.x, player.z - p.z); audio.bell(); audio.meow(); say('Mňau!', 2.5); }
    if (g.t < 5) { p.up = Math.max(0, 1.1 - (g.t - 3.2) * 2.2); if (g.t > 4) look(p, dt); return; }
    if (!g.from) { g.from = [p.x, p.z]; p.mesh = 'leap'; } const k = Math.min(1, (g.t - 5) / .75), to = shoulder({ x: player.x, y: 0, z: player.z, a: body.a }); p.x = g.from[0] + (to.x - g.from[0]) * k; p.z = g.from[1] + (to.z - g.from[1]) * k; p.up = player.y - city.groundY(p.x, p.z) + UP * k + Math.sin(k * Math.PI) * .8; p.a = Math.atan2(player.x - g.from[0], player.z - g.from[1]);
    if (k >= 1) { drop(); B.riding = true; audio.meow(); const f = g.then; magic = null; f(); }
  }

  B.update = (dt, stage, away) => {
    if (magic) return spell(dt); B.riding = ['home', 'end'].includes(stage); if (!['duck', 'follow', 'monk', 'tea', 'bring'].includes(stage)) return drop();
    if (!B.duck) { if (['duck', 'follow'].includes(stage)) put(START.x, START.z), at = 0; else put(SPOT.x, SPOT.z); }
    const p = B.duck, d = gap(); p.moving = 0; p.roll = 0; hello -= dt; if (p.talk > 0) { p.talk -= dt; v = 0; look(p, dt); return; }
    if (stage !== 'follow') { v = 0; if (d < 9) look(p, dt); if (d < 16 && Math.abs(player.y - city.groundY(p.x, p.z)) < 3 && hello <= 0) { hello = stage === 'duck' ? 7 : 26; audio.quack(); say(stage === 'duck' ? 'Kvak?' : 'Kvak.', 2); } return; }
    // leading the way, the same manners as Ming: waits when she falls behind
    const ahead = player.z < p.z - 3, want = away ? 0 : ahead ? 8.4 : d > 13 ? 0 : d < 4.5 ? 8.2 : d < 8 ? 4.8 : 3.4; v += Math.max(-14 * dt, Math.min(9 * dt, want - v)); hint -= dt; idle -= dt;
    if (d > 9 && !ahead && !away && hint <= 0 && d < 90) { hint = 13; audio.quack(); say(`${CALLS[Math.random() * CALLS.length | 0]}\n(Čaká na teba. Drž Shift a bež za ním!)`, 4); }
    if (want === 0 && v < .1 || v <= 0) { v = 0; look(p, dt); return; }
    let step = v * dt; while (step > 0 && at < PATH.length) { const [gx, gz] = PATH[at], x = gx - p.x, z = gz - p.z, q = Math.hypot(x, z); if (q < .05) { at++; continue; } const s = Math.min(q, step); p.x += x / q * s; p.z += z / q * s; step -= s; p.ph += s * 9; turn(p, Math.atan2(x, z), dt * 9); if (s === q) at++; }
    p.moving = 1; p.roll = Math.sin(p.ph * .5) * .16; if (idle <= 0 && d < 12) { idle = 9; audio.quack(); say('Kvak!', 1.5); } if (at >= PATH.length) { B.there = true; audio.quack(); return true; }
  };
  // Bobi on her right shoulder, like a parrot: where to draw him, from the figure body.js gives
  B.perch = me => me && B.riding ? { ...shoulder(me), a: me.a + .12 } : null;
  return B;
}
