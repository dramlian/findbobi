// The places in the story. Each set adds its geometry to a mesh and returns the light and sky it is seen in.
import { modelMat, rng } from '../gl.js';
import { part, loft, mul, newMesh } from './figures.js';
import { uv, NEON } from './pictures.js';
import { BLOCK, HOME } from './looks.js';
const SPELL = [.25, 1, .35];
const box = (m, x0, y0, z0, x1, y1, z1, c, em = 0) => { part(m, 0); m.box(x0, y0, z0, x1, y1, z1, c, 0, em); };
export const picture = (m, k, x, y, z, w, h, { em = 0, tilt = 0, a = 0 } = {}) => { part(m, 0, 1); const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * c, y + v * Math.cos(tilt), z - u * s - v * Math.sin(tilt)]; m.quad(P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), 0, [1, 1, 1], uv(k), em); };
// rising bubbles or smoke: n balls that float up, grow and vanish
export function puffs(n, [x, y, z], { col = SPELL, r = .12, high = 1.6, wide = .35, speed = .35, em = .8 } = {}) { const b = newMesh(); part(b); b.ball(0, 0, 0, 1, 1, 1, col, 10, 8, em); return Array.from({ length: n }, (_, i) => ({ mesh: b, at(t) { const k = (t * speed + i / n) % 1; return modelMat(x + Math.sin(i * 2.4 + t * .8) * wide * (.4 + k), y + k * high, z + Math.cos(i * 3.7) * wide * .6, 0, r * Math.sin(Math.PI * Math.min(1, k * 1.05 + .03)) * (.6 + .5 * (i % 3) / 2) + .001); } })); }

