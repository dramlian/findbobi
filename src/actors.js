// Vehicles, pedestrians, boats and the airliner.
import { Mesh, rng, modelMat } from './gl.js';
import { SPEC, carMesh, busMesh, truckMesh, cockpitMesh, steeringMesh, needleMesh } from './vehicles.js';
import { pedMesh, heroMesh, monkMesh, VARIANTS } from './people.js';
import { animals } from './bobi.js';
import { meals } from './eat.js';
import { PX, PZ, NI, NJ, RW, EX, DIR, CURB, QUAY, PIER, EZ, TAXI } from './city.js';
const R = rng(77), pick = a => a[R() * a.length | 0], ri = (a, b) => a + R() * (b - a);
const RV = rng(4242); // looks only: must not disturb R, which lays out the traffic
const GLASS = [.16, .2, .23], DARK = [.1, .1, .1], WHITE = [1, 1, 1];

// ---------- models (forward = +z). mesh.ex = [limb swing, pivot height, tint slot] ----------
function planeMesh() {
  const m = new Mesh(), c = [.92, .93, .94], red = [.75, .14, .12], q = [.7, .72, .74], Rf = 3.2; // nose at +z
  m.tube([0, 0, -22], [0, 0, 24], Rf, Rf, 12, c); m.tube([0, 0, 24], [0, -.6, 33], Rf, .5, 12, c); m.tube([0, 0, -22], [0, 1.8, -36], Rf, .4, 12, c);
  for (const s of [-1, 1]) { m.quad([s * 3.23, .2, -30], [s * 3.23, .2, 26], [s * 3.23, 1, 26], [s * 3.23, 1, -30], 0, red); for (let z = -18; z < 24; z += 2.4) m.box(s * 3.2 - .08, 1.2, z, s * 3.2 + .08, 1.75, z + .9, [1, .9, .6], 0, .7);
    const wing = (z0, z1, x, zt, ct, y, yt, col) => { for (const o of [0, .5]) m.quad([s * 2, y + o, z1], [s * x, yt + o * .4, zt - ct], [s * x, yt + o * .4, zt], [s * 2, y + o, z0], 0, col); }; wing(9, -5, 31, -13, 4, -1.6, 1.6, q); wing(-27, -34, 11, -35, 3, 1.5, 2.6, q);
    for (const [x, z] of [[11, 4], [20, -3]]) { m.tube([s * x, -2.6, z - 3], [s * x, -2.6, z + 3], 1, 1.35, 8, q); m.box(s * x - .2, -2, z - 2, s * x + .2, -.4, z + 1, q); }
    m.box(s * 3.5 - .15, -6, -3, s * 3.5 + .15, -2, -2.6, [.4, .4, .4]); m.tube([s * 3.5 - .5, -6, -2.8], [s * 3.5 + .5, -6, -2.8], .8, .8, 8, DARK); m.box(s * 3 - .5, -2, 5, s * 3 + .5, -1.4, 5.6, [1, 1, .9], 0, 1); }
  m.box(-.15, -6, 23, .15, -3, 23.4, [.4, .4, .4]); m.tube([-.5, -6, 23.2], [.5, -6, 23.2], .7, .7, 8, DARK); m.hexa(2.5, [-.3, .3, -34, -24], 13, [-.12, .12, -38, -34], red); return m;
}
function ferryMesh() { const m = new Mesh(), g = [.12, .34, .24], w = [.93, .92, .86]; m.hexa(-1, [-3.5, 3.5, -13, 13], 1.6, [-4.4, 4.4, -17, 17], g); m.box(-4, 1.6, -14, 4, 4, 14, g); m.box(-4.2, 4, -15, 4.2, 4.25, 15, w); m.box(-3.9, 4.25, -13, 3.9, 6.6, 13, w); m.box(-4.2, 6.6, -14, 4.2, 6.85, 14, w); for (const s of [-1, 1]) for (let z = -12; z < 12; z += 2.2) { m.box(s * 3.9 - .06, 4.9, z, s * 3.9 + .06, 6.1, z + 1.6, [1, .85, .55], 0, .75); m.box(s * 4 - .06, 2.4, z, s * 4 + .06, 3.5, z + 1.6, [1, .85, .55], 0, .6); } for (const z of [-10, 10]) m.box(-1.5, 6.85, z - 1.4, 1.5, 9, z + 1.4, w); m.tube([0, 6.8, 0], [0, 11, 0], 1.1, 1, 8, g); return m; }
function junkMesh() { const m = new Mesh(), h = [.36, .22, .13]; m.hexa(-.8, [-1.6, 1.6, -6, 6], 1.4, [-2.4, 2.4, -8, 8.5], h); m.hexa(1.4, [-2.3, 2.3, -8, -4], 3.4, [-2.1, 2.1, -8.5, -4.2], h); for (const [z, H, l] of [[0, 14, 6], [5.5, 9, 3.8], [-6, 7.5, 2.8]]) { m.tube([0, 1, z], [0, H, z], .16, .08, 5, [.45, .33, .2]); const n = 5; for (let i = 0; i < n; i++) { const y = 2.6 + (H - 3) * i / n, e = 2.6 + (H - 3) * (i + 1) / n, a = l * (1 - .1 * i), b = l * (.9 - .1 * i) * (i === n - 1 ? .55 : 1), k = i % 2 ? .95 : .8; m.quad([.1, y, z - a * .75], [.1, y, z + a * .35], [.1, e, z + b * .35], [.1, e, z - b * .75], 0, [.62 * k, .24 * k, .15 * k]); m.box(.05, y - .04, z - a * .78, .15, y + .04, z + a * .38, [.4, .3, .2]); } } m.box(-.1, 3.5, -8.4, .1, 3.8, -8.2, [1, .8, .4], 0, 1); return m; }
function shipMesh() { const m = new Mesh(); m.hexa(-2, [-8, 8, -50, 50], 8, [-9, 9, -54, 60], [.2, .22, .26]); m.box(-9.1, 0, -51, 9.1, 1.4, 52, [.55, .15, .12]); m.box(-7, 8, -50, 7, 20, -36, [.92, .91, .86]); m.tube([0, 20, -44], [0, 27, -44], 2.4, 2.2, 8, [.75, .3, .15]); for (let z = -25; z < 45; z += 14) { m.box(-7, 8, z, 7, 10, z + 9, [.5, .4, .3]); m.tube([0, 8, z + 11], [0, 21, z + 11], .4, .3, 5, [.8, .7, .45]); } for (let x = -6; x < 6; x += 2) for (const y of [11, 14, 17]) m.box(x, y, -36, x + 1.1, y + 1, -35.9, [1, .85, .5], 0, 1); return m; }

