// Builds the static city: one big prelit mesh plus collision boxes, lamps and map data.
// Axes: +x east, +z south, +y up. Roads run on x = i*PX and z = j*PZ.
import { Mesh, rng, S } from './gl.js';
import { T, signsV, signsH, signsP, shopSigns, hotelSigns, plates, STREETS, taxiSign, tramSign, templeSign } from './textures.js';
import { HOTELS, tier } from './hotels.js';
import { buildTemple } from './temple.js';
export const PX = 64, PZ = 52, NI = 6, NJ = 5, RW = 5, SW = 4, CURB = .15; // RW = half carriageway
export const EX = NI * PX, EZ = NJ * PZ, QUAY = EZ + 28, PIER = [196, 210, QUAY + 40];
// The stepped market (LX = its centre line) climbs north from the city to a lookout terrace.
export const TAXI = { x: 181, z: 276.6 }; // in front of the taxi office counter
export const LX = 192, L0 = -9, L1 = -121, L2 = -330, L3 = -351, TOP = 167, L4 = L3 - 57, L5 = L4 - 62, UP = 39; // the temple terrace lies between L4 and L5, UP above the lookout
export const MONK = { x: LX, z: L4 - 38 }; // in front of the main hall
export function pathY(z) { const d = L0 - z; if (d <= 0) return CURB; if (d < 112) { const k = Math.floor(d / 14), f = d - 14 * k; return CURB + 3 * k + (f <= 8 ? 0 : (f - 8) / 2); } if (d < 321) { const e = d - 112, k = Math.floor(e / 19), f = e - 19 * k; return CURB + 24 + 13 * k + (f <= 4 ? 0 : (f - 4) / 15 * 13); } const e = L3 - z; if (e <= 0) return CURB + TOP; if (e >= 57) return CURB + TOP + UP; const k = Math.floor(e / 19), f = e - 19 * k; return CURB + TOP + 13 * k + (f <= 4 ? 0 : (f - 4) / 15 * 13); }
// The tram climbs behind the market houses: x offset from LX at the bottom, where the cars stop at both ends
export const TRAM = { dx: 27.5, z0: -17.5, z1: -338 };
const tramRise = d => d < 20 ? 0 : d < 112 ? (d - 20) * 24 / 92 : d < 321 ? 24 + (d - 112) * 143 / 209 : TOP;
// The rails at z. side = -1 or 1: which way to go around the other car in the passing loop halfway up
export function tramTrack(z, side = 0) {
  const t = Math.min(1, Math.max(0, (-z - 150) / 150)), k = Math.min(1, Math.max(0, (30 - Math.abs(z - (TRAM.z0 + TRAM.z1) / 2)) / 14)), e = Math.min(1, Math.max(0, (-z - 300) / 30)); let y = 0; for (let i = -3; i < 4; i++) y += tramRise(L0 - z + i * 3) / 7;
  return { x: LX + TRAM.dx - 10.9 * t * t * (3 - 2 * t) + side * 1.75 * k * k * (3 - 2 * k), y: CURB + .1 + y - .75 * e };
}
// Number of the map chunk at x, z: one per block in and around the city, larger ones for the backdrop
export const CHUNK = 64, FAR_CHUNK = 512;
export const chunkAt = (x, z) => { const s = x > -CHUNK && x < EX + CHUNK && z > L5 - CHUNK && z < PIER[2] ? CHUNK : FAR_CHUNK; return (s === CHUNK ? 0 : 2 ** 26) + (Math.floor(x / s) + 4096) * 8192 + Math.floor(z / s) + 4096; };
export const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const CITY_SEED = 852;
// Every part of the city draws from its own stream, seeded by the city seed and a stable name, so changing one block leaves the others alone.
export const hashId = id => { let h = 2166136261; for (const ch of CITY_SEED + '/' + id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ h >>> 12) >>> 0; };
let R = rng(CITY_SEED), group = '', lot = 0; const seed = id => { group = id; lot = 0; R = rng(hashId(id)); };
const pick = a => a[R() * a.length | 0], ri = (a, b) => a + R() * (b - a), chance = p => R() < p;

// English and Chinese name of the place at x, z
export function placeName(x, z) {
  const i = Math.max(0, Math.min(NI, Math.round(x / PX))), j = Math.max(0, Math.min(NJ, Math.round(z / PZ))), dx = Math.abs(x - i * PX), dz = Math.abs(z - j * PZ), bi = Math.floor(x / PX), bj = Math.floor(z / PZ);
  if (z < L4) return ['Quiet Moon Temple', '靜月寺']; if (z < L3) return ["Pilgrims' Steps", '朝聖徑']; if (z < L2) return ['Banyan Lookout', '榕樹瞭望台']; if (z < L1) return ['Hill Path', '山徑']; if (z < L0) return ['Step Market', '石級街市']; if (z > QUAY - .5) return ['Ferry Pier', '渡輪碼頭']; if (z > EZ + 9) return ['The Promenade', '海濱長廊'];
  if (Math.min(dx, dz) > 9.2) return bi === 2 && bj === 2 ? ['Temple Garden', '廟街花園'] : bi === 1 && bj === 3 ? ['Night Market', '夜市'] : bi === 4 && bj === 1 ? ['Kite Court Estate', '紙鳶邨'] : ['Back Alley', '後巷'];
  return dz <= dx ? STREETS[j] : STREETS[6 + i];
}

// What a ground-floor unit can be. One kind decides the front, the fascia and (if `open`) the room behind the door. signs = signsH entries.
const KIND = {
  grocery: { front: 'sGrocer', open: true }, pharmacy: { front: 'sMed', open: true }, cafe: { front: 'sCafe', open: true },
  roast: { front: 'sRoast', signs: [8, 8, 0] }, gold: { front: 'sGold', signs: [9] }, electrical: { front: 'sTv', signs: [16] }, clothes: { front: 'sCloth', signs: [3, 13] },
  shut: { front: 'sShut', signs: [2, 5, 6, 11, 12, 13, 18, 18, 16, 3] }, upstairs: { front: 'sStair', signs: [1, 4, 7, 7, 10, 14, 15, 17, 19] }
};
const OPEN_MIX = ['grocery', 'pharmacy', 'cafe'], CLOSED_MIX = ['roast', 'roast', 'gold', 'electrical', 'electrical', 'clothes', 'clothes', 'clothes', 'shut', 'shut', 'shut', 'upstairs'], OPEN_SHARE = .3;
export const HDOOR = { w: 2.2, h: 2.5 }; // hotel entrance
export const DOOR = { w: 1.5, h: 2.3, out: .8 }; // doorway size, and how far in front of it people stand

