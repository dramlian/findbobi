// The kitchen: the brown table with the tulips, the wooden chair, the cream cabinets, and what is left of the coffee cup from Malaysia.
import { part, chain, loft, mul, sweep } from './figures.js';
import { leaf, pot } from './nook.js';
import { KITCHEN as K } from './looks.js';
const box = (m, x0, y0, z0, x1, y1, z1, c, em = 0) => { part(m, 0); m.box(x0, y0, z0, x1, y1, z1, c, 0, em); };
export const TABLE = .76;

function tulips(m, x, y, z) {
  part(m); loft(m, [[x, y, z, .055, .055], [x, y + .13, z, .06, .06], [x, y + .17, z, .05, .05], [x, y + .2, z, .053, .053]], [.72, .84, .84], 18); part(m); loft(m, [[x, y + .01, z, .057, .057], [x, y + .07, z, .062, .062]], [.55, .74, .78], 18);
  for (const [dx, dy, dz, l] of [[-.3, .5, .3, .3], [-.12, .8, .35, .32], [.1, .8, .3, .34], [.25, .55, .25, .27], [-.02, .9, .15, .36], [.3, .8, .0, .3]]) leaf(m, 'leaf', [x + dx * .08, y + .17, z + .03], [dx, dy, dz], .075, l, [0, .2, 1], [.95, 1.05, .8]);
  for (const [dx, dy, dz] of [[-.4, .24, .1], [-.21, .42, .06], [-.07, .37, -.05], [.03, .52, .02], [.17, .44, .03], [.25, .33, .08]]) {
    const p = [x + dx, y + .14 + dy, z + dz]; part(m); sweep(m, [[x, y + .16, z], [x + dx * .35, y + .14 + dy * .6, z + dz * .5], p], .0065, [.55, .72, .3], { sides: 6, per: 5 });
    part(m); m.ball(p[0], p[1] + .02, p[2], .034, .04, .034, K.tulip, 12, 9); for (let i = 0; i < 5; i++) { const a = i * 1.257 + dx * 9; m.limb([p[0] + Math.cos(a) * .02, p[1] + .025, p[2] + Math.sin(a) * .02], [p[0] + Math.cos(a) * .034, p[1] + .078, p[2] + Math.sin(a) * .034], .021, .003, mul(K.tulip, i % 2 ? 1.12 : .86), 7); }
  }
}
function chair(m, x, z) { // the back is on the left, the seat goes under the table
  const C = K.chair; for (const d of [0, .4]) { box(m, x, 0, z + d, x + .045, .92, z + d + .045, C); box(m, x + .4, 0, z + d, x + .445, .44, z + d + .045, C); box(m, x + .045, .2, z + d + .01, x + .4, .23, z + d + .035, C); }
  box(m, x + .006, .4, z + .006, x + .439, .452, z + .439, C); box(m, x + .05, .45, z + .012, x + .46, .48, z + .435, [.5, .52, .56]); for (const [y, h] of [[.58, .05], [.7, .05], [.83, .1]]) box(m, x + .008, y, z + .03, x + .036, y + h, z + .42, C);
}
function cup(m, x, z, s) { // a tiny plain cup with a piece broken out of its rim
  const N = 28, H = .15 * s, R = .085 * s, tilt = -.1, top = i => H * [1, 1, 1, 1, 1, 1, 1, 1, 1, .84, .72, .76, .55, .62, .5, .7, .66, .86, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1][i];
  const P = (i, y, k = 1) => { const a = i / N * Math.PI * 2 - Math.PI * .5 - .32, q = R * k * (.84 + .16 * Math.min(1, y / H * 2.5)), px = Math.sin(a) * q, pz = Math.cos(a) * q; return [x + px * Math.cos(tilt) - y * Math.sin(tilt), .01 + y * Math.cos(tilt) + px * Math.sin(tilt) + R * .15, z + pz]; };
  part(m); for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) m.quad(P(i, top(i) * j / 5), P(i + 1, top(i + 1) * j / 5), P(i + 1, top(i + 1) * (j + 1) / 5), P(i, top(i) * (j + 1) / 5), 0, K.cup);
  part(m); for (let i = 0; i < N; i++) m.quad(P(i, 0, .92), P(i + 1, 0, .92), P(i + 1, top(i + 1) * .985, .92), P(i, top(i) * .985, .92), 0, mul(K.cup, 1.5)); // inside
}
export function kitchen(m) {
  const C = K.cabinet, B = K.tiles, L = [.2, .19, .2], M = K.metal;
  box(m, -4, -.1, -5, 1.3, 0, 4, K.floor); for (let i = 0; i < 15; i++) box(m, -3 + i * .3, 0, -5, -2.994 + i * .3, .003, 4, mul(K.floor, .82));
  box(m, 1.3, 0, -5, 1.4, 2.9, 4, K.wall); box(m, -4, 0, -2.5, -.32, 2.9, -2.4, K.wall); box(m, -.42, 0, -4.5, 1.3, 2.9, -4.4, mul(K.wall, .8)); box(m, -.42, 0, -4.4, -.325, 2.9, -2.5, mul(K.wall, .86)); box(m, 1.27, 0, -4.4, 1.3, .07, 4, [.6, .4, .28]); // walls and the hall behind
  // cabinets: below, the dark tiles, above
  box(m, -3, .08, -2.4, -.35, .86, -1.82, C); box(m, -3, .86, -2.4, -.32, .9, -1.78, mul(B, 1.15)); box(m, -3, .9, -2.4, -.35, 1.45, -2.38, B); for (const x of [-2.1, -1.5, -.9]) box(m, x, .9, -2.38, x + .008, 1.45, -2.376, mul(B, .6)); box(m, -3, 1.17, -2.38, -.35, 1.178, -2.375, mul(B, .6));
  box(m, -3, 1.45, -2.4, -.35, 2.25, -2.06, C); for (const [a, b] of [[-2.2, -1.42], [-1.4, -.89], [-.87, -.37]]) { box(m, a, 1.47, -2.06, b, 2.23, -2.04, C); box(m, a + .08, 1.56, -2.04, b - .08, 2.14, -2.03, mul(C, 1.05)); box(m, (a + b) / 2 - .11, 1.5, -2.04, (a + b) / 2 + .11, 1.515, -2.015, L); box(m, a, .12, -1.82, b, .82, -1.8, C); box(m, (a + b) / 2 - .11, .76, -1.8, (a + b) / 2 + .11, .775, -1.775, L); }
  box(m, -.98, 1.23, -2.38, -.48, 1.29, -2.35, [.36, .22, .16]); for (const [i, h] of [[0, .15], [1, .14], [2, .24], [3, .22], [4, .2]]) { const x = -.94 + i * .1; part(m); m.limb([x, 1.33, -2.34], [x, 1.33 - h * .6, -2.34], .008, .02, [.85, .87, .9], 6, .4); part(m); m.limb([x, 1.33 - h * .6, -2.34], [x, 1.33 - h, -2.34], .012, .012, L, 6); }
  part(m); loft(m, [[-1.75, .9, -2.12, .1, .1], [-1.75, 1.12, -2.12, .075, .075]], [.62, .62, .6], 16); part(m); chain(m, [[-1.67, 1.1, -2.1], [-1.6, 1.08, -2.08], [-1.61, .96, -2.08]], .013, [.8, .58, .34]); // kettle
  part(m); loft(m, [[-1.42, .9, -2.12, .055, .055], [-1.42, 1.04, -2.12, .055, .055]], [.7, .74, .76], 14); for (const [d, c] of [[-.07, K.tulip], [-.02, [.6, .45, .3]], [.04, K.tulip], [.08, L]]) { part(m); m.limb([-1.42 + d * .4, 1.02, -2.12], [-1.42 + d, 1.17, -2.1], .008, .008, c, 6); m.ball(-1.42 + d, 1.19, -2.1, .025, .035, .01, c, 8, 6); }
  pot(m, -.5, 2.25, -2.2, .09, .13, [.93, .93, .92]); for (let i = 0; i < 8; i++) { const a = i * .9 - 3.1; leaf(m, 'leaf', [-.5 + Math.sin(a) * .06, 2.34 - (i % 3) * .1, -2.08], [Math.sin(a), .5 - (i % 3) * .6, .4], .1, .19, [0, .3, 1], [.6, .75, .6]); }
  // the table by the wall, with its metal legs and lattice
  const x0 = .02, x1 = 1.24, z0 = -1.35, z1 = .22, T = TABLE; box(m, x0, T - .04, z0, x1, T, z1, K.table); for (const z of [-1.1, -.75, -.4, -.05]) { part(m, 0); m.box(x0 + .02, T, z, x1 - .02, T + .004, z + .012, mul(K.table, .86)); }
  for (const x of [x0 + .1, x1 - .08]) for (const z of [z0 + .1, z1 - .07]) { part(m); m.limb([x, 0, z], [x, T - .04, z], .03, .03, M, 14); } const zf = z1 - .07; part(m); m.limb([x0 + .1, .53, zf], [x1 - .08, .53, zf], .013, .013, M, 8);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const c = .39 + i * .24; part(m); m.limb([c - s * .1, .53, zf], [c + s * .1, T - .04, zf], .005, .005, mul(M, 1.35), 6); }
  box(m, .72, T, -.95, 1.22, T + .005, .16, [.94, .92, .86]); tulips(m, .93, T + .005, -.3); chair(m, -.36, -.62);
  // napkins, the french press and the terracotta cup
  box(m, 1.02, T + .005, -.02, 1.2, T + .13, 0, [.1, .32, .2]); for (let i = 0; i < 4; i++) box(m, 1.03, T + .006, .012 + i * .02, 1.18, T + .115, .024 + i * .02, i % 2 ? [.95, .92, .86] : [.8, .2, .2]);
  part(m); loft(m, [[.8, T + .006, -.78, .05, .05], [.8, T + .2, -.78, .05, .05]], [.45, .48, .52], 16); part(m); m.ball(.8, T + .21, -.78, .055, .018, .055, L, 12, 7); m.limb([.8, T + .2, -.78], [.8, T + .27, -.78], .005, .005, L, 6); m.ball(.8, T + .28, -.78, .014, .014, .014, L, 8, 6);
  // the crime scene
  const cx = .62, cz = .7; part(m); for (const [dx, dz, rx, rz] of [[.07, 0, .14, .065], [.17, .035, .075, .04]]) m.ball(cx + dx, .004, cz + dz, rx, .003, rz, [.33, .19, .11], 22, 5); cup(m, cx, cz, .8);
  for (const [dx, dz, a, s] of [[.17, .07, .4, .6], [.2, -.07, 2, .5], [.08, .13, 4, .45], [-.12, .1, 1.2, .4]]) { part(m, 0); const x = cx + dx, z = cz + dz, c = Math.cos(a) * .05 * s, d = Math.sin(a) * .05 * s; m.quad([x + c, .008, z + d], [x - d, .008, z + c], [x - c * .9, .05 * s, z - d * .6], [x + d * .5, .035 * s, z - c], 0, K.cup, undefined, .2); }
  part(m); sweep(m, [[.29, .012, -.03], [.325, .013, -.045], [.35, .013, -.02], [.33, .012, .015], [.3, .012, .02]].map(([a, b, c]) => [cx + a, b, cz + c]), .008, K.cup, { sides: 8, per: 5 }); // its handle
  return { key: [-.45, .9, .8], keyC: [.42, .37, .28], amb: [.6, .56, .55], focus: [.4, .6, 0], reach: 2.8, sky: [[.1, .1, .2], [.1, .1, .2]], lights: [{ p: [-.4, 2.2, .6], r: 3.4, c: [.26, .21, .1] }], cup: [cx, .2, cz] };
}