export const LINES = [['早晨！', 'Dobré ráno!'], ['食咗飯未呀？', 'Už ste jedli?'], ['今日好熱呀。', 'Dnes je ale horúco.'], ['唔該借借！', 'S dovolením, nech prejdem!'], ['架飛機飛得好低呀！', 'To lietadlo letí tak nízko!'], ['夜市嗰邊好多嘢食。', 'Na nočnom trhu je kopa dobrého jedla.'], ['我趕住搭渡輪。', 'Ponáhľam sa na trajekt.'], ['屋租又加喇……', 'Nájomné zase išlo hore…'], ['你識唔識打麻雀呀？', 'Viete hrať mahjong?'], ['去間廟度拜吓啦。', 'Zájdite sa pokloniť do chrámu.'], ['海傍啲風好舒服。', 'Na nábreží tak príjemne fúka.'], ['平啲得唔得呀？', 'Nedáte to lacnejšie?'], ['今晚啲霓虹燈好靚。', 'Neóny sú dnes večer nádherné.'], ['小心架巴士呀！', 'Pozor na autobus!'], ['飲杯凍奶茶先。', 'Najprv si dám ľadový čaj s mliekom.'], ['我個仔想做明星。', 'Môj syn chce byť filmová hviezda.'], ['聽日可能打風。', 'Zajtra možno príde tajfún.']];

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = v; } return o; };
const local = (x, y, z, tilt, spin) => { const c = Math.cos(tilt), s = Math.sin(tilt), k = Math.cos(spin), n = Math.sin(spin); return new Float32Array([k, c * n, s * n, 0, -n, c * k, s * k, 0, 0, -s, c, 0, x, y, z, 1]); };

// ---------- simulation ----------
const CYCLE = 26, left = d => [DIR[d][1], -DIR[d][0]], GAP = 9, LANE = 1.85;
export const signal = t => { t %= CYCLE; return { ew: t < 10 ? 2 : t < 12 ? 1 : 0, ns: t >= 13 && t < 23 ? 2 : t >= 23 && t < 25 ? 1 : 0, walkX: t >= 13 && t < 16, walkZ: t < 3 }; };
const inside = (i, j) => i >= 0 && j >= 0 && i <= NI && j <= NJ;
const laneAt = (i, j, d, t) => { const l = left(d); return [i * PX + DIR[d][0] * t + l[0] * LANE, j * PZ + DIR[d][1] * t + l[1] * LANE]; };
const segLen = d => (d % 2 ? PZ : PX) - 2 * GAP;