// ---------- a housing block; its front faces +z and starts at x, z ----------
const FLOOR = 2.8, COL = 2.6;
export function block(m, x, z, { floors = BLOCK.floors, cols = BLOCK.cols, lit = [], glow = null, seed = 1, shade = 1, stairs = [3, 9, 15] } = {}) {
  const w = cols * COL, h = floors * FLOOR + 1.6, R = rng(seed), C = c => mul(c, shade); box(m, x, 0, z - 12, x + w, h, z, C(BLOCK.wall)); box(m, x - .12, h, z - 12.1, x + w + .12, h + .45, z + .14, C(BLOCK.white));
  box(m, x, 0, z, x + w, 1.35, z + .05, C(BLOCK.seam)); for (const s of stairs) { box(m, x + s * COL - .05, 1.35, z, x + (s + 1) * COL + .05, h, z + .05, C(BLOCK.lime)); box(m, x + (s - .85) * COL, h + .45, z - 8, x + (s + 1.25) * COL, h + 3, z - 3, C(BLOCK.white)); }
  for (const s of [0, cols - 1]) box(m, x + s * COL, 1.35, z, x + (s + 1) * COL, h, z + .04, C(BLOCK.white));
  for (let j = 0; j < floors; j++) { const y = 2.0 + j * FLOOR; for (let i = 0; i < cols; i++) {
    const X = x + i * COL + .4, on = lit.some(l => l[0] === i && l[1] === j), g = on ? glow || BLOCK.lit : C(mul(BLOCK.glass, .8 + R() * .8)); if (j === 0 && stairs.includes(i)) continue;
    box(m, X, y, z + .04, X + 1.8, y + 1.45, z + .1, on ? mul(g, .75) : C(BLOCK.white)); for (const [a, b] of [[.1, .86], [.94, 1.7]]) box(m, X + a, y + .1, z + .06, X + b, y + 1.35, z + .13, g, on ? 1 : .15);
  } }
  for (const s of stairs) { const X = x + s * COL; box(m, X - .3, 2.75, z, X + COL + .3, 2.95, z + 1.9, C(BLOCK.white)); box(m, X + .35, 0, z, X + COL - .35, 2.5, z + .16, C([.3, .32, .36])); box(m, X + .5, .15, z + .1, X + 1.25, 2.35, z + .2, C([.5, .62, .7])); box(m, X + 1.35, .15, z + .1, X + 2.1, 2.35, z + .2, C([.5, .62, .7])); }
}
function car(m, x, z, c, d = 1) { part(m, 0); m.hexa(.32, [x - 2, x + 2, z - .82, z + .82], .85, [x - 1.95, x + 1.95, z - .78, z + .78], c); part(m, 0); m.hexa(.85, [x - 1.35 - d * .15, x + 1.2 - d * .15, z - .74, z + .74], 1.42, [x - .95 - d * .2, x + .75 - d * .2, z - .6, z + .6], [.16, .19, .28]); part(m, 0); m.hexa(1.42, [x - .95 - d * .2, x + .75 - d * .2, z - .6, z + .6], 1.48, [x - .9 - d * .2, x + .7 - d * .2, z - .56, z + .56], c); for (const a of [-1.2, 1.2]) { part(m); m.limb([x + a, .32, z + .7], [x + a, .32, z + .86], .32, .32, [.08, .08, .1], 14); m.ball(x + a, .32, z + .86, .32, .32, .02, [.08, .08, .1], 14, 6); m.ball(x + a, .32, z + .885, .17, .17, .02, [.7, .72, .76], 10, 6); } }
function bare(m, x, z, h, seed, droop = 0) { const R = rng(seed); part(m); const grow = (p, d, l, r, n) => { const q = p.map((v, i) => v + d[i] * l); m.limb(p, q, r, r * .68, droop ? [.78, .76, .74] : [.4, .32, .3], 7); if (n) for (let i = 0; i < 3; i++) { const e = [d[0] + (R() - .5) * 1.5, d[1] + (R() - .3) * .5 - droop * (4 - n) * .3, d[2] + (R() - .5) * 1.1], k = Math.hypot(...e); grow(q, e.map(v => v / k), l * (.62 + R() * .2), r * .62, n - 1); } }; grow([x, 0, z], [0, 1, 0], h * .33, h * .022, 4); }
export function estate(m, { glow = null } = {}) {
  const x0 = -BLOCK.cols * COL / 2, [i, j] = BLOCK.home, hx = x0 + i * COL + 1.3, hy = 2.72 + j * FLOOR;
  box(m, -170, -.5, -150, 170, 0, 60, [.3, .36, .32]); box(m, -60, 0, 2.5, 60, .04, 15, [.27, .28, .33]); box(m, -60, 0, 21, 60, .05, 40, [.24, .25, .3]);
  block(m, x0, -4, { lit: [BLOCK.home], glow }); block(m, 34, -44, { floors: 12, cols: 10, seed: 5, shade: .8, stairs: [2, 7] }); block(m, -74, -40, { floors: 8, cols: 14, seed: 8, shade: .85, stairs: [3, 10] });
  [[-17, [.2, .3, .7]], [-12.2, [.7, .15, .2]], [-7.4, [.75, .8, .2]], [-1.6, [.3, .36, .45]], [4.2, [.8, .8, .82]], [13, [.2, .5, .5]], [18, [.55, .57, .62]]].forEach(([x, c], n) => car(m, x, 7.5 + (n % 2) * .3, c, n % 2 ? 1 : -1)); car(m, 5.5, 14.4, [.86, .86, .88], -1);
  bare(m, 11.5, 13, 13, 4); bare(m, -25, 8, 13, 9, 1); bare(m, 27, 4, 9, 14); for (const [x, s] of [[-13.5, 1], [-9.6, .85]]) { part(m); m.limb([x, 0, 0], [x, 1.2, 0], .12, .1, [.3, .23, .2]); loft(m, [[x, .8, 0, 1.4 * s, 1.4 * s], [x, 6.5 * s, 0, .04, .04]], [.2, .34, .26], 11); }
  part(m); m.limb([-5, 0, 4], [-5, 5.2, 4], .08, .06, [.3, .3, .34]); m.limb([-5, 5.2, 4], [-3.9, 5.4, 4], .06, .05, [.3, .3, .34]); part(m); m.ball(-3.7, 5.32, 4, .3, .12, .16, [1, .9, .6], 9, 6, 1);
  return { home: [hx, hy, -4], sky: [[.05, .07, .2], [.2, .22, .42]], stars: true, moon: [.86, .87, .06], key: [-.4, .8, .8], keyC: [.42, .46, .58], amb: [.42, .43, .56], fog: .005, focus: [0, 10, 0], reach: 40, lights: [{ p: [-3.7, 4.9, 4.3], r: 10, c: [.5, .4, .2] }, ...(glow ? [{ p: [hx, hy, -1], r: 8, c: [.1, .7, .2] }] : [])] };
}

