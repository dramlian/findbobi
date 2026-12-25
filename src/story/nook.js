// Bobi's corner: his blanket on a board over the record player, by the window to the balcony, with the gnome and the plants.
import { part, chain, loft, mul } from './figures.js';
import { uv } from './pictures.js';
import { NOOK as N } from './looks.js';
const box = (m, x0, y0, z0, x1, y1, z1, c, em = 0) => { part(m, 0); m.box(x0, y0, z0, x1, y1, z1, c, 0, em); };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const SPOT = 1.125; // height of the blanket Bobi lies on
// a painted leaf growing from p along d, its face turned to n
export function leaf(m, k, p, d, w, l, n = [0, .35, 1], tint = [1, 1, 1]) { d = norm(d); const s = norm(cross(d, n)), P = (u, v) => p.map((q, i) => q + s[i] * u * w + d[i] * v * l); part(m, 1, 1); m.quad(P(-.5, 0), P(.5, 0), P(.5, 1), P(-.5, 1), 0, tint, uv(k)); }
export const pot = (m, x, y, z, r, h, c, saucer) => { part(m); loft(m, [[x, y, z, r * .72, r * .72], [x, y + h * .8, z, r * .95, r * .95], [x, y + h * .81, z, r * 1.06, r * 1.06], [x, y + h, z, r * 1.06, r * 1.06], [x, y + h, z, r * .9, r * .9], [x, y + h * .9, z, .001, .001, [.25, .17, .13]]], c, 16); if (saucer) { part(m); loft(m, [[x, y, z, r, r], [x, y + .015, z, r * 1.25, r * 1.25]], saucer, 16); } };