export function buildCity() {
  const m = new Mesh(1 << 20), solids = [], lights = [], halos = [], idle = [], foot = [], music = [], lanes = [], units = [], fronts = [];
  const lamps = [0, 1].map(() => [0, 1, 2].map(() => new Mesh())); // [axis][red, amber, green]
  const solid = (x0, z0, x1, z1, y0, y1) => solids.push({ x0, z0, x1, z1, y0: y0 + m.oy, y1: y1 + m.oy });
  const light = (x, y, z, c, r, i = 1, halo = 0) => { y += m.oy; lights.push({ x, y, z, c, r, i }); if (halo) halos.push({ x, y, z, c, s: halo }); };
  const W3 = [1, 1, 1];
  const FOOD = [[0, 0], [.5, 0], [0, .5], [.5, .5]].map(([a, b]) => [a + .008, b + .008, a + .492, b + .492]); // leaves, smooth fruit, roots, meat
  const sbox = (x0, y0, z0, x1, y1, z1, c, l = 0, em = 0) => { m.box(x0, y0, z0, x1, y1, z1, c, l, em); solid(x0, z0, x1, z1, y0, y1); };

  function ground(x0, z0, x1, z1, y, layer, uvs, col = W3, step = 4) {
    const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz;
      m.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], layer, col, [a / uvs, c / uvs, b / uvs, d / uvs]);
    }
  }
  const side = (r, k) => k === 'S' ? { a: [r[0], r[3]], b: [r[2], r[3]], n: [0, 1] } : k === 'N' ? { a: [r[2], r[1]], b: [r[0], r[1]], n: [0, -1] } : k === 'E' ? { a: [r[2], r[3]], b: [r[2], r[1]], n: [1, 0] } : { a: [r[0], r[1]], b: [r[0], r[3]], n: [-1, 0] };
  const len = s => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  const at = (s, t, out = 0) => [s.a[0] + (s.b[0] - s.a[0]) * t + s.n[0] * out, s.a[1] + (s.b[1] - s.a[1]) * t + s.n[1] * out];
  function wall(s, y0, y1, layer, col, su = 12, sv = 12.8, base = y0, tess = true) {
    const L = len(s), n = tess ? Math.max(1, Math.round(L / 5)) : 1; let y = y0;
    while (y < y1 - .01) {
      const yn = tess && y < 17 ? Math.min(y1, y + 3.2) : y1;
      for (let i = 0; i < n; i++) { const p = at(s, i / n), q = at(s, (i + 1) / n); m.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], yn, q[1]], [p[0], yn, p[1]], layer, col, [L * i / n / su, -(yn - base) / sv, L * (i + 1) / n / su, -(y - base) / sv]); }
      y = yn;
    }
  }
  // flat textured panel facing N, centred on (cx, cz)
  function panel(cx, cz, N, w, y0, y1, tex, em = 0, col = W3) {
    const rx = N[1] * w / 2, rz = -N[0] * w / 2;
    m.quad([cx - rx, y0, cz - rz], [cx + rx, y0, cz + rz], [cx + rx, y1, cz + rz], [cx - rx, y1, cz - rz], tex.layer, col, tex.uv, em);
  }
  // sign sticking out of a facade, readable from both directions
  function projecting(s, t, proj, w, y0, h, tex, blink) {
    const n = s.n, r = [n[1], -n[0]], p = at(s, t), c = [p[0] + n[0] * (proj + w / 2), p[1] + n[1] * (proj + w / 2)];
    for (const k of [1, -1]) panel(c[0] + r[0] * k * .14, c[1] + r[1] * k * .14, [r[0] * k, r[1] * k], w, y0, y0 + h, tex, blink ? 2 : 1);
    const hx = Math.abs(n[0]) * w / 2 + Math.abs(r[0]) * .12, hz = Math.abs(n[1]) * w / 2 + Math.abs(r[1]) * .12;
    m.box(c[0] - hx, y0 - .06, c[1] - hz, c[0] + hx, y0 + h + .06, c[1] + hz, [.2, .18, .17]);
    for (const y of [y0 + h * .15, y0 + h * .85]) { const q = [p[0] + n[0] * proj, p[1] + n[1] * proj]; m.box(Math.min(p[0], q[0]) - .04, y, Math.min(p[1], q[1]) - .04, Math.max(p[0], q[0]) + .04, y + .08, Math.max(p[1], q[1]) + .04, [.25, .23, .22]); }
    light(c[0], y0 + h * .4, c[1], tex.col, 15, .85, Math.max(w, h) * .95);
  }
  const TYPES = { tong: [[1, .96, .84], [.78, .93, .82], [1, .82, .7], [.86, .9, .95], [1, .9, .62], [.92, .8, .78]], ribbon: [W3, [.9, .95, .9], [1, .93, .85]], office: [W3, [.9, .95, 1.05]], hotel: [W3, [1, .9, .82], [.85, .95, .92]], estate: [W3, [.85, 1, .92], [1, .88, .8]] };
  const lay = t => T[t + (chance(.5) ? 'A' : 'B')];

  function antenna(x, y, z) { const h = ri(2, 4.5), c = [.55, .55, .55]; m.box(x - .03, y, z - .03, x + .03, y + h, z + .03, c); for (let i = 0; i < 4; i++) { const w = .9 - i * .15; m.box(x - w, y + h - i * .32, z - .02, x + w, y + h - i * .32 + .04, z + .02, c); } }
  function laundry(s, t, y) {
    const p = at(s, t), n = s.n, q = at(s, t, 2.3); m.box(Math.min(p[0], q[0]) - .025, y, Math.min(p[1], q[1]) - .025, Math.max(p[0], q[0]) + .025, y + .05, Math.max(p[1], q[1]) + .025, [.75, .62, .35]);
    for (let i = 0; i < 3; i++) { const o = .45 + i * .62, a = at(s, t, o), b = at(s, t, o + .5), h = ri(.6, 1.2), c = pick([[.9, .9, .88], [.8, .25, .22], [.3, .45, .75], [.9, .75, .35], [.4, .6, .5], [.85, .6, .65]]); m.quad([a[0], y - h, a[1]], [b[0], y - h, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], 0, c); }
  }

  // One building. r=[x0,z0,x1,z1]; street = shop-front sides; back = alley sides; party = neighbour sides
  function building(r, { floors, type, street = [], back = [], party = [], arcade = false, busy = 1 }) {
    const G = 4.3, H = G + floors * 3.2, id = `${group}/${lot + 1}`, inn = HOTELS.find(h => street.some(k => h.at === id + k)), front = street[0]; let col = pick(TYPES[type]), L = lay(type); if (inn) { col = inn.wall; L = T.hotelA; }
    const u = r.slice(); if (arcade) { if (front === 'N') u[1] -= 2.9; if (front === 'S') u[3] += 2.9; }
    foot.push(r); solid(r[0], r[1], r[2], r[3], 0, H); if (arcade) solid(u[0], u[1], u[2], u[3], G, H);
    lot++;
    for (const k of street) { // the fronts themselves are drawn by shopUnits(), once everything that could stand in a doorway is known
      const s = side(r, k), n = Math.max(1, Math.round(len(s) / 5));
      const own = inn && inn.at === id + k; if (own) fronts.push({ h: inn, s, L: len(s) });
      for (let i = 0; i < n; i++) units.push({ id: `${group}/${lot}${k}${i}`, s, i, n, w: len(s) / n, arcade, oy: m.oy, hotel: own });
    }
    for (const k of ['N', 'S', 'E', 'W']) if (!street.includes(k)) wall(side(r, k), 0, G, T.alley, W3, 10, 4.3, 0, back.includes(k)); // every side without shops gets a ground floor, or one could see into the building
    for (const k of ['N', 'S', 'E', 'W']) { if (party.includes(k)) wall(side(u, k), G, H, L, col.map(v => v * .92), 12, 12.8, G, false); /* seen above a lower neighbour, so it has windows too */ else wall(side(u, k), G, H, L, col); }
    if (arcade) {
      const f = front === 'N' ? [u[0], u[1], u[2], r[1]] : [u[0], r[3], u[2], u[3]];
      m.quad([f[0], G, f[1]], [f[2], G, f[1]], [f[2], G, f[3]], [f[0], G, f[3]], T.concrete, [.8, .78, .74]);
      const cz = front === 'N' ? u[1] + .25 : u[3] - .25, n = Math.max(2, Math.round((r[2] - r[0]) / 5));
      for (let i = 0; i <= n; i++) { const x = u[0] + .25 + (u[2] - u[0] - .5) * i / n; sbox(x - .22, 0, cz - .22, x + .22, G, cz + .22, [.8, .74, .62], T.concrete); }
      light((r[0] + r[2]) / 2, 4, (f[1] + f[3]) / 2, [.8, 1, .85], 9, .5);
    }
    // roof
    ground(u[0], u[1], u[2], u[3], H, T.concrete, 10, [.75, .72, .68], 50);
    for (const [a, b, c, d] of [[u[0], u[1], u[2], u[1] + .2], [u[0], u[3] - .2, u[2], u[3]], [u[0], u[1], u[0] + .2, u[3]], [u[2] - .2, u[1], u[2], u[3]]]) m.box(a, H, b, c, H + 1, d, col.map(v => v * .75), T.concrete);
    const rx = () => ri(u[0] + 2, u[2] - 2), rz = () => ri(u[1] + 2, u[3] - 2);
    { const x = rx(), z = rz(); m.box(x - 1.6, H, z - 1.6, x + 1.6, H + 2.8, z + 1.6, col, T.concrete); m.tube([x, H + 2.8, z], [x, H + 4.4, z], 1, 1, 7, [.6, .6, .62]); }
    if (type === 'tong') for (let i = 0; i < 2; i++) { const x = rx(), z = rz(), h = ri(1.8, 2.4); m.box(x - 1.5, H, z - 1.2, x + 1.5, H + h, z + 1.2, pick([[.45, .55, .5], [.6, .45, .35], [.5, .52, .58]])); }
    for (let i = 0, n = 1 + R() * 4; i < n; i++) antenna(rx(), H, rz());
    // street clutter on the facade
    if (type === 'tong' || type === 'estate') for (const k of street) { // floor ledges and window hoods give the wall depth
      const s = side(u, k), l = len(s), n = s.n;
      for (let f = 0; f < floors; f++) { const y = G + f * 3.2, a = at(s, 0), b = at(s, 1, .32); m.box(Math.min(a[0], b[0]), y - .1, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y + .08, Math.max(a[1], b[1]), col.map(v => v * .62), T.concrete); }
      for (let i = 0; i < l * .5; i++) { const t = ri(.05, .92), y = G + (R() * floors | 0) * 3.2 + 2.75, a = at(s, t, .02), b = at(s, t + 1.7 / l, .02), A = at(s, t, .95), B = at(s, t + 1.7 / l, .95); m.quad([A[0], y - .45, A[1]], [B[0], y - .45, B[1]], [b[0], y, b[1]], [a[0], y, a[1]], T.cloth, pick([[.25, .42, .34], [.3, .4, .5], [.55, .5, .42], [.5, .24, .18]])); }
    }
    for (const k of street) {
      const s = side(u, k), l = len(s), top = Math.min(floors, 5);
      for (let i = 0; i < l * .55 * (type === 'office' ? .1 : 1); i++) { const p = at(s, ri(.04, .96)), y = G + (R() * top | 0) * 3.2 + ri(.9, 1.2), n = s.n; m.box(p[0] - .4 + Math.min(0, n[0] * .3), y, p[1] - .4 + Math.min(0, n[1] * .3), p[0] + .4 + Math.max(0, n[0] * .3), y + .5, p[1] + .4 + Math.max(0, n[1] * .3), [.8, .8, .77], T.ac); }
      if (type === 'tong' || type === 'estate') for (let i = 0; i < l / 5; i++) if (chance(.6)) laundry(s, ri(.06, .94), G + (1 + R() * Math.min(floors - 1, 6) | 0) * 3.2 + 1.6);
      const ex = k === front ? 0 : 0, n = Math.round(l / 5 * busy); // projecting signs
      for (let i = 0; i < n; i++) {
        const t = (i + ri(.25, .75)) / n, q = R(), keep = [m.n, m.ix.length, lights.length, halos.length];
        if (q < .52) { const h = ri(4, 7.5), w = h / 4 * ri(.85, 1.05); projecting(s, t, ri(.2, .6) + ex, w, ri(5.4, 8) + (i % 2) * 2.5, Math.min(h, H - 6), pick(signsV), chance(.12)); }
        else if (q < .80) { const w = ri(4, 6.5) - (arcade ? 1.2 : 0); projecting(s, t, ri(.4, 1.6), w, ri(5.4, 6.4) + (i % 3) * 1.9, w / 3.6, pick(signsH), chance(.1)); }
        else if (H > 14) { const p = at(s, t, .25), g = pick(signsV), h = Math.min(H - 6.5, 9); panel(p[0], p[1], s.n, h / 4, 5.8, 5.8 + h, g, 1); light(p[0] + s.n[0] * 2, 8, p[1] + s.n[1] * 2, g.col, 13, .8, 5); }
        if (inn && inn.at === id + k) [m.n, m.ix.length, lights.length, halos.length] = keep; // a hotel hangs only its own sign; the dice above still roll, so the rest of the block stays put
      }
    }
    if (floors > 13 && street.length) { const s = side(u, front), p = at(s, .5, -.4), g0 = pick(signsH), g = inn ? hotelSigns[HOTELS.indexOf(inn)].h : g0, w = Math.min(12, len(s) * .85), h = w / (inn ? 6.5 : 4); panel(p[0], p[1], s.n, w, H + 1.4, H + 1.4 + h, g, 1); panel(p[0] - s.n[0] * .1, p[1] - s.n[1] * .1, [-s.n[0], -s.n[1]], w, H + 1.4, H + 1.4 + h, g, 1); halos.push({ x: p[0], y: H + 3, z: p[1], c: g.col, s: 9 }); }
    if (chance(.09) && street.length && !arcade) { // bamboo scaffolding
      const s = side(u, front), l = len(s), h = Math.min(H + 1.5, 26), c = [.76, .62, .33];
      for (let i = 0; i <= l / 1.8; i++) { const p = at(s, Math.min(1, i * 1.8 / l), .9); m.box(p[0] - .04, 0, p[1] - .04, p[0] + .04, h, p[1] + .04, c); }
      for (let y = 4.6; y < h; y += 1.7) { const a = at(s, 0, .9), b = at(s, 1, .9); m.box(Math.min(a[0], b[0]) - .04, y, Math.min(a[1], b[1]) - .04, Math.max(a[0], b[0]) + .04, y + .08, Math.max(a[1], b[1]) + .04, c); }
    }
  }

  function tree(x, z, s = 1, palm = false) {
    solid(x - .25, z - .25, x + .25, z + .25, 0, 4);
    if (palm) { m.tube([x, 0, z], [x + .4, 6 * s, z], .22, .14, 6, [.5, .42, .32]); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), n = Math.sin(a), y = 6 * s; m.quad([x + .4 - n * .1, y, z + c * .1], [x + .4 + c * 1.6 - n * .4, y + .5, z + n * 1.6 + c * .4], [x + .4 + c * 3, y - .9, z + n * 3], [x + .4 + c * 1.6 + n * .4, y + .5, z + n * 1.6 - c * .4], T.leaf, W3); } return; }
    m.tube([x, 0, z], [x + .2, 3.4 * s, z + .1], .28 * s, .18 * s, 6, [.42, .33, .25]);
    for (let i = 0; i < 4; i++) m.blob(x + ri(-1.2, 1.2) * s, (3.9 + ri(-.3, 1.3)) * s, z + ri(-1.2, 1.2) * s, 1.7 * s, 1.25 * s, 1.7 * s, [ri(.85, 1.1), ri(.95, 1.15), .85], T.leaf);
  }
  const bench = (x, z, alongX = true) => { const a = alongX ? .9 : .25, b = alongX ? .25 : .9; sbox(x - a, .38, z - b, x + a, .48, z + b, [.52, .35, .21], T.wood); for (const k of [-.7, .7]) m.box(x + (alongX ? k : 0) - .06, 0, z + (alongX ? 0 : k) - .06, x + (alongX ? k : 0) + .06, .4, z + (alongX ? 0 : k) + .06, [.3, .3, .3]); };
  function stall(x, z, w, d, c, facing) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(x + a * w / 2 - .04, 0, z + b * d / 2 - .04, x + a * w / 2 + .04, 2.5, z + b * d / 2 + .04, [.4, .35, .3]);
    sbox(x - w / 2 + .1, .15, z - d / 2 + .1, x + w / 2 - .1, .9, z + d / 2 - .1, [.52, .38, .25], T.wood);
    m.hexa(2.4, [x - w / 2 - .4, x + w / 2 + .4, z - d / 2 - .4, z + d / 2 + .4], 2.95, [x - w / 2, x + w / 2, z - .1, z + .1], c);
    const pal = pick([[[.9, .5, .1], [.85, .15, .12], [.4, .65, .2], [.95, .85, .3]], [[.7, .75, .8], [.8, .5, .45], [.55, .6, .66]], [[.9, .3, .5], [.25, .4, .8], [.95, .9, .85], [.2, .6, .5]]]);
    for (let i = 0; i < 9; i++) { const a = x - w / 2 + .3 + (i % 5) * (w - .6) / 5, b = z - d / 2 + .2 + (i / 5 | 0) * (d - .3) / 2; m.box(a, .9, b, a + w / 6, .9 + ri(.12, .35), b + d / 2.8, pick(pal), T.cloth); }
    m.blob(x, 2.15, z, .1, .13, .1, [1, .9, .6], 0, 5, 3, 1); light(x, 2, z, [1, .75, .38], 8, 1, 1.6);
    if (facing) idle.push({ x: x + facing[0], z: z + facing[1], a: Math.atan2(-facing[0], -facing[1]) });
  }

  // ---------- roads ----------
  ground(-RW, -RW, EX + RW, EZ + RW, 0, T.asphalt, 9);
  const white = [.86, .86, .82], strip = (x0, z0, x1, z1, c = white) => m.quad([x0, .025, z1], [x1, .025, z1], [x1, .025, z0], [x0, .025, z0], 0, c);
  for (let i = 0; i <= NI; i++) for (let j = 0; j <= NJ; j++) {
    const X = i * PX, Z = j * PZ;
    if (i < NI) for (let x = X + 11; x < X + PX - 11; x += 6) strip(x, Z - .07, x + 3, Z + .07);
    if (j < NJ) for (let z = Z + 11; z < Z + PZ - 11; z += 6) strip(X - .07, z, X + .07, z + 3);
    DIR.forEach(([dx, dz], d) => { // arm of the junction towards d; cars approach along it heading -d
      if (i + dx < 0 || i + dx > NI || j + dz < 0 || j + dz > NJ) return;
      for (let k = -4.4; k < 4.5; k += 1.2) dx ? strip(X + dx * 7.3 - 1.2, Z + k - .3, X + dx * 7.3 + 1.2, Z + k + .3) : strip(X + k - .3, Z + dz * 7.3 - 1.2, X + k + .3, Z + dz * 7.3 + 1.2);
      const hx = -dx, hz = -dz, lx = hz, lz = -hx; // heading, left of heading
      const s0 = [X + dx * 9 + lx * .2, Z + dz * 9 + lz * .2], s1 = [X + dx * 9.3 + lx * 4.8, Z + dz * 9.3 + lz * 4.8];
      strip(Math.min(s0[0], s1[0]), Math.min(s0[1], s1[1]), Math.max(s0[0], s1[0]), Math.max(s0[1], s1[1]));
      const px = X + dx * 9.2 + lx * 5.5, pz = Z + dz * 9.2 + lz * 5.5; // signal pole
      m.box(px - .07, 0, pz - .07, px + .07, 3.6, pz + .07, [.75, .75, .72]); solid(px - .1, pz - .1, px + .1, pz + .1, 0, 3.6);
      m.box(px - .2, 2.55, pz - .2, px + .2, 3.65, pz + .2, [.1, .1, .1]);
      const ax = d % 2, C = [[1, .12, .08], [1, .65, .1], [.15, 1, .45]];
      C.forEach((c, k) => { const y = 3.45 - k * .35, q = lamps[ax][k], f = .22, w = .13; q.box(px + dx * f - w, y - .13, pz + dz * f - w, px + dx * f + w, y + .13, pz + dz * f + w, c, 0, 1); });
    });
    // street name plates on two corners
    for (const [sx, sz] of [[1, 1], [-1, -1]]) {
      const x = X + sx * 5.6, z = Z + sz * 8.4 * 0 + sz * 5.6;
      if (x < -RW - SW || z < -RW - SW) continue;
      m.box(x - .05, 0, z - .05, x + .05, 2.9, z + .05, [.3, .3, .3]); solid(x - .08, z - .08, x + .08, z + .08, 0, 2.9);
      for (const k of [1, -1]) { panel(x, z + k * .07, [0, k], 1.7, 2.45, 2.9, plates[j], .25); panel(x + k * .07, z, [k, 0], 1.7, 1.95, 2.4, plates[6 + i], .25); }
    }
  }
  // ---------- pavements ----------
  const curb = (x0, z0, x1, z1) => { for (const k of ['N', 'S', 'E', 'W']) wall(side([x0, z0, x1, z1], k), 0, CURB, 0, [.62, .6, .55]); };
  const pave = (x0, z0, x1, z1, l = T.pave, uv = 4, c = W3) => { ground(x0, z0, x1, z1, CURB, l, uv, c); curb(x0, z0, x1, z1); };
  pave(-RW - SW, -RW - SW, -RW, EZ + RW); pave(EX + RW, -RW - SW, EX + RW + SW, EZ + RW); pave(-RW, -RW - SW, EX + RW, -RW);
  pave(-RW - SW, EZ + RW, EX + RW + SW, QUAY);
  function lamp(x, z, dx, dz) {
    m.tube([x, 0, z], [x, 7.2, z], .1, .07, 5, [.45, .47, .46]); solid(x - .12, z - .12, x + .12, z + .12, 0, 7);
    m.box(Math.min(x, x + dx * 1.8) - .05, 7.1, Math.min(z, z + dz * 1.8) - .05, Math.max(x, x + dx * 1.8) + .05, 7.2, Math.max(z, z + dz * 1.8) + .05, [.45, .47, .46]);
    const X = x + dx * 1.9, Z = z + dz * 1.9; m.box(X - .3, 6.98, Z - .3, X + .3, 7.1, Z + .3, [1, .85, .55], 0, 1); light(X, 6.5, Z, [1, .78, .45], 17, 1.15, 2.6);
  }
  const bin = (x, z) => sbox(x - .22, CURB, z - .22, x + .22, 1, z + .22, [.75, .3, .12]);
  const postbox = (x, z) => { m.tube([x, .1, z], [x, 1.35, z], .24, .24, 8, [.75, .08, .07]); m.tube([x, 1.35, z], [x, 1.55, z], .29, .1, 8, [.62, .06, .06]); solid(x - .24, z - .24, x + .24, z + .24, 0, 1.5); };

  // ---------- blocks ----------
  for (let bi = 0; bi < NI; bi++) for (let bj = 0; bj < NJ; bj++) {
    const X0 = bi * PX + RW, X1 = X0 + PX - 2 * RW, Z0 = bj * PZ + RW, Z1 = Z0 + PZ - 2 * RW, key = bi + ',' + bj;
    pave(X0, Z0, X1, Z1); seed('block ' + key);
    for (let k = 0; k < 3; k++) { const x = X0 + 8 + k * 19; lamp(x, Z0 + .5, 0, -1); lamp(x + 9, Z1 - .5, 0, 1); }
    lamp(X0 + .5, (Z0 + Z1) / 2 - 6, -1, 0); lamp(X1 - .5, (Z0 + Z1) / 2 + 6, 1, 0);
    bin(X0 + 5, Z0 + .5); bin(X1 - 5, Z1 - .5); if (chance(.4)) postbox(X1 - 9, Z0 + .6);
    const x0 = X0 + SW, x1 = X1 - SW, z0 = Z0 + SW, z1 = Z1 - SW, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (key === '2,2') { park(x0, z0, x1, z1, cx, cz); continue; }
    if (key === '4,1') { estate(x0, z0, x1, z1, cx); continue; }
    const market = key === '1,3', alley = market ? 15 : 3.4, depth = (z1 - z0 - alley) / 2;
    for (const row of [0, 1]) {
      const za = row ? z1 - depth : z0, zb = row ? z1 : z0 + depth, front = row ? 'S' : 'N', bk = row ? 'N' : 'S', n = chance(.4) ? 3 : 4; let x = x0;
      for (let k = 0; k < n; k++) {
        const w = k === n - 1 ? x1 - x : (x1 - x0) / n * ri(.82, 1.18), xe = x + w, ends = [k === 0 && 'W', k === n - 1 && 'E'].filter(Boolean);
        const q = R(), tall = bj >= 3 ? .45 : .22, type = q < tall ? pick(['hotel', 'office', 'ribbon']) : q < .85 ? 'tong' : 'ribbon';
        const floors = type === 'tong' ? 3 + R() * 5 | 0 : q < tall ? 10 + R() * 9 | 0 : 6 + R() * 5 | 0;
        building([x, za, xe, zb], { floors, type, street: market ? [front, bk, ...ends] : [front, ...ends], back: market ? [] : [bk], party: ['E', 'W'].filter(e => !ends.includes(e)), arcade: type === 'tong' && chance(.55), busy: market || bj >= 2 ? 1.15 : .8 });
        x = xe;
      }
    }
    if (market) {
      music.push([cx, cz]);
      nightMarket(x0, x1, cz);
      if (0) for (let k = 0; k < 9; k++) { const x = x0 + 3 + k * 5; stall(x, cz - 3.6, 3.2, 1.6, pick([[.75, .2, .16], [.2, .45, .7], [.25, .55, .35], [.9, .8, .6]]), [ri(-.6, .6), 1.7]); stall(x + 1, cz + 3.6, 3.2, 1.6, pick([[.75, .2, .16], [.2, .45, .7], [.25, .55, .35], [.9, .8, .6]]), chance(.7) ? [ri(-.6, .6), -1.7] : null); }
      for (let x = x0; x < x1; x += 2.3) { const y = 4.1 + Math.sin(x * .7) * .3; m.blob(x, y, cz, .22, .26, .22, pick([[1, .2, .12], [1, .7, .2], [1, .25, .15]]), 0, 6, 3, 1); halos.push({ x, y, z: cz, c: [1, .35, .15], s: 1 }); m.box(x, y + .28, cz - .015, x + 2.3, y + .31, cz + .015, [.1, .1, .1]); }
    } else {
      for (let k = 0; k < 7; k++) { const x = ri(x0 + 1, x1 - 1), s = chance(.5) ? 1 : -1, z = cz + s * 1.35; if (chance(.5)) sbox(x - .5, CURB, z - .3, x + .5, .8, z + .3, pick([[.5, .4, .25], [.35, .4, .38], [.6, .55, .4]])); else { m.tube([x, .1, z], [x, .95, z], .28, .3, 8, [.4, .42, .4]); solid(x - .28, z - .28, x + .28, z + .28, 0, .95); } }
      for (const x of [x0 + 8, x1 - 8]) { m.box(x - .12, 3.6, cz - 1.65, x + .12, 3.75, cz - 1.2, [.7, 1, .8], 0, 1); light(x, 3.5, cz, [.6, 1, .75], 10, .7, 1.2); }
      if (chance(.8)) idle.push({ x: cx + ri(-10, 10), z: cz, a: R() * 6 });
    }
  }

  function park(x0, z0, x1, z1, cx, cz) {
    ground(x0, z0, x1, z1, CURB + .02, T.grass, 5); ground(cx - 3, z0 + 13, cx + 3, z1, CURB + .04, T.pave, 4, [1, .92, .82]); ground(x0, z1 - 9, x1, z1 - 6, CURB + .04, T.pave, 4, [1, .92, .82]);
    foot.push([cx - 9, z0 + 2, cx + 9, z0 + 11]);
    const red = [.68, .12, .09], stone = [.75, .72, .66]; // temple
    sbox(cx - 10, 0, z0 + 1, cx + 10, .5, z0 + 13, stone, T.concrete); sbox(cx - 8, .5, z0 + 2, cx + 8, 4.6, z0 + 9, [.72, .2, .14], T.concrete);
    for (const k of [-8.6, -4.6, 4.6, 8.6]) { m.tube([cx + k, .5, z0 + 11.8], [cx + k, 4.8, z0 + 11.8], .24, .24, 8, red); solid(cx + k - .24, z0 + 11.56, cx + k + .24, z0 + 12.04, 0, 5); }
    m.box(cx - 1.6, .5, z0 + 9, cx + 1.6, 3.6, z0 + 9.08, [.95, .7, .3], 0, .8); m.box(cx - 9.4, 4.3, z0 + 11.6, cx + 9.4, 4.9, z0 + 12, [.8, .6, .2]);
    const roof = (y, w, d, h) => { const zc = z0 + 7; m.hexa(y, [cx - w, cx + w, zc - d, zc + d], y + h, [cx - w * .72, cx + w * .72, zc - .25, zc + .25], W3, T.tile); m.box(cx - w * .76, y + h - .1, zc - .3, cx + w * .76, y + h + .35, zc + .3, [.85, .65, .2]); for (const a of [-1, 1]) for (const b of [-1, 1]) m.hexa(y, [cx + a * w - .5, cx + a * w + .5, zc + b * d - .5, zc + b * d + .5], y + 1, [cx + a * (w + .7) - .08, cx + a * (w + .7) + .08, zc + b * (d + .5) - .08, zc + b * (d + .5) + .08], [.2, .5, .35]); };
    roof(4.9, 11, 7, 2.6); m.box(cx - 6, 7, z0 + 5.4, cx + 6, 8.4, z0 + 8.6, [.72, .2, .14]); roof(8.2, 8, 3.8, 2);
    light(cx, 3, z0 + 12, [1, .5, .2], 15, 1.2, 3); music.push([cx, z0 + 9]);
    for (const k of [-6.6, -2.6, 2.6, 6.6]) { m.blob(cx + k, 3.9, z0 + 12.6, .4, .45, .4, [1, .18, .1], 0, 8, 4, 1); halos.push({ x: cx + k, y: 3.9, z: z0 + 12.6, c: [1, .2, .1], s: 1.6 }); }
    m.tube([cx, CURB, z0 + 17], [cx, 1.1, z0 + 17], .5, .75, 8, [.5, .4, .22]); solid(cx - .7, z0 + 16.3, cx + .7, z0 + 17.7, 0, 1.1); // incense burner
    for (let i = 0; i < 7; i++) m.box(cx + ri(-.4, .4), 1, z0 + 17 + ri(-.4, .4), cx + ri(-.4, .4) + .03, 1.7, z0 + 17.03, [.75, .15, .1]);
    for (const [a, b, s] of [[4, 5, 1.5], [6, 17, 1.8], [4, 28, 1.2], [15, 22, 1.2], [42, 5, 1.4], [40, 17, 1.7], [42, 28, 1.3], [31, 23, 1.1]]) tree(x0 + a, z0 + b, s);
    for (const a of [-14, -8, 8, 14]) { bench(cx + a, z1 - 10); idle.push({ x: cx + a + .8, z: z1 - 8.8, a: ri(-1, 1) }); }
    for (const a of [-3.6, 3.6]) for (const b of [20, 30]) { m.box(cx + a - .15, 0, z0 + b - .15, cx + a + .15, 1.3, z0 + b + .15, stone); m.box(cx + a - .25, 1.3, z0 + b - .25, cx + a + .25, 1.8, z0 + b + .25, [1, .8, .5], 0, 1); solid(cx + a - .25, z0 + b - .25, cx + a + .25, z0 + b + .25, 0, 1.8); light(cx + a, 1.8, z0 + b, [1, .75, .4], 9, .9, 1.2); }
    for (let k = 0; k < 4; k++) idle.push({ x: cx + ri(-2.5, 2.5), z: z0 + 18.5 + k * 1.2, a: Math.PI });
  }
  function estate(x0, z0, x1, z1, cx) {
    building([x0, z0, x1, z0 + 9.5], { floors: 15, type: 'estate', street: ['N', 'S'], back: ['E', 'W'], busy: .3 }); building([x0, z1 - 9.5, x1, z1], { floors: 13, type: 'estate', street: ['S', 'N'], back: ['E', 'W'], busy: .3 });
    const a = z0 + 11, b = z1 - 11, cz = (a + b) / 2; ground(x0 + 6, a, x1 - 6, b, CURB + .02, 0, 4, [.45, .55, .45]);
    m.box(cx - 8, 0, cz - .06, cx - 7.88, 2.4, cz + .06, [.8, .3, .2]); m.box(cx - 4, 0, cz - .06, cx - 3.88, 2.4, cz + .06, [.8, .3, .2]); m.box(cx - 8, 2.3, cz - .06, cx - 3.88, 2.42, cz + .06, [.8, .3, .2]);
    for (const k of [-7, -5.2]) { m.box(cx + k, .6, cz - .02, cx + k + .03, 2.3, cz + .02, [.6, .6, .6]); m.box(cx + k + .5, .6, cz - .02, cx + k + .53, 2.3, cz + .02, [.6, .6, .6]); m.box(cx + k, .55, cz - .15, cx + k + .53, .6, cz + .15, [.2, .3, .6]); }
    m.hexa(0, [cx + 4, cx + 4.3, cz - .5, cz + .5], 2.2, [cx + 1.6, cx + 2.4, cz - .5, cz + .5], [.25, .45, .75]); solid(cx + 1.6, cz - .5, cx + 4.3, cz + .5, 0, 2);
    for (const x of [x0 + 2, x1 - 2]) tree(x, cz, 1.2); for (const x of [cx - 12, cx + 12]) { bench(x, cz, false); lamp(x, cz + 2.5, 0, -1); }
    for (let k = 0; k < 5; k++) idle.push({ x: cx + ri(-13, 13), z: cz + ri(-2.5, 2.5), a: R() * 6 });
  }

  // ---------- edges of the playable area ----------
  const run = (from, to, fn) => { let p = from; while (p < to - .1) { let e = p + ri(10, 15); if (to - e < 8) e = to; fn(p, e); p = e; } };
  const edge = (r, k) => building(r, { floors: 4 + R() * 9 | 0, type: pick(['tong', 'tong', 'ribbon', 'hotel']), street: [k], party: ['N', 'S', 'E', 'W'].filter(q => q !== k), busy: .7 });
  for (const [a, b] of [[-RW - SW - 14, LX - 21], [LX + 34, EX + RW + SW + 14]]) seed('edge N ' + (a < 0 ? 'west' : 'east')), run(a, b, (a, b) => edge([a, -RW - SW - 14, b, -RW - SW], 'S'));
  seed('edge W'); run(-RW - SW, QUAY, (a, b) => edge([-RW - SW - 14, a, -RW - SW, b], 'E')); seed('edge E'); run(-RW - SW, QUAY, (a, b) => edge([EX + RW + SW, a, EX + RW + SW + 14, b], 'W'));
  for (let i = 0; i < 7; i++) { if (i !== 3) lamp(24 + i * 56, -RW - .5, 0, 1); lamp(8 + i * 58, EZ + RW + .5, 0, -1); }
  for (let j = 0; j < 5; j++) { lamp(-RW - .5, 20 + j * 52, 1, 0); lamp(EX + RW + .5, 34 + j * 52, -1, 0); }

  // ---------- market stalls ----------
  // A bay is placed by origin o (wall side), u = along the lane, v = away from the wall.
  function bay(o, u, v, L, kind, side) {
    const P = (a, b) => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b];
    const B = (a0, y0, b0, a1, y1, b1, c, l = 0, em = 0) => { const p = P(a0, b0), q = P(a1, b1); m.box(Math.min(p[0], q[0]), y0, Math.min(p[1], q[1]), Math.max(p[0], q[0]), y1, Math.max(p[1], q[1]), c, l, em); };
    const S2 = (a0, b0, a1, b1, h) => { const p = P(a0, b0), q = P(a1, b1); solid(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), 0, h); };
    const Q = (a, b, c, d, l, col) => { const f = ([x, y, z]) => { const p = P(x, z); return [p[0], y, p[1]]; }; m.quad(f(a), f(b), f(c), f(d), l, col, [0, 0, L / 4, 1]); };
    const wood = [.3, .22, .16], cook = kind === 'cook', cl = cook ? pick([[.1, .36, .24], [.1, .36, .24], [.62, .14, .1]]) : pick([[.62, .16, .1], [.1, .34, .24], [.16, .3, .5], [.7, .55, .3], [.62, .16, .1]]);
    for (const a of [.1, L - .1]) { B(a - .05, 0, 2.7, a + .05, 2.8, 2.8, wood); S2(a - .06, 2.69, a + .06, 2.81, 2.6); }
    const sag = ri(-.12, .15), hi = 3.55 + ri(-.15, .2), lo = 2.72 + sag;
    Q([-.2, lo, 3.4], [L / 2, lo - .1, 3.45], [L / 2, hi - .08, .05], [-.2, hi, .05], T.cloth, cl); Q([L / 2, lo - .1, 3.45], [L + .2, lo, 3.4], [L + .2, hi, .05], [L / 2, hi - .08, .05], T.cloth, cl);
    const n = Math.round(L / .42); for (let i = 0; i < n; i++) { const a = -.2 + (L + .4) * i / n, w = (L + .4) / n, h = cook ? .24 : ri(.12, .42); Q([a + w * .15, lo - h, 3.43], [a + w * .85, lo - h, 3.43], [a + w, lo, 3.42], [a, lo, 3.42], T.cloth, cl.map(c => c * .8)); }
    if (cook) {
      B(.1, 0, 1.5, L - .1, .95, 2.4, pick([[.5, .14, .1], [.5, .52, .52], [.16, .34, .28]]), T.cloth); B(0, .95, 1.4, L, 1.01, 2.5, [.62, .64, .64]); S2(.1, 1.5, L - .1, 2.4, 1);
      for (let i = 0; i < 3; i++) { const p = P(.7 + i * (L - 1.4) / 2, 1.9), r = ri(.2, .3); m.tube([p[0], 1, p[1]], [p[0], 1.3, p[1]], r, r, 9, pick([[.7, .7, .7], [.35, .35, .36], [.8, .75, .6]])); }
      B(.2, 2.28, 2.35, L - .2, 2.31, 2.38, [.6, .6, .6]); for (let i = 0; i < L * 2.6; i++) { if (chance(.25)) continue; const p = P(.35 + i * .37, 2.36), c = pick([[.62, .2, .07], [.74, .29, .1], [.52, .15, .07]]); m.limb([p[0], 1.68, p[1]], [p[0], 2.12, p[1]], .11, .04, c, 6, 1, T.food, FOOD[3]); m.limb([p[0], 2.1, p[1]], [p[0], 2.29, p[1]], .035, .02, c, 4); }
      for (let i = 0; i < 3; i++) { const p = P(.6 + i * (L - 1.2) / 2, 2.95), y = 2.18 + ri(-.12, .1); m.box(p[0] - .012, y, p[1] - .012, p[0] + .012, lo + .1, p[1] + .012, [.1, .1, .1]); m.ball(p[0], y, p[1], .075, .1, .075, [1, .88, .55], 6, 5, 1); light(p[0], y, p[1], [1, .62, .24], 8.5, .95, .75); }
      const e = Math.min(.8, L / 2 - .5), c = P(L / 2 + ri(-e, e), .85); idle.push({ x: c[0], z: c[1], a: Math.atan2(v[0], v[1]), k: 3 });
    } else {
      B(.15, 0, 1.25, L - .15, .62, 2.65, [.13, .27, .2], T.cloth); B(.15, .62, 1.25, L - .15, .98, 1.95, [.36, .26, .18], T.wood); S2(.15, 1.25, L - .15, 2.65, 1.05);
      const veg = [[[.26, .5, .14], .10, .16], [[.8, .16, .07], .085, .08], [[.26, .1, .28], .08, .13], [[.92, .5, .1], .09, .09], [[.86, .84, .72], .08, .15], [[.5, .66, .2], .12, .1], [[.93, .76, .2], .07, .13], [[.16, .38, .12], .12, .12], [[.55, .3, .16], .08, .08]], w = .82;
      for (let r = 0; r < 2; r++) for (let i = 0; i < Math.floor((L - .3) / w); i++) {
        const a = .2 + i * w, y = r ? .98 : .62, b = r ? 1.3 : 2; B(a, y, b, a + w - .05, y + .16, b + .6, chance(.3) ? [.85, .85, .8] : pick([[.62, .41, .21], [.7, .48, .24], [.55, .35, .19]]), T.wood); const g = pick(veg);
        for (let k = 0; k < 9; k++) { const p = P(a + .12 + (k % 3) * .25 + ri(-.03, .03), b + .11 + (k / 3 | 0) * .19), c = ri(.82, 1.15); m.ball(p[0], y + .19 + (k % 3 === 1 ? .04 : 0), p[1], u[0] ? g[1] : g[2], g[1], u[0] ? g[2] : g[1], g[0].map(q => q * c * 1.1), 6, 4, 0, T.food, FOOD[[0, 1, 1, 1, 2, 0, 1, 0, 2][veg.indexOf(g)]]); }
        if (chance(.4)) { const p = P(a + w / 2, b + .3); m.box(p[0] - .09, y + .3, p[1] - .09, p[0] + .09, y + .46, p[1] + .09, [.95, .92, .8]); }
      }
      for (const a of [L * .28, L * .74]) { const p = P(a, 2.35), y = 2.02 + ri(-.06, .1); m.box(p[0] - .012, y + .2, p[1] - .012, p[0] + .012, lo + .2, p[1] + .012, [.1, .1, .1]); m.tube([p[0], y, p[1]], [p[0], y + .2, p[1]], .27, .05, 10, [.95, .16, .05], .55, false); m.ball(p[0], y + .02, p[1], .085, .09, .085, [1, .9, .62], 6, 5, 1); light(p[0], y - .1, p[1], [1, .6, .26], 7.5, 1.1, .7); }
      if (chance(.4)) for (let i = 0; i < L * 2; i++) { const p = P(.4 + i * .42, 1.62); m.limb([p[0], 1.62 + ri(0, .12), p[1]], [p[0], 2.3, p[1]], .09, .03, pick([[.78, .23, .18], [.67, .16, .12], [.86, .45, .36]]), 5, 1, T.food, FOOD[3]); }
      if (chance(.75)) { const e = Math.min(.9, L / 2 - .5), c = P(L / 2 + ri(-e, e), .8); idle.push({ x: c[0], z: c[1], a: Math.atan2(v[0], v[1]), k: pick([0, 1, 3, 4]) }); }
    }
  }
  function hung(x, z, N, w, y0, tex, em = 0) { // signboard over a lane, both faces
    const h = w / 4, hx = Math.abs(N[1]) * w / 2, hz = Math.abs(N[0]) * w / 2; for (const k of [1, -1]) panel(x + N[0] * k * .09, z + N[1] * k * .09, [N[0] * k, N[1] * k], w, y0, y0 + h, tex, em);
    m.box(x - hx - .07 * !!N[0], y0 - .05, z - hz - .07 * !!N[1], x + hx + .07 * !!N[0], y0 + h + .05, z + hz + .07 * !!N[1], [.3, .2, .14]); m.box(x - hx * 1.5 - .03, y0 + h + .25, z - hz * 1.5 - .03, x + hx * 1.5 + .03, y0 + h + .32, z + hz * 1.5 + .03, [.28, .2, .16]);
    for (const k of [-.8, .8]) m.box(x + hx * k - .015, y0 + h, z + hz * k - .015, x + hx * k + .015, y0 + h + .3, z + hz * k + .015, [.2, .16, .14]);
  }
  function diners(x, z) { // folding table, food, four seated people
    sbox(x - .75, .7, z - .45, x + .75, .75, z + .45, [.6, .58, .54], T.cloth); solids.pop(); solid(x - .75, z - .45, x + .75, z + .45, 0, .8); for (const a of [-.65, .65]) for (const b of [-.35, .35]) m.box(x + a - .025, 0, z + b - .025, x + a + .025, .7, z + b + .025, [.4, .4, .4]);
    for (const a of [-.42, .42]) for (const b of [-1, 1]) { m.tube([x + a, .75, z + b * .27], [x + a, .84, z + b * .27], .06, .115, 9, [.93, .92, .88]); m.ball(x + a, .83, z + b * .27, .09, .025, .09, [.9, .66, .25], 7, 3); m.tube([x + a, CURB, z + b * .8], [x + a, .46, z + b * .8], .17, .15, 8, pick([[.75, .12, .1], [.75, .12, .1], [.15, .35, .6]])); idle.push({ x: x + a, z: z + b * .8, a: b > 0 ? Math.PI : 0, sit: true }); }
    for (let i = 0; i < 4; i++) { const a = x + ri(-.6, .6), b = z + ri(-.08, .08); if (i < 2) { const c = pick([[.05, .3, .1], [.05, .3, .1], [.5, .1, .04]]); m.limb([a, .75, b], [a, .93, b], .035, .035, c, 6); m.limb([a, .93, b], [a, 1.03, b], .032, .012, c, 6); } else { m.tube([a, .75, b], [a, .77, b], .1, .13, 9, [.93, .93, .9]); m.ball(a, .775, b, .09, .035, .09, pick([[.75, .4, .12], [.7, .2, .08], [.35, .5, .15]]), 7, 3); } }
  }
  function nightMarket(x0, x1, cz) {
    for (let k = 0; k < 8; k++) { const a = x0 + 2 + k * 5.4, L = q => (k * 2 + q) % 5 < 2 ? 2.9 : 5; /* short stalls leave shop doors clear */ bay([a, cz - 7.4], [1, 0], [0, 1], L(0), k % 3 === 2 ? 'wet' : 'cook'); bay([a, cz + 7.4], [1, 0], [0, -1], L(3), k % 3 === 1 ? 'wet' : 'cook'); if (k % 2 === 0) diners(a + 2.4, cz - 2.95); else diners(a + 2.4, cz + 2.95); if (k % 3 === 0) diners(a + 2.4, cz + 2.95); }
    for (let k = 0; k < 6; k++) { const x = x0 + 3 + k * 8, s = k % 2 ? 1 : -1, g = k % 2 ? signsP[[4, 5, 6, 8, 10, 7][k]] : signsP[[4, 5, 6, 8, 10, 7][k]]; hung(x, cz + s * 4, [1, 0], 5, 4.3, g); light(x, 3.9, cz + s * 3, [1, .65, .3], 9, .7); }
    for (const x of [x0 + 7, x0 + 22, x1 - 6]) { const g = signsV[pick([0, 4, 9, 11])], z = cz + 3.2; for (const k of [1, -1]) panel(x + k * .15, z, [k, 0], 1.7, 6.2, 12.6, g, 1); m.box(x - .13, 6.1, z - .92, x + .13, 12.7, z + .92, [.2, .1, .1]); m.box(x - .04, 12.7, z - 1, x + .04, 12.8, cz + 7.5, [.2, .18, .17]); m.box(x - .04, 6.5, z, x + .04, 6.6, cz + 7.5, [.2, .18, .17]); light(x, 8, z, g.col, 16, 1.1, 4.5); }
    lanes.push({ a: [x0 - 1, cz], b: [x1 + 1, cz], w: 1.6, n: 46 });
  }

  // ---------- waterfront ----------
  seed('waterfront');
  const stone = [.7, .68, .63];
  m.quad([-400, -4, QUAY], [900, -4, QUAY], [900, CURB, QUAY], [-400, CURB, QUAY], T.concrete, stone, [0, 0, 100, .4]);
  const rail = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2.2), c = [.25, .42, .36]; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; m.box(x - .05, .1, z - .05, x + .05, 1.15, z + .05, c); } for (const y of [.55, 1.1]) m.box(Math.min(x0, x1) - .04, y, Math.min(z0, z1) - .04, Math.max(x0, x1) + .04, y + .07, Math.max(z0, z1) + .04, c); solid(Math.min(x0, x1) - .08, Math.min(z0, z1) - .08, Math.max(x0, x1) + .08, Math.max(z0, z1) + .08, 0, 3); };
  rail(-RW - SW, QUAY - .3, PIER[0], QUAY - .3); rail(PIER[1], QUAY - .3, EX + RW + SW, QUAY - .3);
  ground(PIER[0], QUAY, PIER[1], PIER[2], CURB, T.concrete, 7, [.9, .85, .75]); for (const k of ['E', 'W', 'S']) wall(side([PIER[0], QUAY, PIER[1], PIER[2]], k), -4, CURB, T.concrete, stone);
  rail(PIER[0] + .2, QUAY, PIER[0] + .2, PIER[2]); rail(PIER[1] - .2, QUAY, PIER[1] - .2, PIER[2]); rail(PIER[0], PIER[2] - .2, PIER[1], PIER[2] - .2);
  { const [a, b] = PIER, z0 = QUAY - 5, z1 = QUAY + 32, grn = [.2, .42, .32]; // ferry pier shed
    for (let z = z0; z <= z1; z += 7.4) for (const x of [a + .8, b - .8]) sbox(x - .2, 0, z - .2, x + .2, 4.4, z + .2, [.93, .91, .83]);
    m.box(a - .5, 4.4, z0 - 1, b + .5, 4.8, z1 + 1, [.93, .91, .83]); m.hexa(4.8, [a - .8, b + .8, z0 - 1.4, z1 + 1.4], 6.6, [(a + b) / 2 - 1, (a + b) / 2 + 1, z0 + 1, z1 - 1], grn);
    for (let z = z0 + 3; z < z1; z += 9) { m.box((a + b) / 2 - .7, 4.25, z - .1, (a + b) / 2 + .7, 4.38, z + .1, [.85, 1, .9], 0, 1); light((a + b) / 2, 3.6, z, [.85, 1, .85], 12, .9, 1.4); }
    panel((a + b) / 2, z0 - 1.1, [0, -1], 9, 4.5, 6.3, signsH[2], 0, [.2, .2, .2]); foot.push([a, z0, b, z1]);
    for (let z = QUAY + 6; z < z1; z += 8) for (const x of [a + 3, b - 3]) bench(x, z, false); idle.push({ x: a + 5, z: QUAY + 14, a: 0 }, { x: b - 5, z: QUAY + 20, a: 0 }, { x: a + 6, z: QUAY + 34, a: 0 }); }
  { const x = 150, z = EZ + 17, br = [1, .9, .85]; // brick clock tower
    sbox(x - 5, 0, z - 5, x + 5, .7, z + 5, stone, T.concrete); solid(x - 3, z - 3, x + 3, z + 3, 0, 32); foot.push([x - 3, z - 3, x + 3, z + 3]);
    const r = [x - 3, z - 3, x + 3, z + 3]; for (const k of ['N', 'S', 'E', 'W']) { const s = side(r, k); wall(s, .7, 27, T.brick, br, 3, 3); const p = at(s, .5, .08); panel(p[0], p[1], s.n, 4.2, 21.6, 25.8, { layer: T.clock, uv: [0, 0, 1, 1] }); m.box(p[0] - .5, 6, p[1] - .5, p[0] + .5, 9, p[1] + .5, [.3, .3, .32]); }
    for (const y of [5, 13, 20.5, 26.8]) m.box(x - 3.3, y, z - 3.3, x + 3.3, y + .5, z + 3.3, [.9, .86, .76]);
    m.tube([x, 27.3, z], [x, 31, z], 2.2, 2.2, 8, [.92, .88, .78]); m.blob(x, 31, z, 2.4, 2.6, 2.4, [.5, .62, .56], 0, 10, 6); m.tube([x, 33, z], [x, 37, z], .1, .04, 5, [.8, .7, .4]); light(x, 3, z - 6, [1, .7, .4], 15, 1); light(x, 14, z, [1, .7, .4], 20, 1.3); }
  for (let i = 0; i < 17; i++) { const x = 8 + i * 23; if (Math.abs(x - 150) > 9 && Math.abs(x - 203) > 11) { tree(x, EZ + 13, 1, true); bench(x + 6, QUAY - 3); if (chance(.55)) idle.push({ x: x + 8 + ri(-1, 1), z: QUAY - 1.2, a: ri(-.4, .4) }); } }
  for (let i = 0; i < 8; i++) lamp(30 + i * 48, QUAY - 1, 0, -1);
  for (const x of [60, 100, 250, 300, 345]) stall(x, EZ + 19, 2.6, 1.4, pick([[.75, .2, .16], [.9, .8, .6]]), [0, -1.6]);

  // ---------- taxi office: an open booth on the promenade ----------
  seed('taxi office'); { const x = TAXI.x, z = TAXI.z + 1.4, red = [.62, .14, .1], cream = [.66, .61, .5];
    sbox(x - 4, 0, z + 4.7, x + 4, 3.2, z + 5, cream); for (const k of [-1, 1]) sbox(x + k * 3.88 - .12, 0, z, x + k * 3.88 + .12, 3.2, z + 4.7, cream);
    sbox(x - 3.76, 0, z, x + 3.76, 1.02, z + .5, red); m.box(x - 3.9, 1.02, z - .08, x + 3.9, 1.1, z + .58, [.5, .32, .2], T.wood); m.box(x - 4.4, 3.2, z - .8, x + 4.4, 3.45, z + 5.3, red);
    panel(x, z - .82, [0, -1], 7.6, 3.5, 5.4, taxiSign, 1); m.box(x - 3.9, 3.45, z - .8, x + 3.9, 5.45, z - .6, red); m.quad([x - 3.76, CURB + .02, z + 4.7], [x + 3.76, CURB + .02, z + 4.7], [x + 3.76, CURB + .02, z], [x - 3.76, CURB + .02, z], T.concrete, [.75, .7, .62]);
    sbox(x + 1.6, 0, z + 3.7, x + 3.2, .8, z + 4.5, [.45, .29, .18], T.wood); m.box(x + 2, .8, z + 3.95, x + 2.4, .95, z + 4.25, [.08, .08, .09]); m.box(x - 3.2, 1.5, z + 4.62, x - .6, 2.7, z + 4.7, [.3, .22, .14]); for (let i = 0; i < 10; i++) m.box(x - 3 + i % 5 * .5, 1.75 + (i / 5 | 0) * .5, z + 4.56, x - 2.9 + i % 5 * .5, 1.95 + (i / 5 | 0) * .5, z + 4.6, i % 3 ? [.9, .72, .2] : [.75, .75, .72]); // desk, telephone, board of keys
    m.box(x - 1.2, 3.1, z + 1.9, x + 1.2, 3.18, z + 2.1, [1, .95, .8], 0, 1); light(x, 2.7, z + 1.6, [1, .88, .62], 9, 1.1); light(x, 3.4, z - 2, [1, .5, .3], 11, .9); foot.push([x - 4, z, x + 4, z + 5]); }
  // ---------- stepped market, hill path and lookout ----------
  const steps = (z0, y0, n, dz, dy, hw, c) => { for (let i = 0; i < n; i++) { const z = z0 - i * dz, y = y0 + i * dy; m.quad([LX - hw, y, z], [LX + hw, y, z], [LX + hw, y + dy, z], [LX - hw, y + dy, z], T.concrete, c.map(v => v * .85), [0, 0, hw / 2, .06]); m.quad([LX - hw, y + dy, z], [LX + hw, y + dy, z], [LX + hw, y + dy, z - dz], [LX - hw, y + dy, z - dz], T.concrete, c, [0, z / 5, hw / 2.5, (z + dz) / 5]); } };
  for (let k = 0; k < 8; k++) {
    const z1 = L0 - 14 * k, z0 = z1 - 14; ground(LX - 7, z1 - 8, LX + 7, z1, CURB + 3 * k, T.pave, 3, [.72, .68, .62], 2.5); steps(z1 - 8, CURB + 3 * k, 20, .3, .15, 7, [.78, .75, .7]);
    m.oy = 3 * k;
    for (const s of [-1, 1]) {
      seed('steps ' + k + (s < 0 ? 'W' : 'E')); const gap = (k + (s < 0 ? 0 : 1)) % 3 !== 2; // two lots in three keep a doorway clear between the stalls and the steps
      const r = s < 0 ? [LX - 21, z0, LX - 7, z1] : [LX + 7, z0, LX + 21, z1], f = s < 0 ? 'E' : 'W';
      building(r, { floors: 5 + R() * 6 | 0, type: chance(.8) ? 'tong' : 'estate', street: k ? [f] : [f, 'S'], back: k === 7 ? ['N', s < 0 ? 'W' : 'E'] : [s < 0 ? 'W' : 'E'], party: k ? ['N', 'S'] : ['N'], busy: .55 }); if (s > 0) for (const q of k === 7 ? ['E', 'N'] : ['E']) wall(side(r, q), -7, 0, T.concrete, [.7, .68, .62], 10, 10); // foundations, seen from the tram
      for (let i = 0; i < 2; i++) bay([LX + s * 6.95, z1 - .15 - i * 3.95], [0, -1], [-s, 0], i && gap ? 1.95 : 3.7, k === 3 && i ? 'cook' : 'wet');
    }
    m.oy = 0; seed('lane ' + k);
    { const y = 3 * k; m.oy = y; hung(LX + (k % 2 ? 3.6 : -3.4), z1 - (k ? 2 : .4), [0, 1], k ? 4.4 : 6, k ? 4.2 : 4.4, signsP[[0, 1, 9, 2, 3, 11, 1, 8][k]]); light(LX, 3.4, z1 - 11, [1, .7, .4], 9, .6); m.oy = 0; }
    if (k % 2 === 0) music.push([LX, z1 - 4]);
  }
  lanes.push({ a: [LX, L0 + 1], b: [LX, L1 + 1], w: 2.7, n: 62 });
  for (let k = 0; k < 11; k++) { const z = L1 - 19 * k, y = CURB + 24 + 13 * k; ground(LX - 2.5, z - 4, LX + 2.5, z, y, T.concrete, 5, [.85, .82, .75], 2.5); steps(z - 4, y, 52, 15 / 52, .25, 2.5, [.85, .82, .75]); m.oy = y; lamp(LX - 2.4, z - 2, 1, 0); m.oy = 0; }
  for (let i = 0; i < 69; i++) for (const s of [-1, 1]) { const z = L1 - i * 3 - .1, y = pathY(z), y2 = pathY(z - 3), x = LX + s * 2.6; m.box(x - .05, y - 1.5, z - .05, x + .05, y + .95, z + .05, [.36, .34, .3]); m.quad([x, y + .82, z], [x, y2 + .82, z - 3], [x, y2 + .92, z - 3], [x, y + .92, z], 0, [.4, .38, .34]); m.quad([x, y - 2.5, z], [x, y2 - 2.5, z - 3], [x, y2, z - 3], [x, y, z], T.concrete, [.6, .58, .52]); }
  m.oy = TOP; seed('lookout');
  ground(LX - 15, L3, LX + 15, L2, CURB, T.pave, 4, [.95, .88, .78]); wall({ a: [LX - 15, L2], b: [LX + 15, L2], n: [0, 1] }, -14, CURB, T.concrete, [.7, .68, .62]); for (const s of [-1, 1]) wall(s < 0 ? { a: [LX - 15, L3], b: [LX - 15, L2], n: [-1, 0] } : { a: [LX + 15, L2], b: [LX + 15, L3], n: [1, 0] }, -14, CURB, T.concrete, [.7, .68, .62]);
  rail(LX - 15, L2 - .15, LX - 2.6, L2 - .15); rail(LX + 2.6, L2 - .15, LX + 15, L2 - .15); rail(LX - 14.9, L3, LX - 14.9, L2); rail(LX + 14.9, L3, LX + 14.9, TRAM.z1 - 2.2); rail(LX + 14.9, TRAM.z1 + 2.2, LX + 14.9, L2);
  { const x = LX - 8, z = L3 + 6, red = [.62, .13, .09]; for (const a of [-2.6, 2.6]) for (const b of [-2, 2]) { m.tube([x + a, 0, z + b], [x + a, 3.2, z + b], .16, .16, 8, red); solid(x + a - .16, z + b - .16, x + a + .16, z + b + .16, 0, 3.2); } m.hexa(3.1, [x - 3.8, x + 3.8, z - 3.2, z + 3.2], 4.9, [x - 1.2, x + 1.2, z - .2, z + .2], W3, T.tile); m.box(x - 1.4, 4.8, z - .3, x + 1.4, 5.15, z + .3, [.8, .62, .2]); m.box(x - 2.8, 2.9, z - 2.2, x + 2.8, 3.1, z + 2.2, [.75, .55, .2]); bench(x, z); m.ball(x, 2.6, z, .25, .3, .25, [1, .3, .12], 8, 6, 1); light(x, 2.4, z, [1, .5, .22], 10, 1, 1.8); }
  for (const a of [-11, -5.5, 5.5, 11]) bench(LX + a, L2 - 3.4); lamp(LX + 12, L3 + 9, -1, 0); for (const a of [-13, -5.4, 5, 9, 13]) tree(LX + a, L3 + 1.2, 1.15);
  for (const [a, k] of [[-10.6, 1], [-9.7, 2], [-6.2, 0], [4.4, 1], [5.3, 1], [6.4, 2], [10.5, 0], [11.4, 2]]) idle.push({ x: LX + a, z: L2 - .85, a: ri(-.25, .25), k }); stall(LX + 11, L3 + 5, 2.6, 1.4, [.75, .2, .16], [0, -1.4]);
  m.oy = 0;

  // ---------- the tram: two stations, bed, rails, sleepers and cable ----------
  seed('tram'); { const x = LX + TRAM.dx, grn = [.12, .36, .25], cream = [.84, .78, .62], stone = [.62, .6, .55];
    ground(LX + 21, L0 - 14, LX + 34, L0 + .1, CURB + .02, T.pave, 4, [.85, .8, .72]); for (const a of [LX + 21, LX + 33.7]) sbox(a, 0, L0 - 14, a + .3, 5, L0 - .1, cream, T.concrete);
    m.box(LX + 21, 5, L0 - 14, LX + 34, 5.35, L0 + .9, grn); m.box(x - 5, 5.35, L0 + .5, x + 5, 7.8, L0 + .8, grn); panel(x, L0 + .83, [0, 1], 9.2, 5.45, 7.7, tramSign, 1); halos.push({ x, y: 6.5, z: L0 + 1.4, c: [1, .8, .4], s: 7 });
    for (const a of [LX + 21.7, x - 2.6, x + 2.6, LX + 33.3]) m.box(a - .16, 0, L0 - .5, a + .16, 5, L0 - .15, grn); for (const [a, b] of [[LX + 21.8, x - 2.7], [x + 2.7, LX + 33.2]]) { for (const y of [.5, 1]) m.box(a, y, L0 - .36, b, y + .07, L0 - .28, [.75, .6, .25]); for (let q = a; q < b; q += .5) m.box(q, .1, L0 - .34, q + .04, 1, L0 - .3, [.75, .6, .25]); }
    for (const s of [-1, 1]) { m.box(s < 0 ? LX + 21.3 : x + 1.7, .1, L0 - 13.5, s < 0 ? x - 1.7 : LX + 33.7, .75, L0 - 2, stone, T.concrete); m.box(x + s * 4.4 - 1, .75, L0 - 9, x + s * 4.4 + 1, 1.2, L0 - 8.5, [.5, .32, .2], T.wood); m.box(x + s * 3 - .1, 4.6, L0 - 11, x + s * 3 + .1, 4.68, L0 - 2, [1, .95, .8], 0, 1); light(x + s * 3, 4.4, L0 - 7, [1, .86, .6], 11, 1); } light(x, 4.2, L0 + 1.5, [1, .8, .5], 10, .9);
    m.oy = TOP; { const z = TRAM.z1; m.box(LX + 15, -14, z - 7, LX + 20, -.95, z + 2, stone, T.concrete); m.box(LX + 14.4, 4.2, z - 5.6, LX + 20.4, 4.5, z + 5.6, grn); for (const a of [LX + 15.05, LX + 19.7]) for (const b of [z - 5, z + 5]) m.box(a - .12, -3, b - .12, a + .12, 4.2, b + .12, grn); ground(LX + 15, z - 2.2, LX + 15.35, z + 2.2, CURB, T.concrete, 4, stone); m.box(LX + 14.42, 4.5, z - 3.7, LX + 14.6, 6.3, z + 3.7, grn); panel(LX + 14.4, z, [-1, 0], 7, 4.55, 6.25, tramSign, 1); light(LX + 14, 3.6, z, [1, .82, .5], 11, 1.1, 2); } m.oy = 0;
    const END = TRAM.z1 - 6, N = 111, zs = i => L0 - 3 + (END - L0 + 3) * i / N; for (let i = 0; i < N; i++) { const p = zs(i), q = zs(i + 1), loop = Math.abs(tramTrack(p, 1).x - tramTrack(p).x) + Math.abs(tramTrack(q, 1).x - tramTrack(q).x) > .01; for (const s of loop ? [-1, 1] : [0]) { const A = tramTrack(p, s), B = tramTrack(q, s);
      const top = (a, b, h, l, c) => m.quad([A.x + a, A.y + h, p], [A.x + b, A.y + h, p], [B.x + b, B.y + h, q], [B.x + a, B.y + h, q], l, c, [0, p / 5, (b - a) / 5, q / 5]), up = (a, h0, h1, l, c, w) => { const P = [A.x + a, A.y, p], Q = [B.x + a, B.y, q], [u, v] = w ? [Q, P] : [P, Q]; m.quad([u[0], u[1] + h0, u[2]], [v[0], v[1] + h0, v[2]], [v[0], v[1] + h1, v[2]], [u[0], u[1] + h1, u[2]], l, c, [0, 0, .6, (h1 - h0) / 5]); };
      top(-1.55, 1.55, 0, T.concrete, [.55, .52, .47]); up(-1.55, -8, 0, T.concrete, stone, true); up(1.55, -8, 0, T.concrete, stone, false);
      m.ix.tier = 1; for (const a of [-.75, .69]) { top(a, a + .07, .13, 0, [.62, .6, .58]); up(a, 0, .13, 0, [.3, .22, .17], true); up(a + .07, 0, .13, 0, [.3, .22, .17], false); } top(-.03, .03, .09, 0, [.1, .1, .1]);
      m.ix.tier = 2; for (let k = 0; k < 3; k++) { const f = k / 3, g = f + .09, P = f => [A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f + .05, p + (q - p) * f], a = P(f), b = P(g); m.quad([a[0] - 1.1, a[1], a[2]], [a[0] + 1.1, a[1], a[2]], [b[0] + 1.1, b[1], b[2]], [b[0] - 1.1, b[1], b[2]], T.wood, [.4, .3, .22]); } m.ix.tier = 0; } }
    for (const z of [-50, -90, -130, -215, -255, -295]) { const p = tramTrack(z); m.oy = p.y - CURB; lamp(p.x + 2.3, z, -1, 0); m.oy = 0; } }

  seed('temple'); buildTemple({ m, T, CURB, sbox, solid, ground, light, halos, lamp, bench, tree, idle, music, steps, panel, templeSign, ri, chance });

  seed('backdrop');
  // ---------- backdrop: hills, outer districts, the island across the water ----------
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  function hills(x0, x1, z0, z1, nx, nz, H) { const P = (i, j) => { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; return [x, H(x, z, j / nz), z]; }; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), k = .7 + hash(i, j) * .3; m.quad(d, c, b, a, 0, a[1] > 130 && hash(j, i) < .15 ? [.36 * k, .38 * k, .3 * k] : [.28 * k, .38 * k, .22 * k]); } }
  const hillY = (x, z) => { // the ridge, reshaped near the path so the lookout sees over the city
    const big = Math.sin(Math.min(1, Math.max(0, -60 - z) / 790 * 1.6) * Math.PI / 2) * (120 + 170 * vn(x * .005, 3) + 60 * vn(x * .016, z * .012)) - 5, dx = Math.abs(x - LX);
    let p = pathY(z) - (dx < 9 ? 2.6 : 1.6) + (dx > 12 ? (vn(x * .07, z * .07) - .7) * 4 : 0); if (z < L5 - 2) p += (L5 - 2 - z) * .75; if (z < L0 && z > L3) { const q = tramTrack(z); if (Math.abs(x - q.x) < 6.2) p = Math.min(p, q.y - 1); } const t = Math.min(1, Math.max(0, (dx - 55) / 200)), s = t * t * (3 - 2 * t); return p * (1 - s) + big * s; };
  { const xs = [], zs = []; for (let x = -1100; x <= 1500; x += x >= 60 && x < 324 ? 6 : 58) xs.push(x); for (let z = -24; z >= -860; z -= z > -520 ? 5 : 56) zs.push(z);
    const P = (x, z) => [x, hillY(x, z), z]; for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = xs[i], b = xs[i + 1], c = zs[j + 1], d = zs[j], k = .55 + hash(i, j) * .3; m.quad(P(a, d), P(b, d), P(b, c), P(a, c), T.leaf, [.66 * k, .66 * k, .55 * k], [a / 5, c / 5, b / 5, d / 5]); } }
  for (let i = 0; i < 760; i++) { const z = ri(-128, -331), dx = ri(5.5, 80) * (chance(.5) ? 1 : -1), x = LX + dx, s = ri(1.6, 3.1), y = hillY(x, z), k = ri(.55, .95); if (z < -290 && Math.abs(dx) < 34 && y + s * 2 > 158 || Math.abs(x - tramTrack(z).x) < 3.6 + s * 1.25) continue; m.blob(x, y + s * .7, z, s * 1.25, s, s * 1.25, [.75 * k, .85 * k, .6 * k], T.leaf, 8, 5); }
  { const keep = R; R = rng(hashId('temple woods')); for (let i = 0; i < 420; i++) { const z = ri(L3 - 3, L5 - 34), dx = ri(5.4, 74) * (chance(.5) ? 1 : -1), s = ri(1.6, 3.2), k = ri(.55, .95); if (z < L4 + 4 && z > L5 - 4 && Math.abs(dx) < 27 + s * 1.3) continue; m.blob(LX + dx, hillY(LX + dx, z) + s * .7, z, s * 1.25, s, s * 1.25, [.75 * k, .85 * k, .6 * k], T.leaf, 8, 5); } R = keep; }
  hills(-1500, 2000, 930, 1700, 52, 14, (x, z, t) => Math.sin(Math.min(1, t * 1.7) * Math.PI / 2) * (130 + 260 * vn(x * .0036 + 9, 7) * (1 - Math.min(.7, Math.abs(x - 250) / 2200)) + 60 * vn(x * .015, z * .012)) - 3);
  const far = (x, z, w, d, h, L, c, uv = 14) => { for (const k of ['N', 'S', 'E', 'W']) wall(side([x, z, x + w, z + d], k), 0, h, L, c, uv, uv, 0, false); m.quad([x, h, z + d], [x + w, h, z + d], [x + w, h, z], [x, h, z], T.concrete, c); };
  m.quad([-1500, 1, 1400], [2000, 1, 1400], [2000, 1, 870], [-1500, 1, 870], 0, [.35, .36, .33]); m.quad([-1500, -4, 870], [-1500, 1, 870], [2000, 1, 870], [2000, -4, 870], 0, [.4, .4, .38]);
  // towers on the slopes below the lookout
  for (let i = 0, n = 0; i < 600 && n < 64; i++) { const s = chance(.5) ? 1 : -1, w = ri(13, 19), d = ri(12, 17), x = LX + s * ri(30, 200) - w / 2, z = ri(-235, -42), y = Math.max(0, hillY(x + w / 2, z + d)) - 6, h = Math.min(ri(34, 62), 128 - (z + 330) * .16 - y); if (h < 20 || (Math.abs(x + w / 2 - LX) < 34 && z < -110)) continue; n++; const L = lay(pick(['estate', 'ribbon', 'estate', 'hotel'])), col = pick([W3, [1, .93, .82], [.86, .92, .95]]); if (Math.abs(x + w / 2 - LX - TRAM.dx) < w / 2 + 5) continue; /* in the way of the tram */ m.oy = y; far(x, z, w, d, h, L, col); m.box(x + w * .3, h, z + d * .3, x + w * .65, h + 3.4, z + d * .7, [.62, .6, .56], T.concrete); m.oy = 0; }
  // strings of lamps along both shores
  for (let x = -900; x < 1450; x += 13) { halos.push({ x, y: 5, z: 872, c: [1, .55, .16], s: 9 }); if (x < -20 || x > 410) halos.push({ x, y: 6, z: QUAY - 2, c: [1, .6, .22], s: 5 }); }
  for (let i = 0; i < 9; i++) { const x = -260 + i * 118 + ri(-30, 30), w = ri(24, 32), h = ri(110, 225), z = ri(905, 960), g = lay(pick(['office', 'ribbon'])); far(x, z, w, w, h, g, W3, 26); far(x + w * .15, z + w * .15, w * .7, w * .7, h + 14, g, W3, 26); if (i % 3 === 0) m.hexa(h + 14, [x + w * .2, x + w * .8, z + w * .2, z + w * .8], h + 26, [x + w * .45, x + w * .55, z + w * .45, z + w * .55], [1, .8, .5], 0, .9); m.box(x + w / 2 - .6, h + 26, z + w / 2 - .6, x + w / 2 + .6, h + 50, z + w / 2 + .6, [.6, .6, .6]); halos.push({ x: x + w / 2, y: h + 18, z: z - 2, c: [1, .75, .4], s: i % 3 ? 12 : 24 }); }
  for (let i = 0; i < 210; i++) { const x = ri(-900, 1450), row = i % 3, c = 1 - Math.abs(x - 270) / 1700, h = ri(28, 75 + 85 * c * c) + row * 12, w = ri(18, 38), z = 885 + row * 45 + ri(0, 16); far(x, z, w, ri(16, 26), h, lay(pick(['office', 'ribbon', 'hotel', 'estate', 'ribbon'])), pick([W3, [.9, .92, .95], [1, .92, .85]]), 25); if (row === 0 && chance(.4)) { const g = pick(signsH); panel(x + w / 2, z - .5, [0, -1], w, h, h + w / 4, g, 1); halos.push({ x: x + w / 2, y: h + 3, z: z - 2, c: g.col, s: 26 }); } }
  for (const [a, b] of [[-420, -28], [EX + 28, 880]]) { m.quad([a, .1, QUAY], [b, .1, QUAY], [b, .1, -80], [a, .1, -80], 0, [.4, .39, .36]); for (let i = 0; i < 90; i++) { const x = ri(a, b - 24), z = ri(-60, QUAY - 26); far(x, z, ri(14, 24), ri(14, 22), ri(14, 52), lay(pick(['tong', 'estate', 'ribbon', 'hotel'])), pick([W3, [.95, .88, .8], [.85, .93, .9]])); } }
  m.quad([-420, .1, -20], [880, .1, -20], [880, .1, -75], [-420, .1, -75], 0, [.36, .38, .3]);

  // ---------- collision lookup ----------
  const SC = 8, sg = new Map(), gk = (a, b) => a * 4096 + b;
  for (const s of solids) for (let a = Math.floor(s.x0 / SC); a <= Math.floor(s.x1 / SC); a++) for (let b = Math.floor(s.z0 / SC); b <= Math.floor(s.z1 / SC); b++) { const k = gk(a, b); sg.has(k) ? sg.get(k).push(s) : sg.set(k, [s]); }
  const near = (x, z) => { const out = new Set(), a = Math.floor(x / SC), b = Math.floor(z / SC); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of sg.get(gk(a + i, b + j)) || []) out.add(s); return out; };
  const groundY = (x, z) => { if (z < L0) return pathY(z); if (x < -RW || z < -RW || x > EX + RW || z > EZ + RW) return CURB; const a = Math.abs(x - Math.round(x / PX) * PX), b = Math.abs(z - Math.round(z / PZ) * PZ); return a < RW || b < RW ? 0 : CURB; };

  // ---------- shop units: kind, front, fascia and doorway ----------
  const doors = shopUnits(), hotels = fronts.map(hotelFront); doors.push(...hotels);
  function shopUnits() {
    const NM = [PX + RW + SW, 2 * PX - RW - SW, 3.5 * PZ]; // night market lane: x0, x1, z
    const onStreet = (x, z) => z < L0 ? Math.abs(x - LX) < 2.6 : groundY(x, z) === 0 || (Math.abs(z - NM[2]) < 1.2 && x > NM[0] && x < NM[1]);
    const inBounds = (x, z) => z < L0 + .4 ? Math.abs(x - LX) < 6.62 && z > L1 : x > -RW - SW + .36 && x < EX + RW + SW - .36 && z < QUAY - .8;
    // can somebody on foot get from the doorway to the street?
    function reachable(x, z, n) {
      const list = [...near(x + n[0] * 3, z + n[1] * 3)], folk = idle.filter(p => Math.abs(p.x - x) < 12 && Math.abs(p.z - z) < 12);
      const free = (x, z) => { if (!inBounds(x, z)) return false; const y = groundY(x, z); for (const b of list) if (b.y1 > y + .45 && b.y0 < y + 1.75) { const dx = x - Math.max(b.x0, Math.min(b.x1, x)), dz = z - Math.max(b.z0, Math.min(b.z1, z)); if (dx * dx + dz * dz < .16) return false; } for (const p of folk) if ((p.x - x) ** 2 + (p.z - z) ** 2 < .42) return false; return true; };
      for (let o = 0; ; o += .35) { const a = x + n[0] * o, b = z + n[1] * o; if (o > 8 || !free(a, b)) break; if (onStreet(a, b)) return true; }
      if (!free(x, z)) return false; const Q = [[0, 0]], seen = new Set(['0,0']);
      for (let h = 0; h < Q.length && h < 900; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = Q[h][0] + a, j = Q[h][1] + b, k = i + ',' + j, X = x + i * .3, Z = z + j * .3; if (Math.abs(i) > 26 || Math.abs(j) > 26 || seen.has(k)) continue; seen.add(k); if (!free(X, Z)) continue; if (onStreet(X, Z)) return true; Q.push([i, j]); }
      return false;
    }
    const out = []; let last = '';
    for (const u of units) {
      const sd = hashId(u.id), r = rng(sd), pk = a => a[r() * a.length | 0], { s, i, n, w } = u, wantOpen = r() < OPEN_SHARE, kOpen = pk(OPEN_MIX), kShut = pk(CLOSED_MIX), aw = r(), awC = pk([[.7, .2, .17], [.2, .45, .3], [.25, .35, .6], [.85, .75, .5]]), sg1 = r(), fav = r() < .5 ? 1 : -1;
      const L = w * n; let door = null; m.oy = u.oy; u.seed = sd; u.kind = kShut;
      if (wantOpen || u.oy || Math.abs(s.a[1] - NM[2]) < 8) for (const o of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) { // slide the door along the front until it is clear; the two markets take every doorway they can get
        const d = o * fav * .25; if (Math.abs(d) > w / 2 - .95) continue; const t = ((i + .5) * w + d) / L, p = at(s, t), q = at(s, t, DOOR.out);
        if (Math.abs(groundY(q[0], q[1]) - CURB - u.oy) > .02 || Math.abs(groundY(...at(s, t - .7 / L, .3)) - CURB - u.oy) > .02 || Math.abs(groundY(...at(s, t + .7 / L, .3)) - CURB - u.oy) > .02) continue;
        if (reachable(q[0], q[1], s.n)) { door = { x: p[0], z: p[1], sx: q[0], sz: q[1] }; break; }
      }
      if (door) u.kind = kOpen; if (u.hotel) { if (door) { const a = shopSigns[u.kind]; let e = sg1 * a.length | 0; if (a[e].en === last) e = (e + 1) % a.length; last = a[e].en; } continue; } // hotelFront() goes here instead
      const K = KIND[u.kind], c = at(s, (i + .5) / n), N = s.n, layer = T[K.front];
      for (let q = 0; q < 2; q++) { const e = at(s, (i + .25 + q * .5) / n); panel(e[0], e[1], N, w / 2, 0, 4.3, { layer, uv: [q / 2, 0, (q + 1) / 2, 1] }); }
      let sign; if (K.open) { const a = shopSigns[u.kind]; let e = sg1 * a.length | 0; if (a[e].en === last) e = (e + 1) % a.length; sign = a[e]; last = sign.en; } else sign = signsH[K.signs[sg1 * K.signs.length | 0]];
      const f = at(s, (i + .5) / n, .18); panel(f[0], f[1], N, w * .94, 3.25, 4.2, sign, 1);
      if (K.front !== 'sShut' && K.front !== 'sStair') light(c[0] + N[0] * 1.2, 2.4, c[1] + N[1] * 1.2, [1, .8, .5], 9, .75);
      if (aw < .45 && !u.arcade && u.kind !== 'upstairs') { const a = at(s, (i + .04) / n, 0), b = at(s, (i + .96) / n, 0), A = at(s, (i + .04) / n, 1.7), B = at(s, (i + .96) / n, 1.7); m.quad([A[0], 2.75, A[1]], [B[0], 2.75, B[1]], [b[0], 3.2, b[1]], [a[0], 3.2, a[1]], 0, awC); }
      if (door) { doorway(door, N, u.kind); out.push({ id: u.id, type: u.kind, seed: sd, x: door.x, z: door.z, sx: door.sx, sz: door.sz, nx: N[0], nz: N[1], y: CURB + u.oy, name: [sign.en, sign.zh], sign, street: placeName(door.sx, door.sz) }); }
    }
    m.oy = 0; return out;
  }
  // the way in: a solid closed door, its frame, a mat and a small OPEN board readable from along the pavement
  function doorway(d, N, kind) {
    const k = OPEN_MIX.indexOf(kind), t = [N[1], -N[0]], P = (a, o) => [d.x + t[0] * a + N[0] * o, d.z + t[1] * a + N[1] * o], h = DOOR.w / 2, col = [[.55, .36, .2], [.3, .45, .36], [.62, .2, .14]][k], y0 = CURB, y1 = CURB + DOOR.h;
    const q = P(0, .05); panel(q[0], q[1], N, DOOR.w, y0, y1, { layer: T.iDoor, uv: [k * .328 + .004, .004, k * .328 + .316, .62] }, 0);
    const F = (a, b, o0, o1, ya, yb) => { const p = P(a, o0), r = P(b, o1); m.quad([p[0], ya, p[1]], [r[0], ya, r[1]], [r[0], yb, r[1]], [p[0], yb, p[1]], 0, col); };
    for (const s of [-1, 1]) { const a = s * h, b = s * (h + .13); F(Math.min(a, b), Math.max(a, b), .16, .16, 0, y1 + .13); F(a, a, .16, 0, 0, y1); F(b, b, 0, .16, 0, y1 + .13); } F(-h, h, .16, .16, y1, y1 + .13);
    { const a = P(-h, .2), b = P(h, .2), c = P(h, .85), e = P(-h, .85); m.quad([e[0], CURB + .015, e[1]], [c[0], CURB + .015, c[1]], [b[0], CURB + .015, b[1]], [a[0], CURB + .015, a[1]], T.iDoor, W3, [.53, .68, .98, .9]); }
    const uv = [.004, .66, .496, .92], b = P(h + .1, .62), y = 2.32; for (const s of [1, -1]) panel(b[0] + t[0] * s * .02, b[1] + t[1] * s * .02, [t[0] * s, t[1] * s], .86, y, y + .45, { layer: T.iDoor, uv }, 1);
    const l = P(0, .9); light(l[0], 1.9, l[1], [1, .74, .4], 4.5, .7);
  }

  // A hotel takes a whole side of its building: stone front, solid double doors under a lit canopy, and a tall neon sign at one end
  function hotelFront({ h, s, L }) {
    const N = s.n, k = tier(h.rich), sign = hotelSigns[HOTELS.indexOf(h)], w = HDOOR.w / 2, c = at(s, .5), t = [N[1], -N[0]], P = (a, o) => [c[0] + t[0] * a + N[0] * o, c[1] + t[1] * a + N[1] * o], y1 = CURB + HDOOR.h, metal = [[.42, .4, .36], [.66, .66, .62], [.82, .64, .3]][k];
    const slab = (a0, a1, o0, o1, ya, yb, col, l = 0, em = 0) => { const p = P(a0, o0), q = P(a1, o1); m.box(Math.min(p[0], q[0]), ya, Math.min(p[1], q[1]), Math.max(p[0], q[0]), yb, Math.max(p[1], q[1]), col, l, em); };
    for (let i = 0, n = Math.round(L / 3.2); i < n; i++) { const p = P(L * ((i + .5) / n - .5), 0); panel(p[0], p[1], N, L / n, 0, 4.3, { layer: T.hFront, uv: [k / 3 + .004, 0, (k + 1) / 3 - .004, 1] }, 0); }
    { const p = P(0, .1), a = k / 2 % 1, b = (k >> 1) / 2; panel(p[0], p[1], N, HDOOR.w, CURB, y1, { layer: T.hDoor, uv: [a + .003, b + .003, a + .497, b + .497] }, 0); }
    for (const e of [-1, 1]) slab(e * w, e * (w + .22), 0, .24, 0, y1 + .2, metal); slab(-w, w, 0, .24, y1, y1 + .2, metal);
    const cw = Math.min(L * .72, 7.2) / 2, cy = 3, co = 2.5, ct = cy + cw / 3.4; slab(-cw, cw, .02, co, cy, ct, metal.map(v => v * .55)); slab(-cw - .04, cw + .04, .02, co + .04, cy - .07, cy + .03, metal); slab(-cw + .15, cw - .15, .3, co - .15, cy - .09, cy - .068, [1, .86, .56], 0, 1); // canopy, glowing underneath
    { const p = P(0, co + .02); panel(p[0], p[1], N, cw * 2 - .1, cy + .05, ct - .02, sign.h, 1); } for (let a = -cw + .2; a <= cw; a += .5) slab(a - .05, a + .05, co, co + .1, cy - .06, cy + .02, [1, .92, .66], 0, 1);
    const l = P(0, 1.4); light(l[0], 2.6, l[1], [1, .8, .48], 9, 1.3); light(l[0], cy + .8, l[1], sign.h.col, 12, .6, 4);
    projecting(s, .91, .25, 2.1, 5, 8.4, sign.v, false);
    const mat = (a, o) => { const p = P(a, o); return [p[0], CURB + .015, p[1]]; }; m.quad(mat(-w, 2.3), mat(w, 2.3), mat(w, .15), mat(-w, .15), T.iCarpet, k === 2 ? [.62, .12, .12] : k ? [.2, .36, .32] : [.4, .28, .2], [0, 0, 1.2, 1.2]);
    for (const e of [-1, 1]) { const a = e * (w + .85), p = P(a, .42), q = { x0: p[0] - .33, z0: p[1] - .33, x1: p[0] + .33, z1: p[1] + .33, y0: 0, y1: 1.2 }; slab(a - .32, a + .32, .1, .74, 0, .62, k === 2 ? [.86, .82, .74] : [.5, .3, .2]); m.blob(p[0], .95, p[1], .4, .42, .4, [.8, 1.05, .75], T.leaf); // planter and wall lamp each side
      for (let i = Math.floor(q.x0 / SC); i <= Math.floor(q.x1 / SC); i++) for (let j = Math.floor(q.z0 / SC); j <= Math.floor(q.z1 / SC); j++) { const g = gk(i, j); sg.has(g) ? sg.get(g).push(q) : sg.set(g, [q]); }
      slab(a - .09, a + .09, 0, .16, 1.95, 2.35, metal); slab(a - .07, a + .07, .16, .24, 1.9, 2.4, [1, .84, .52], 0, 1); }
    const out = P(0, DOOR.out + .2); return { id: h.at, type: 'hotel', seed: hashId('hotel ' + h.at), rich: h.rich, lobby: h.lobby, bed: h.bed, x: c[0], z: c[1], sx: out[0], sz: out[1], nx: N[0], nz: N[1], y: CURB, name: [h.en + ' HOTEL', h.zh + '酒店'], sign: sign.h, street: placeName(out[0], out[1]) };
  }

  // ---------- bake neon and lamp light into the vertices ----------
  const CELL = 6, grid = new Map();
  for (const l of lights) for (let a = Math.floor((l.x - l.r) / CELL); a <= Math.floor((l.x + l.r) / CELL); a++) for (let b = Math.floor((l.z - l.r) / CELL); b <= Math.floor((l.z + l.r) / CELL); b++) { const k = gk(a, b); grid.has(k) ? grid.get(k).push(l) : grid.set(k, [l]); }
  for (const [k, g] of grid) grid.set(k, Float64Array.from(g.flatMap(l => [l.x, l.y, l.z, l.r, l.r * l.r, l.i, ...l.c]))); // flat, so a lookup touches one block of memory
  let lastK = NaN, lastG;
  function sample(x, y, z, nx, ny, nz, out = [0, 0, 0]) {
    const key = gk(Math.floor(x / CELL), Math.floor(z / CELL)), g = key === lastK ? lastG : (lastK = key, lastG = grid.get(key)); let r0 = 0, r1 = 0, r2 = 0; out[0] = out[1] = out[2] = 0; if (!g) return out;
    for (let j = 0; j < g.length; j += 9) { const dx = g[j] - x, dy = g[j + 1] - y, dz = g[j + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > g[j + 4]) continue; const d = Math.sqrt(d2) + .01, q = 1 - d / g[j + 3], k = q * q * g[j + 5] * (nx === undefined ? .8 : .35 + .75 * Math.max(0, (dx * nx + dy * ny + dz * nz) / d)); r0 += g[j + 6] * k; r1 += g[j + 7] * k; r2 += g[j + 8] * k; }
    out[0] = r0 / (1 + r0 * .62); out[1] = r1 / (1 + r1 * .62); out[2] = r2 / (1 + r2 * .62); return out;
  }
  for (let i = 0, f = m.f, c = [0, 0, 0]; i < m.n; i++) { const o = i * S; if (f[o + 12] > .5) continue; sample(f[o], f[o + 1], f[o + 2], f[o + 3], f[o + 4], f[o + 5], c); f[o + 13] = c[0]; f[o + 14] = c[1]; f[o + 15] = c[2]; }

  return { mesh: m, chunks: m.chunk(chunkAt), lamps, halos, idle, foot, music, lanes, sample, near, groundY, doors, hotels, unitCount: units.length };
}