// ---------- the living room ----------
export function livingRoom(m, { spell = 0, letter = false, mug = false, dim = false } = {}) {
  box(m, -4, -.1, -1.75, 4, 0, 5, HOME.floor); for (let i = -8; i < 9; i++) box(m, i * .5 - .008, 0, -1.7, i * .5 + .008, .004, 5, mul(HOME.floor, .75)); box(m, -4, 0, -1.9, 4, 2.7, -1.7, HOME.wall); box(m, -4.1, 0, -1.8, -4, 2.7, 5, mul(HOME.wall, .92)); box(m, 4, 0, -1.8, 4.1, 2.7, 5, mul(HOME.wall, .92)); box(m, -4, 0, -1.7, 4, .1, -1.67, mul(HOME.wood, 1.1));
  part(m, 0); m.box(-1.6, 0, -.6, 1.6, .02, 1.5, HOME.rug); box(m, -1.5, .02, -.5, 1.5, .024, 1.4, mul(HOME.rug, .85));
  const S = HOME.sofa, D = HOME.sofaDark; // the sofa
  box(m, -1.25, .08, -1.55, 1.25, .3, -.62, D); for (const s of [-1, 0]) { part(m, 0); m.hexa(.3, [s * 1.03 + .01, s * 1.03 + 1.02, -1.3, -.6], .46, [s * 1.03 + .04, s * 1.03 + .99, -1.3, -.63], S); part(m, 0); m.hexa(.46, [s * 1.03 + .02, s * 1.03 + 1.01, -1.42, -1.2], .95, [s * 1.03 + .06, s * 1.03 + .97, -1.5, -1.32], S); }
  box(m, -1.25, .3, -1.6, 1.25, .88, -1.42, D); for (const s of [-1, 1]) { part(m, 0); m.box(s * 1.17 - .13, .08, -1.6, s * 1.17 + .13, .6, -.6, S); part(m); m.limb([s * 1.17, .6, -1.6], [s * 1.17, .6, -.6], .14, .14, S, 14); part(m); m.ball(s * 1.17, .6, -.595, .15, .15, .02, D, 20, 8); }
  for (const x of [-1.15, 1.15]) for (const z of [-1.5, -.7]) box(m, x - .04, 0, z - .04, x + .04, .08, z + .04, [.2, .15, .13]);
  box(m, -.55, 1.45, -1.7, .35, 2.15, -1.66, HOME.wood); picture(m, 'photo', -.1, 1.8, -1.65, .8, .6);
  part(m); m.limb([-1.75, 0, -1.3], [-1.75, 1.5, -1.3], .02, .02, [.25, .22, .25]); m.ball(-1.75, .015, -1.3, .16, .02, .16, [.25, .22, .25]); part(m); loft(m, [[-1.75, 1.42, -1.3, .24, .24], [-1.75, 1.78, -1.3, .13, .13]], spell ? [.7, .65, .5] : [1, .9, .62], 16);
  // window with the neighbours behind it
  box(m, -3.5, .95, -1.7, -2.2, 2.25, -1.66, [.92, .92, .92]); box(m, -3.42, 1.03, -1.68, -2.88, 2.17, -1.64, [.1, .13, .28], .8); box(m, -2.82, 1.03, -1.68, -2.28, 2.17, -1.64, [.1, .13, .28], .8); for (let i = 0; i < 9; i++) { const x = -3.33 + (i % 3) * .15 + (i % 2) * .6, y = 1.2 + (i / 3 | 0) * .25; box(m, x, y, -1.64, x + .07, y + .1, -1.635, i === 4 ? [1, .85, .4] : [.24, .28, .45], 1); }
  // door to the hall
  box(m, 1.95, 0, -1.7, 3.05, 2.2, -1.66, [.85, .83, .8]); box(m, 2.03, .05, -1.68, 2.97, 2.12, -1.63, [.68, .52, .4]); box(m, 2.15, 1.15, -1.63, 2.85, 1.98, -1.62, [.6, .45, .35]); box(m, 2.15, .2, -1.63, 2.85, 1, -1.62, [.6, .45, .35]); part(m); m.ball(2.13, 1.06, -1.58, .035, .035, .035, [.9, .78, .4]);
  if (spell) { box(m, 2.03, .004, -1.66, 2.97, .06, -1.6, [.5, 1, .5], 1); part(m); m.quad([1.7, .008, -.2], [3.3, .008, -.2], [2.97, .008, -1.6], [2.03, .008, -1.6], 0, [.45, 1, .45], undefined, .7); }
  if (mug) { box(m, .5, .42, .3, 1.7, .47, .9, HOME.wood); for (const x of [.56, 1.64]) for (const z of [.36, .84]) box(m, x - .03, 0, z - .03, x + .03, .42, z + .03, HOME.wood); }
  if (letter) { picture(m, 'letter', -.2, .60, -1.02, .42, .37, { tilt: .75 }); part(m); m.ball(.3, .475, -.8, .12, .01, .045, [.93, .93, .97], 12, 6); m.limb([.18, .475, -.8], [.42, .48, -.79], .004, .003, [.5, .5, .55], 5); }
  return { key: [-.45, .9, .75], keyC: dim || spell ? [.2, .2, .32] : [.42, .37, .28], amb: dim || spell ? [.34, .36, .5] : [.6, .56, .56], focus: [0, .5, -.5], reach: 4.5, sky: [[.1, .1, .2], [.1, .1, .2]], lights: [{ p: [-1.75, 1.5, -1.0], r: 3.6, c: dim || spell ? [.2, .16, .08] : [.36, .28, .12] }, ...(spell ? [{ p: [2.5, .15, -1.2], r: 3.4, c: [.12, .75, .2], flicker: 1 }] : [])] };
}