export function createActors(gl, city) {
  const up = m => m.upload(gl), looks = (k, sit) => Array.from({ length: VARIANTS }, (_, v) => up(pedMesh(k, sit, v)));
  const M = { taxi: up(carMesh(SPEC.sedan, { roof: [.74, .75, .77], taxi: true })), sedan: up(carMesh(SPEC.sedan)), lux: up(carMesh(SPEC.lux)), hatch: up(carMesh(SPEC.hatch)), coupe: up(carMesh(SPEC.coupe)), van: up(carMesh(SPEC.van)), mini: up(carMesh(SPEC.mini, { paint: [.88, .82, .62], band: [.72, .08, .07] })), bus: up(busMesh()), truck: up(truckMesh(ri)),
    cock: Object.fromEntries(Object.entries(SPEC).map(([k, o]) => [k, up(cockpitMesh(o))])), wheel: up(steeringMesh()), bigWheel: up(steeringMesh(1.35)), needle: up(needleMesh()), peds: [0, 1, 2, 3, 4, 5].map(k => looks(k)), sit: [0, 1, 2, 3].map(k => looks(k, true)), hero: up(heroMesh()), monk: up(monkMesh()), ...Object.fromEntries(Object.entries({ ...animals(), ...meals() }).map(([k, m]) => [k, up(m)])), wave: [0, 1, 2, 3].map(k => Array.from({ length: VARIANTS }, (_, v) => up(pedMesh(k, false, v, undefined, true)))), plane: up(planeMesh()), ferry: up(ferryMesh()), junk: up(junkMesh()), ship: up(shipMesh()) };
  const KIND = { taxi: [2.3, .88, 9.5], sedan: [2.3, .88, 9], lux: [2.6, .93, 9], hatch: [1.95, .82, 9], coupe: [2.3, .89, 11], van: [2.35, .89, 8.5], mini: [2.9, 1.01, 10.5], bus: [4.9, 1.24, 7.5], truck: [3.1, 1.06, 7.5] };
  const PAINT = [[.78, .72, .58], [.8, .79, .74], [.22, .33, .5], [.38, .09, .09], [.62, .46, .16], [.16, .27, .2], [.6, .61, .62], [.4, .27, .17], [.5, .62, .66], [.09, .09, .1], [.62, .13, .08]];
  const make = (k, o) => { const [hl, hw, v] = KIND[k]; return { k, mesh: M[k], hl, hw, vmax: v * ri(.88, 1.1), v: 0, turn: null, tint: k === 'taxi' ? [.66, .05, .04] : pick(PAINT), x: 0, y: 0, z: 0, a: 0, stuck: 0, ghost: 0, off: 0, spin: 0, steer: 0, brake: 0, roll: 0, mode: 'ai', ...o }; };
  const cars = [], peds = [], order = ['taxi', 'sedan', 'bus', 'taxi', 'mini', 'hatch', 'lux', 'taxi', 'van', 'sedan', 'coupe', 'truck'];
  for (let j = 0, n = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++) for (let d = 0; d < 4; d++) {
    if (!inside(i + DIR[d][0], j + DIR[d][1]) || R() > .48) continue; const k = order[n++ % order.length];
    cars.push(make(k, { i, j, d, s: ri(6, segLen(d) - 8) }));
  }
  // cars parked at the kerb, free to take
  const park = (k, i, j, d, t) => { const l = left(d); cars.push(make(k, { mode: 'parked', curb: true, i, j, d, s: 0, x: i * PX + DIR[d][0] * t + l[0] * 4.02, z: j * PZ + DIR[d][1] * t + l[1] * 4.02, a: Math.atan2(DIR[d][0], DIR[d][1]) })); };
  park('coupe', 3, 0, 0, 15); park('lux', 3, 0, 0, 22); park('hatch', 1, 3, 1, 17); park('coupe', 1, 3, 3, 16); park('sedan', 2, 5, 0, 20);
  for (let j = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++) for (let d = 0; d < 4; d++) { if (!inside(i + DIR[d][0], j + DIR[d][1])) continue; for (let t = 15; t < (d % 2 ? PZ : PX) - 13; t += 6.6) if (R() < .17 && !cars.some(c => c.curb && Math.hypot(c.x - i * PX - DIR[d][0] * t - left(d)[0] * 4, c.z - j * PZ - DIR[d][1] * t - left(d)[1] * 4) < 6)) park(pick(['sedan', 'sedan', 'hatch', 'hatch', 'lux', 'coupe', 'van']), i, j, d, t + ri(-.3, .3)); }
  const SHIRT = [[.82, .78, .7], [.82, .78, .7], [.62, .28, .3], [.2, .26, .4], [.66, .56, .36], [.3, .36, .3], [.76, .5, .54], [.2, .19, .24], [.5, .64, .74], [.45, .18, .16]], PANTS = [[.14, .15, .19], [.28, .23, .18], [.19, .26, .38], [.23, .32, .46], [.4, .36, .3], [.1, .1, .11]];
  const mk = o => ({ v: RV() * VARIANTS | 0, kind: o.k ?? pick(o.sit ? [0, 0, 1, 2, 3] : [0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 5]), t1: pick(SHIRT), t2: pick(PANTS), size: ri(.9, 1.04), ph: R() * 6, sp: ri(1.1, 1.75), moving: 0, talk: 0, line: R() * LINES.length | 0, ...o });
  const corner = p => [p.bi * PX + (p.cx ? PX - RW - p.lane : RW + p.lane), p.bj * PZ + (p.cz ? PZ - RW - p.lane : RW + p.lane)];
  for (let n = 0; n < 130; n++) { const p = mk({ bi: R() * NI | 0, bj: R() * NJ | 0, cx: R() * 2 | 0, cz: R() * 2 | 0, lane: ri(1.95, 3.2), wait: 0, cross: false }); const a = corner(p), ax = R() < .5; ax ? p.cx ^= 1 : p.cz ^= 1; const b = corner(p), t = R(); p.x = a[0] + (b[0] - a[0]) * t; p.z = a[1] + (b[1] - a[1]) * t; p.a = Math.atan2(b[0] - a[0], b[1] - a[1]); peds.push(p); }
  for (const s of city.idle) peds.push(mk({ x: s.x, z: s.z, a: s.a, a0: s.a, x0: s.x, z0: s.z, idle: true, sit: s.sit, k: s.k }));
  for (const l of city.lanes) for (let n = 0; n < l.n; n++) { const t = R(), o = ri(-l.w, l.w), dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], q = Math.hypot(dx, dz), ox = -dz / q, oz = dx / q; peds.push(mk({ lane2: l, ox, oz, off: o, fwd: R() < .5, x: l.a[0] + dx * t + ox * o, z: l.a[1] + dz * t + oz * o, a: 0, sp: ri(.55, 1.25) })); }

  // taxis waiting by the hotels; placed last so they do not disturb the layout above
  for (const h of city.hotels) { let n = h.rich > .45 ? 2 : 1; const hx = h.nz, hz = -h.nx, d = DIR.findIndex(q => q[0] === hx && q[1] === hz), rx = h.x + h.nx * 9, rz = h.z + h.nz * 9, L = d % 2 ? PZ : PX;
    for (const gap of [6.5, 5.4]) for (const o of [4.6, 5.6, -4.6, -5.6, 6.6, -6.6, 9.4, 10.6, -9.4, -10.6, 12, -12, 15, -15, 18, -18, 21, -21]) { if (!n || gap < 6 && cars.at(-1).waiting === h.id) break; const x = rx + hx * o, z = rz + hz * o, u = (hx ? x * hx : z * hz) + 9 * L, t = u % L; if (t < 13.2 || t > L - 13.2) continue; const X = x - h.nx * 4.02, Z = z - h.nz * 4.02; if (cars.some(c => c.curb && Math.hypot(c.x - X, c.z - Z) < gap)) continue;
      cars.push(make('taxi', { mode: 'parked', curb: true, waiting: h.id, i: Math.round((x - hx * t) / PX), j: Math.round((z - hz * t) / PZ), d, s: 0, x: X, z: Z, a: Math.atan2(hx, hz) })); n--; } }

  // the taxi office: its boss behind the counter and two cars at the kerb
  peds.push(mk({ k: 3, v: 1, x: TAXI.x, z: TAXI.z + 2.6, a: Math.PI, a0: Math.PI, x0: TAXI.x, z0: TAXI.z + 2.6, idle: true, boss: true, size: 1.02 }));
  for (const x of [TAXI.x - 3, TAXI.x - 9.5]) { for (let i = cars.length - 1; i >= 0; i--) if (cars[i].curb && Math.hypot(cars[i].x - x, cars[i].z - EZ - 4.02) < 5.6) cars.splice(i, 1); cars.push(make('taxi', { mode: 'parked', curb: true, office: true, i: 3, j: NJ, d: 2, s: 0, x, z: EZ + 4.02, a: Math.atan2(-1, 0) })); }

  const plane = { x: 0, y: 0, z: 0, t: -12 }, boats = [{ mesh: M.ferry, x0: PIER[1] + 14, z0: QUAY + 24, x1: 330, z1: 800, t: 0, p: 150, y: -.6 }, { mesh: M.ferry, x0: 60, z0: 790, x1: 20, z1: 350, t: 60, p: 170, y: -.6 }];
  for (const [x, z, s, v] of [[60, 400, 1, 1.3], [320, 470, 1.1, -1], [180, 560, 1, 1.6], [-120, 430, 1, 1], [430, 380, .9, -1.4]]) boats.push({ mesh: M.junk, x, z, s, v, y: -1.1 }); boats.push({ mesh: M.ship, x: -300, z: 690, s: 1, v: 3, y: -2 });
  const e_w = p => p.lane2.w; let time = 0, horn = 0;

  function carPos(c) { if (c.mode !== 'ai') return;
    if (!c.turn) { [c.x, c.z] = laneAt(c.i, c.j, c.d, GAP + c.s); c.a = Math.atan2(DIR[c.d][0], DIR[c.d][1]); c.steer = 0; }
    else { const { p, q, r, L } = c.turn, t = Math.min(1, c.s / L), u = 1 - t; c.x = u * u * p[0] + 2 * u * t * q[0] + t * t * r[0]; c.z = u * u * p[1] + 2 * u * t * q[1] + t * t * r[1]; c.steer = c.turn.nd === c.d ? 0 : (c.turn.nd - c.d + 4) % 4 === 3 ? .45 : -.3; c.a = Math.atan2(u * (q[0] - p[0]) + t * (r[0] - q[0]), u * (q[1] - p[1]) + t * (r[1] - q[1])); }
  }
  function startTurn(c) {
    const ni = c.i + DIR[c.d][0], nj = c.j + DIR[c.d][1], opts = [c.d, c.d, (c.d + 1) % 4, (c.d + 3) % 4].filter(d => inside(ni + DIR[d][0], nj + DIR[d][1])), nd = pick(opts);
    const p = laneAt(c.i, c.j, c.d, GAP + segLen(c.d)), r = laneAt(ni, nj, nd, GAP), a = left(c.d), b = left(nd), q = nd === c.d ? [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2] : [ni * PX + (a[0] + b[0]) * LANE, nj * PZ + (a[1] + b[1]) * LANE];
    const D = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]); c.turn = { p, q, r, L: nd === c.d ? D(p, r) : (D(p, r) + D(p, q) + D(q, r)) / 2, ni, nj, nd };
  }
  cars.forEach(carPos);
  // more people while the game runs: spawn puts one down as described, walker one who strolls off along the pavement
  const spawn = o => { const p = mk(o); peds.push(p); return p; };
  const walker = o => { const bi = Math.max(0, Math.min(NI - 1, Math.floor(o.x / PX))), bj = Math.max(0, Math.min(NJ - 1, Math.floor(o.z / PZ))); return spawn({ a: 0, bi, bj, cx: o.x > (bi + .5) * PX ? 1 : 0, cz: o.z > (bj + .5) * PZ ? 1 : 0, lane: 2.4, wait: 0, cross: true, ...o }); };
  const release = p => { Object.assign(p, { bi: Math.max(0, Math.min(NI - 1, Math.floor(p.x / PX))), bj: Math.max(0, Math.min(NJ - 1, Math.floor(p.z / PZ))), cx: 0, cz: 1, lane: 2.4, wait: 1, cross: true, script: false }); }; // a scripted person becomes an ordinary passer-by
  function eject(c, player) { // the driver gets out on the pavement side, then walks off
    const x = c.x + Math.cos(c.a) * 1.7, z = c.z - Math.sin(c.a) * 1.7, bi = Math.max(0, Math.min(NI - 1, Math.floor(x / PX))), bj = Math.max(0, Math.min(NJ - 1, Math.floor(z / PZ)));
    peds.push(mk({ k: 0, x, z, a: c.a, bi, bj, cx: x > (bi + .5) * PX ? 1 : 0, cz: z > (bj + .5) * PZ ? 1 : 0, lane: 2.4, wait: 0, cross: true, talk: 3 }));
  }
  function recycle(c, player) { // abandoned cars far away rejoin the traffic
    if (c.curb || c.mode !== 'parked' || Math.hypot(c.x - player.x, c.z - player.z) < 170) return;
    for (let n = 0; n < 20; n++) { const i = R() * (NI + 1) | 0, j = R() * (NJ + 1) | 0, d = R() * 4 | 0; if (!inside(i + DIR[d][0], j + DIR[d][1])) continue; const p = laneAt(i, j, d, 30); if (Math.hypot(p[0] - player.x, p[1] - player.z) < 170 || cars.some(o => o !== c && Math.hypot(o.x - p[0], o.z - p[1]) < 9 && !o.curb)) continue; Object.assign(c, { mode: 'ai', i, j, d, s: 30 - GAP, turn: null, off: 0, v: 0, y: 0, roll: 0, steer: 0 }); carPos(c); return; }
  }

  // Everything a driver may react to, by map square, so that each car looks only at its surroundings. Nothing beyond 27 m matters to update().
  const NEAR = 32, squares = new Map(), sq = (x, z) => Math.floor(x / NEAR) * 4096 + Math.floor(z / NEAR);
  const put = (o, list) => { const k = sq(o.x, o.z); let s = squares.get(k); if (!s) squares.set(k, s = { cars: [], cross: [] }); s[list].push(o); };
  function around(c, near, cross) { near.length = cross.length = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const s = squares.get(sq(c.x + i * NEAR, c.z + j * NEAR)); if (s) { for (const o of s.cars) near.push(o); for (const p of s.cross) cross.push(p); } } }
  const near = [], crossing = [];

  function update(dt, player) {
    time += dt; horn = 0; const sg = signal(time); squares.clear(); for (const c of cars) if (!c.curb) put(c, 'cars'); for (const p of peds) if (p.cross) put(p, 'cross');
    const pc = cars.find(c => c.mode === 'player');
    for (const c of cars) {
      if (c.mode !== 'ai') { recycle(c, player); continue; }
      around(c, near, crossing);
      { // pull out around anything standing in the lane
        const sx = Math.sin(c.a), sz = Math.cos(c.a), bx = c.x + sz * c.off, bz = c.z - sx * c.off; let want = 0;
        if (!c.turn) for (const o of near) if (o.mode !== 'ai' && !o.curb && Math.abs(o.v) < 1.5) { const dx = o.x - bx, dz = o.z - bz, f = dx * sx + dz * sz, l = dx * sz - dz * sx, q = Math.abs(Math.sin(o.a) * sx + Math.cos(o.a) * sz), ow = q * o.hw + Math.sqrt(1 - Math.min(1, q * q)) * o.hl; if (f > -(c.hl + o.hl + 1) && f < 22 && Math.abs(l) < c.hw + ow + .3) { const need = c.hw + ow + .45 - l; if (need < 3.7) want = Math.max(want, need); } }
        const st = Math.max(.5, c.v * .4) * dt, dO = Math.max(-st, Math.min(st, want - c.off)); c.off += dO; c.lean = dO / dt / (c.v + 2);
      }
      const fx = Math.sin(c.a), fz = Math.cos(c.a); let room = 60, byCar = false, byPlayer = false;
      const see = (x, z, el, ew, tag) => { const dx = x - c.x, dz = z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > 0 && l < c.hw + ew + .12) { const g = f - c.hl - el; if (g < room) { room = g; byCar = tag === 1; byPlayer = tag === 2; } } };
      if (c.ghost <= 0) for (const o of near) if (o !== c && !o.curb) { const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz < 700) { const k = Math.abs(Math.sin(o.a) * fx + Math.cos(o.a) * fz), n = Math.sqrt(1 - Math.min(1, k * k)); if (o.mode !== 'ai' || Math.sin(o.a) * fx + Math.cos(o.a) * fz > -.7) see(o.x, o.z, k * o.hl + n * o.hw, k * o.hw + n * o.hl, o.mode === 'player' ? 2 : 1); } }
      if (player.y < 1.5 && !pc) see(player.x, player.z, .5, .5, 2); for (const p of crossing) see(p.x, p.z, .4, .4, 0);
      if (!c.turn) { const L = segLen(c.d), stop = L - c.hl - .4 - c.s, g = c.d % 2 ? sg.ns : sg.ew; if (g < 2 && stop > -1.2 && (g === 0 || stop > c.v * .6)) room = Math.min(room, Math.max(0, stop) + 1.2); }
      const want = Math.min(c.turn && c.turn.nd !== c.d ? 4.5 : c.vmax, Math.max(0, (room - 1.3) * 1.3)); c.v += Math.max(-14 * dt, Math.min(3.2 * dt, want - c.v)); if (c.v < .05 && want < .1) c.v = 0;
      if (c.v < .2 && byCar) { c.stuck += dt; if (c.stuck > 7) { c.ghost = 2.5; c.stuck = 0; } } else if (c.v > 1) c.stuck = 0; c.ghost -= dt;
      if (byPlayer && room < 6 && c.v < 3) { c.honk = (c.honk ?? .4) - dt; if (c.honk < 0) { horn = Math.max(horn, 1); c.honk = ri(1.5, 4); } }
      c.brake = want < c.v - .3 || c.v < .1 ? 1 : 0; c.spin += c.v * dt / .32;
      c.s += c.v * dt;
      if (!c.turn && c.s >= segLen(c.d)) { c.s -= segLen(c.d); startTurn(c); } else if (c.turn && c.s >= c.turn.L) { c.s -= c.turn.L; c.i = c.turn.ni; c.j = c.turn.nj; c.d = c.turn.nd; c.turn = null; }
      carPos(c);
    }
    for (const p of peds) {
      p.moving = 0; if (p.script) continue; // moved by taxi.js or guide.js
      if (pc && !p.sit) { // jump clear of the player's car
        const dx = p.x - pc.x, dz = p.z - pc.z; if (dx * dx + dz * dz < 900) {
          const sx = Math.sin(pc.a), sz = Math.cos(pc.a), dir = pc.v < 0 ? -1 : 1, f = (dx * sx + dz * sz) * dir, l = dx * sz - dz * sx, sp = Math.abs(pc.v), side = l >= 0 ? 1 : -1;
          if (sp > 1.2 && f > -pc.hl && f < pc.hl + sp * .95 + .8 && Math.abs(l) < pc.hw + 1) { p.x += sz * side * 4.8 * dt; p.z -= sx * side * 4.8 * dt; p.ph += dt * 17; p.moving = 1; p.a = Math.atan2(sz * side, -sx * side); p.talk = 0; if (Math.abs(f) < pc.hl + .25 && Math.abs(l) < pc.hw + .3) { const q = side * (pc.hw + .3) - l; p.x += sz * q; p.z -= sx * q; } continue; }
          if (Math.abs(f) < pc.hl + .2 && Math.abs(l) < pc.hw + .25) { const q = side * (pc.hw + .25) - l; p.x += sz * q; p.z -= sx * q; }
        }
      }
      if (p.talk > 0) { p.talk -= dt; if (!p.sit) p.a = Math.atan2(player.x - p.x, player.z - p.z); continue; }
      if (p.idle && !p.sit) { const dx = p.x0 - p.x, dz = p.z0 - p.z, d = Math.hypot(dx, dz); if (d > .25) { const st = Math.min(d, 1.3 * dt); p.x += dx / d * st; p.z += dz / d * st; p.a = Math.atan2(dx, dz); p.ph += st * 4.3; p.moving = 1; continue; } }
      if (p.idle) { p.a += (p.a0 + Math.sin(time * .3 + p.ph) * .35 - p.a) * Math.min(1, dt * 2); continue; }
      if (p.wait > 0) { p.wait -= dt; continue; }
      if (p.want) { if (!(p.want === 'x' ? sg.walkX : sg.walkZ)) continue; p.cross = true; if (p.want === 'x') { p.bi += p.cx ? 1 : -1; p.cx ^= 1; } else { p.bj += p.cz ? 1 : -1; p.cz ^= 1; } p.want = null; }
      const e = p.lane2 && (p.fwd ? p.lane2.b : p.lane2.a), g = e ? [e[0] + p.ox * p.off, e[1] + p.oz * p.off] : corner(p), dx = g[0] - p.x, dz = g[1] - p.z, d = Math.hypot(dx, dz);
      if (d < .15 && e) { p.fwd = !p.fwd; p.off = ri(-e_w(p), e_w(p)); p.wait = ri(0, 2); continue; }
      if (e && R() < dt * .06) { p.wait = ri(1, 5); continue; }
      if (d < .15) { p.cross = false; const o = R(); if (o < .32) p.cx ^= 1; else if (o < .64) p.cz ^= 1; else if (o < .82 && inside(p.bi + (p.cx ? 1 : -1), 0) && p.bi + (p.cx ? 1 : -1) < NI) p.want = 'x'; else if (p.bj + (p.cz ? 1 : -1) >= 0 && p.bj + (p.cz ? 1 : -1) < NJ) p.want = 'z'; else p.cx ^= 1; if (R() < .1) p.wait = ri(1, 4); continue; }
      const px = player.x - p.x, pz = player.z - p.z, pd = Math.hypot(px, pz); if (pd < .95 && (px * dx + pz * dz) > 0) { continue; }
      const st = Math.min(d, p.sp * (p.cross ? 1.45 : 1) * dt); p.x += dx / d * st; p.z += dz / d * st; p.ph += st * 4.3; p.moving = 1;
      let da = Math.atan2(dx, dz) - p.a; da = Math.atan2(Math.sin(da), Math.cos(da)); p.a += da * Math.min(1, dt * 7);
    }
    plane.t += dt; if (plane.t > 26) plane.t = -ri(40, 65); const k = plane.t / 26; plane.on = plane.t > 0; plane.x = -560 + 1500 * k; plane.z = -240 + 700 * k; plane.y = 165 - 118 * k; plane.a = Math.atan2(1500, 700); plane.roll = -.12 * Math.sin(k * Math.PI);
    for (const b of boats) { if (b.p) { const q = ((time + b.t) % b.p) / b.p, f = q < .5 ? Math.min(1, q / .42) : 1 - Math.min(1, (q - .5) / .42), e = f * f * (3 - 2 * f); b.x = b.x0 + (b.x1 - b.x0) * e; b.z = b.z0 + (b.z1 - b.z0) * e; b.a = Math.atan2(b.x1 - b.x0, b.z1 - b.z0); } else { b.x += b.v * dt; if (b.x > 1100) b.x = -700; if (b.x < -700) b.x = 1100; b.a = b.v > 0 ? Math.PI / 2 : -Math.PI / 2; } }
    return { horn };
  }
  function draw(eye, F, D, blob, beams, ride) {
    const vis = (x, y, z, r, far) => { const dx = x - eye[0], dz = z - eye[2]; return dx * dx + dz * dz < far * far && F.ball(x, y, z, r); };
    for (const c of cars) if (vis(c.x, (c.y || 0) + 1.5, c.z, 14 /* reaches its headlight beams */, eye[1] > 25 ? 900 : 330)) {
      const y = c.y || 0, light = city.sample(c.x, 1.5, c.z), opt = { t1: c.tint, light, gloss: 1, swing: c.spin, steer: c.steer, brake: c.brake }, base = modelMat(c.x, y, c.z, c.a - (c.mode === 'ai' ? c.lean || 0 : 0), 1, c.roll || 0), g = city.groundY(c.x, c.z);
      if (ride.car === c && !ride.chase) {
        const o = ride.spec(c), dz = Math.max(o.cz - .42, o.eye[2] + .56), top = o.belt - .02, big = c.k === 'bus' || c.k === 'truck' || c.k === 'mini';
        D(M.cock[c.k === 'taxi' ? 'sedan' : c.k], base, { ...opt, swing: 0 }); D(big ? M.bigWheel : M.wheel, mul(base, local(o.eye[0], top - .06, dz - .15, .42, -c.steer * 5.5)), { light }); D(M.needle, mul(base, local(o.eye[0] + .08, top + .0075, dz - .082, 0, -2.1 + 4.2 * Math.min(1, ride.kmh / 160))), { light });
      } else D(c.mesh, base, opt);
      blob.push([c.x, g + .035, c.z, c.a, c.hw * 1.45, c.hl * 1.2]); if (c.mode === 'ai') { const q = c.hl + 3.6; beams.push([c.x + Math.sin(c.a) * q, g + .05, c.z + Math.cos(c.a) * q, c.a, 1.7, 4.2]); }
    }
    for (const p of peds) { const y = city.groundY(p.x, p.z); if (!vis(p.x, y + 1, p.z, 2, 120)) continue; if (Math.hypot(p.x - eye[0], p.z - eye[2]) < .75 && Math.abs(eye[1] - y - 1) < 1.3) continue; /* brushing past the camera */ const up = p.hail && !p.moving && !(p.talk > 0); D(p.mesh ? M[p.mesh] : (p.sit ? M.sit : up ? M.wave : M.peds)[p.kind][p.v], modelMat(p.x, y + (p.up || 0) + (p.moving ? Math.abs(Math.sin(p.ph * .5)) * .03 : 0), p.z, p.a, p.size, p.roll || 0), { t1: p.t1, t2: p.t2, swing: up ? Math.sin(time * 7 + p.ph) : p.moving ? Math.sin(p.ph * .5) * .55 : 0, steer: p.moving ? Math.cos(p.ph * .5) : 0, light: city.sample(p.x, y + 1.4, p.z) }); blob.push([p.x, y + .06, p.z, 0, .45, .45]); }
    if (plane.on) D(M.plane, modelMat(plane.x, plane.y, plane.z, plane.a, 1, plane.roll), { light: [.35, .3, .3] });
    for (const b of boats) D(b.mesh, modelMat(b.x, b.y + Math.sin(time * .8 + b.x * .1) * .12, b.z, b.a, b.s || 1, Math.sin(time * .7 + b.z) * .02), { light: [.15, .13, .12] });
  }
  return { update, draw, eject, spawn, walker, release, cars, peds, plane, models: M, signal: () => signal(time) };
}