// a soft ribbed blanket, folded flat: half sizes w, d and height h
function plush(m, x, y, z, w, d, h, col) {
  part(m); const A = 44, B = 56, b = m.n, H = (u, v) => { const e = Math.max(Math.abs(u), Math.abs(v)); return y + h * Math.sqrt(Math.max(0, 1 - e ** 10)) + .007 * Math.sin(v * 25) * (1 - e ** 8) + .004 * Math.sin(u * 5 + v * 3); };
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const u = i / A * 2 - 1, v = j / B * 2 - 1, q = .02, n = norm([-(H(u + q, v) - H(u - q, v)) / (2 * q * w), 1, -(H(u, v + q) - H(u, v - q)) / (2 * q * d)]), k = .93 + .1 * Math.sin(v * 25); m.vert([x + u * w + .012 * Math.sin(v * 9), H(u, v), z + v * d + .008 * Math.sin(u * 7)], ...n, 0, 0, 0, mul(col, k), 0); }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const e = b + i * (B + 1) + j, f = e + B + 1; m.ix.push(e, e + 1, f + 1, e, f + 1, f); }
}
function gnome(m, x, y, z, s = 1) {
  const at = (a, b, c) => [x + a * s, y + b * s, z + c * s], R = N.gnomeRed, G = [.6, .6, .63], W = [.93, .92, .9];
  for (const d of [-1, 1]) { part(m); m.ball(...at(d * .065, .025, .07), .045 * s, .03 * s, .06 * s, R, 10, 7); part(m); chain(m, [at(d * .1, .17, .02), at(d * .175, .1, .05)], [.032 * s, .028 * s], G); part(m); m.ball(...at(d * .185, .085, .055), .034 * s, .028 * s, .034 * s, R, 10, 7); m.ball(...at(d * .197, .058, .058), .026 * s, .026 * s, .026 * s, G, 8, 6); }
  part(m); m.ball(...at(0, .12, 0), .125 * s, .125 * s, .11 * s, G, 14, 10); part(m); m.ball(...at(0, .155, .065), .105 * s, .09 * s, .06 * s, W, 14, 9); for (const [a, b] of [[-.07, .06], [-.035, .03], [0, .012], [.035, .03], [.07, .06]]) m.limb(at(a, .13, .085), at(a * 1.15, b, .1), .032 * s, .004 * s, W, 7);
  part(m); m.limb(at(0, .2, .0), at(0, .235, .0), .128 * s, .13 * s, mul(R, .85), 18); chain(m, [at(0, .235, 0), at(-.012, .38, -.005), at(-.03, .52, -.01), at(-.03, .64, -.01), at(-.015, .72, -.005)], [.122 * s, .088 * s, .056 * s, .033 * s, .024 * s], R); part(m); m.ball(...at(0, .205, .13), .028 * s, .026 * s, .026 * s, [.96, .74, .62], 10, 7);
}
function monstera(m, x, y, z) {
  pot(m, x, y, z, .17, .27, [.36, .37, .4], [.45, .46, .5]); part(m); chain(m, [[x, y + .24, z], [x - .03, y + .55, z - .03], [x - .07, y + .85, z - .05]], .035, [.6, .43, .28]);
  for (const [px, py, pz, dx, dy, dz, w, l] of [[-.02, .9, .06, -.25, .55, .3, .5, .52], [.12, .72, .14, .35, .12, .35, .5, .52], [-.2, .62, .12, -.6, -.2, .3, .44, .46], [.3, .98, .0, .75, -.05, .2, .42, .44], [-.06, .36, .24, -.25, -.65, .35, .4, .42], [.14, 1.12, -.02, .4, .75, .1, .36, .38]]) { part(m); m.limb([x - .02, y + .42, z], [x + px, y + py, z + pz], .012, .008, [.25, .46, .22], 6); leaf(m, 'monstera', [x + px, y + py, z + pz], [dx, dy, dz], w, l); }
}
export function nook(m, { spell = 0, dim = false, letter = false } = {}) {
  const T = .75, WZ = -.62, W = N.wall, white = [.93, .93, .92], dark = dim || spell;
  box(m, -4, 0, WZ - .1, 4, 1.2, WZ, W); box(m, -4, 1.2, WZ - .1, -1.0, 3.4, WZ, W); box(m, 1.45, 1.2, WZ - .1, 4, 3.4, WZ, W); box(m, -1.0, 2.75, WZ - .1, 1.45, 3.4, WZ, W);
  // window, sill, and the netted balcony behind it
  box(m, -1.1, 1.17, WZ - .02, 1.55, 1.21, -.4, white); for (const [a, b] of [[-1.0, -.93], [.2, .28], [1.38, 1.45]]) box(m, a, 1.21, WZ - .08, b, 2.75, WZ + .02, white); box(m, -.94, 1.205, WZ - .07, 1.39, 1.28, WZ + .008, white); box(m, -.94, 2.68, WZ - .07, 1.39, 2.755, WZ + .008, white);
  const sky = spell ? [.42, 1, .5] : [.13, .17, .36]; part(m, 0); m.quad([-6, -1, -3], [6, -1, -3], [6, 5, -3], [-6, 5, -3], 0, sky, undefined, 1);
  if (!spell) for (let i = 0; i < 14; i++) box(m, -2.6 + i * .41, 1.75 + (i * 7 % 5) * .22, -2.99, -2.47 + i * .41, 1.87 + (i * 7 % 5) * .22, -2.98, i % 4 === 1 ? [1, .85, .45] : [.22, .27, .48], 1);
  box(m, -3, .3, -1.75, 3, 1.62, -1.7, spell ? [.3, .7, .35] : [.42, .44, .4], .35); box(m, -3, 1.62, -1.78, 3, 1.68, -1.66, [.75, .76, .76]); part(m); for (let i = 0; i < 15; i++) m.limb([-2 + i * .29, 1.68, -1.7], [-2 + i * .29, 3.2, -1.7], .004, .004, [.08, .1, .1], 4); for (let i = 1; i < 6; i++) m.limb([-2, 1.68 + i * .29, -1.7], [2, 1.68 + i * .29, -1.7], .004, .004, [.08, .1, .1], 4);
  part(m); m.limb([.62, .4, -1.3], [.62, 2.9, -1.3], .055, .055, [.85, .75, .58], 12); box(m, .42, 1.18, -1.5, .9, 1.52, -1.1, [.88, .82, .7]); part(m); m.ball(.66, 1.3, -1.09, .1, .11, .012, [.3, .24, .2], 14, 8); // cat tree
  // chest of drawers, red runner, radiator
  box(m, -1.5, 0, -.55, 1.5, T, .5, white); for (const y of [.02, .27, .52]) for (const x of [-1.49, .01]) box(m, x, y, .5, x + 1.48, y + .22, .52, mul(white, .97)); box(m, -.62, T, -.3, 1.5, T + .006, .46, N.runner); box(m, .75, .8, -.6, 1.7, 1.08, -.5, white); for (let i = 0; i < 9; i++) box(m, .8 + i * .1, .82, -.5, .84 + i * .1, 1.06, -.485, mul(white, .9));
  // record player and speakers under Bobi's board
  const B = [.14, .14, .17]; for (const s of [-1, 1]) box(m, s * .55 - .07, T, -.35, s * .55 + .07, 1.0, .12, B); part(m); m.ball(-.55, .88, .125, .045, .045, .01, [.3, .3, .34], 12, 6); box(m, -.42, T + .02, -.3, .4, T + .1, .18, B); box(m, -.4, T + .1, -.28, .38, T + .16, .16, [.24, .25, .3]); part(m); m.ball(-.36, T + .06, .183, .008, .008, .006, [1, .2, .15], 6, 5, 1);
  box(m, -.72, 1.0, -.38, .72, 1.03, .26, N.board);
  plush(m, -.01, 1.03, -.06, .53, .29, .055, mul(N.blanket, .9)); plush(m, -.02, 1.072, -.065, .54, .3, SPOT - 1.066, N.blanket);
  // white pillows
  for (const [x, y, w] of [[1.12, T + .01, .36], [1.16, T + .11, .33]]) { part(m); m.ball(x, y + .055, .08, w, .062, .3, [.95, .94, .9], 18, 10); for (let i = -3; i < 4; i++) { const k = Math.sqrt(1 - (i * .08 / .32) ** 2); chain(m, [-.8, -.4, 0, .4, .8].map(t => [x + t * w * k, y + .055 + .06 * Math.sqrt(Math.max(0, 1 - (t * k) ** 2 - (i * .08 / .3) ** 2)), .08 + i * .08]), .009, [.99, .98, .95]); } }
  // the toy mouse
  { const x = -.76, z = .2, y = T; part(m); m.ball(x, y + .055, z, .035, .055, .03, N.gnomeRed, 10, 8); m.limb([x, y + .1, z], [x, y + .125, z], .032, .028, [.95, .92, .9], 10); part(m); m.ball(x, y + .155, z, .03, .032, .034, [.9, .88, .86], 10, 8); for (const s of [-1, 1]) m.ball(x + s * .028, y + .188, z - .005, .02, .022, .008, [.9, .7, .7], 8, 6); }
  gnome(m, .66, T, .38, .92); monstera(m, -1.08, T, .02);
  // plants on the sill
  pot(m, .5, 1.21, -.48, .05, .1, [.8, .45, .5]); part(m); for (let i = 0; i < 6; i++) m.limb([.5, 1.3, -.48], [.5 + Math.cos(i * 1.05) * .06, 1.41, -.48 + Math.sin(i * 1.05) * .05], .012, .002, [.25, .45, .3], 5);
  pot(m, .76, 1.21, -.48, .065, .14, [.14, .15, .18]); for (const [a, b] of [[-.1, .2], [.02, .26], [.1, .19]]) { part(m); m.limb([.76, 1.34, -.48], [.76 + a, 1.34 + b, -.47], .005, .004, [.35, .6, .25], 5); part(m); m.ball(.76 + a, 1.35 + b, -.46, .04, .012, .035, [.38, .7, .3], 10, 6); }
  pot(m, 1.12, 1.21, -.48, .085, .15, N.terracotta, N.terracotta); for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.6, r = .12 + (i * 5 % 4) * .06; part(m); m.limb([1.12, 1.33, -.48], [1.12 + Math.sin(a) * r, 1.36 + Math.cos(a) * r * 1.2, -.46 + i % 3 * .03], .006, .004, [.3, .55, .25], 5); leaf(m, 'leaf', [1.12 + Math.sin(a) * r, 1.36 + Math.cos(a) * r * 1.2, -.46 + i % 3 * .03], [Math.sin(a * 1.15), Math.cos(a * 1.15) * .9, .15], .11, .27); }
  pot(m, -.52, 1.21, -.48, .055, .1, N.terracotta, N.terracotta);
  if (letter) { const P = (u, v) => [-.1 + u * .42, SPOT + .03 + v * .3, .02 - v * .19]; part(m, 0, 1); m.quad(P(-.5, 0), P(.5, 0), P(.5, 1), P(-.5, 1), 0, [1, 1, 1], uv('letter')); leaf(m, 'feather', [.2, SPOT + .02, .17], [.8, .35, .1], .08, .24); }
  return { key: [-.5, .8, .9], keyC: dark ? [.24, .24, .34] : [.42, .37, .28], amb: dark ? [.38, .4, .54] : [.6, .56, .55], focus: [0, 1.1, 0], reach: 2.6, sky: [[.1, .1, .2], [.1, .1, .2]], lights: [spell ? { p: [.1, 1.75, -.35], r: 1.9, c: [.14, .8, .24], flicker: 1 } : { p: [-1.6, 2.1, 1.0], r: 2.8, c: dark ? [.08, .07, .05] : [.3, .23, .1] }] };
}