// ---------- the forest at midnight ----------
function tree(m, x, z, s, k) { part(m); m.limb([x, -.1, z], [x + Math.sin(k) * .15, 7 * s, z], .17 * s, .06 * s, [.3, .23, .24]); part(m); for (let i = 0; i < 5; i++) { const y = (2.3 + i * 1.05) * s, r = (1.55 - i * .27) * s; loft(m, [[x, y - .25 * s, z, r, r], [x, y + 1.25 * s, z, .05, .05]], mul([.16, .3, .27], .9 + (k * 7 % 1) * .3), 11); } }
export function forest(m, { pot = true, sign = false, poster = true, smoke = 7, seed = 3 } = {}) {
  const R = rng(seed); box(m, -60, -.3, -60, 60, 0, 30, [.27, .3, .27]);
  for (let i = 0; i < 80; i++) { const a = R() * Math.PI * 2, r = 4.2 + R() * 24, x = Math.cos(a) * r, z = Math.sin(a) * r - 2; if (z > 1.5 && Math.abs(x) < 6 + z * .5) continue; tree(m, x, z, .8 + R() * .7, R() * 9); }
  for (let i = 0; i < 40; i++) { const x = (R() - .5) * 11, z = (R() - .6) * 7; if (Math.hypot(x, z) < 1.2) continue; part(m); if (i % 3) for (const t of [-1, 0, 1]) m.limb([x, 0, z], [x + t * .07, .14 + R() * .1, z], .014, .002, [.22, .4, .26], 5); else m.ball(x, .02, z, .08 + R() * .12, .06 + R() * .06, .09, [.45, .45, .5], 8, 6); }
  const lights = [], moving = [];
  if (sign) { part(m); m.limb([0, 0, -.12], [0, 3.6, -.12], .24, .2, [.33, .25, .25], 14); part(m, 0); m.box(-.78, 1.25, .1, .78, 1.95, .15, [.6, .43, .28]); picture(m, 'sign', 0, 1.6, .155, 1.5, .67); part(m); for (const x of [-.7, .7]) m.ball(x, 1.88, .16, .018, .018, .015, [.2, .2, .22]); lights.push({ p: [.5, 1.5, 2.2], r: 4, c: [.8, .7, .42] }); }
  if (pot) {
    const M = [.2, .2, .26]; part(m); loft(m, [[0, .2, 0, .15, .15], [0, .22, 0, .34, .34], [0, .36, 0, .52, .52], [0, .56, 0, .57, .57], [0, .74, 0, .5, .5], [0, .8, 0, .47, .47]], M, 26); part(m); for (let i = 0; i < 26; i++) { const P = k => [Math.cos(k / 26 * 6.2832) * .51, .81, Math.sin(k / 26 * 6.2832) * .51]; m.limb(P(i), P(i + 1), .035, .035, mul(M, 1.3), 7); } part(m); loft(m, [[0, .775, 0, .47, .47], [0, .776, 0, .001, .001]], [.4, 1, .42], 24); { const b = newMesh(); part(b); loft(b, [[0, 0, 0, .475, .475], [0, .001, 0, .001, .001]], [.45, 1, .45], 24); part(b); for (const [x, z, r] of [[.15, .1, .09], [-.2, -.05, .07], [-.02, -.22, .06], [-.1, .24, .08], [.28, -.14, .05]]) b.ball(x, 0, z, r, r * .7, r, [.7, 1, .6], 10, 6, 1); b.f.forEach((_, i) => { if (i % 16 === 12) b.f[i] = 1; }); moving.push({ mesh: b, at: t => modelMat(0, .782 + Math.sin(t * 3) * .006, 0, t * .25) }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; part(m); m.limb([Math.cos(a) * .62, .05, Math.sin(a) * .62], [Math.cos(a) * .1, .16, Math.sin(a) * .1], .06, .05, [.36, .25, .2]); } part(m); for (let i = 0; i < 9; i++) { const a = i * .7; m.limb([Math.cos(a) * .36, .05, Math.sin(a) * .36], [Math.cos(a) * .4, .24 + (i % 3) * .06, Math.sin(a) * .4], .06, .004, i % 2 ? [1, .55, .15] : [1, .8, .25], 7); }
    if (smoke) moving.push(...puffs(smoke, [0, .85, 0], { r: .085, high: 1.7 })); lights.push({ p: [0, 1.25, .1], r: 3.5, c: [.1, .36, .15], flicker: 1 }, { p: [0, .25, .75], r: 1.7, c: [.6, .3, .08], flicker: 1 });
    // his field kitchen
    box(m, -3.1, .72, -1.3, -1.9, .78, -.75, [.45, .33, .28]); for (const x of [-3.02, -1.98]) for (const z of [-1.23, -.82]) box(m, x - .03, 0, z - .03, x + .03, .72, z + .03, [.4, .3, .25]); for (const [x, c, h] of [[-2.9, [.85, .3, .5], .2], [-2.65, [.3, .7, .9], .28], [-2.38, [.95, .8, .3], .17], [-2.1, [.6, .4, .9], .24]]) { part(m); m.limb([x, .78, -1], [x, .78 + h, -1], .07, .06, c, 12); m.ball(x, .8 + h, -1, .045, .03, .045, [.6, .45, .3]); }
  }
  if (poster) { part(m); m.limb([1.55, 0, -2.1], [1.55, 7, -2.1], .36, .25, [.34, .26, .26], 16); picture(m, 'poster', 1.55, 1.62, -1.72, .64, .9); }
  return { sky: [[.03, .06, .16], [.13, .22, .33]], stars: true, key: [-.3, .75, .9], keyC: [.46, .43, .42], amb: [.36, .38, .48], fog: .035, fogC: [.13, .22, .33], focus: [0, .8, 0], reach: 5, lights, moving };
}

// ---------- Kazimir, five years ago ----------
export function village(m) {
  box(m, -60, -.3, -60, 60, 0, 30, [.55, .72, .4]); part(m); m.ball(-14, -3, -40, 26, 9, 12, [.45, .62, .36], 20, 12); m.ball(20, -4, -46, 30, 13, 12, [.5, .66, .4], 20, 12);
  box(m, 1.8, 0, -7.5, 6.2, 2.3, -4.5, [.95, .9, .78]); part(m, 0); m.hexa(2.3, [1.5, 6.5, -7.8, -4.2], 3.9, [1.6, 6.4, -6.1, -5.9], [.72, .32, .24]); box(m, 2.5, .9, -4.5, 3.4, 1.7, -4.44, [.35, .4, .5]); box(m, 4.4, 0, -4.5, 5.2, 1.9, -4.44, [.5, .33, .25]);
  for (let i = -14; i < 15; i++) { part(m, 0); m.hexa(0, [i * .42 - .07, i * .42 + .07, -3.02, -2.98], .95, [i * .42 - .05, i * .42 + .05, -3.02, -2.98], [.8, .66, .48]); } box(m, -6, .3, -3.06, 6, .38, -3.02, [.7, .56, .4]); box(m, -6, .7, -3.06, 6, .78, -3.02, [.7, .56, .4]);
  part(m); m.limb([-3.4, 0, -4.6], [-3.4, 2, -4.6], .2, .14, [.45, .33, .25]); part(m); for (const [a, b, r] of [[0, 2.9, 1.2], [.8, 2.3, .8], [-.8, 2.4, .85]]) m.ball(-3.4 + a, b, -4.6, r, r, r, [.42, .62, .34], 14, 10);
  return { sky: [[.55, .78, .95], [.95, .95, .85]], key: [.5, .9, .6], keyC: [.5, .46, .36], amb: [.62, .6, .6], sepia: .85, focus: [0, .6, 0], reach: 7 };
}

// ---------- Hong Kong ----------
export function neonStreet(m) {
  box(m, -4.2, -.2, -80, 4.2, 0, 8, [.24, .22, .34]); for (const s of [-1, 1]) box(m, s > 0 ? 2.6 : -8, 0, -80, s > 0 ? 8 : -2.6, .14, 8, [.36, .33, .44]); const R = rng(12), lights = [];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const z = 1 - i * 6.2, h = 13 + R() * 16, x0 = s * 4.2, x1 = s * 12, w = [[.45, .4, .5], [.5, .42, .42], [.38, .42, .52]][i % 3]; box(m, Math.min(x0, x1), 0, z - 6, Math.max(x0, x1), h, z, w);
    for (let f = 0; f < h / 3 - 1; f++) for (const q of [1.1, 3.4]) { const on = R() < .45, y = 4 + f * 3, X = x0 - s * .05; box(m, Math.min(x0, X), y, z - q - 1.4, Math.max(x0, X), y + 1.5, z - q, on ? [1, .8, .45] : [.16, .16, .26], on ? .9 : .1); if (R() < .35) box(m, Math.min(x0, x0 - s * .5), y - .5, z - q - 1.1, Math.max(x0, x0 - s * .5), y - .05, z - q - .3, [.55, .56, .6]); }
    box(m, Math.min(x0, x0 - s * .06), .3, z - 5.2, Math.max(x0, x0 - s * .06), 2.6, z - .8, [1, .72, .4], .75); box(m, Math.min(x0, x0 - s * 1.3), 2.75, z - 5.5, Math.max(x0, x0 - s * 1.3), 2.95, z - .5, [[.8, .25, .3], [.25, .55, .55], [.85, .6, .2]][(i + (s > 0 ? 1 : 0)) % 3]);
    const k = (i * 2 + (s > 0 ? 1 : 0)) % NEON.length, H = 3.4, W = .88; box(m, s * 2.75 - W / 2 - .05, 4 + (i % 2) * 1.6, z - 3.12, s * 2.75 + W / 2 + .05, 4 + (i % 2) * 1.6 + H, z - 2.95, [.12, .08, .16]); picture(m, 'neon' + k, s * 2.75, 4 + (i % 2) * 1.6 + H / 2, z - 2.94, W, H, { em: 1 }); box(m, Math.min(s * 3.1, x0), 4.6 + (i % 2) * 1.6, z - 3.08, Math.max(s * 3.1, x0), 4.7 + (i % 2) * 1.6, z - 3, [.2, .18, .24]);
  }
  lights.push({ p: [-2.4, 2.4, .8], r: 5.5, c: [.6, .16, .4] }, { p: [2.4, 2.4, .6], r: 5.5, c: [.14, .4, .6] }, { p: [0, 3, -8], r: 9, c: [.5, .3, .1] });
  return { sky: [[.1, .05, .22], [.42, .18, .42]], key: [.2, .9, .7], keyC: [.34, .3, .4], amb: [.4, .34, .52], fog: .016, fogC: [.42, .18, .42], focus: [0, .5, 0], reach: 5, lights };
}
