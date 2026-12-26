// Building blocks for figures, Bobi the cat and Gradsey the duck. Everything is built facing +z and then moved into place.
import { Mesh } from '../gl.js';
let next = 1; const INKC = [.05, .04, .08];
// start a new outlined part; smooth = no crease lines inside it
export const part = (m, smooth = 1, pic = 0) => { next = next % 250 + 1; m.ex = [next, pic, smooth]; return m; };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), len = v => Math.hypot(...v), norm = v => { const l = len(v) || 1; return v.map(x => x / l); };
export const mul = (c, k) => c.map(v => v * k);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// yaw turns towards +x, pitch nods forward, roll tilts to the side
export const place = (x, y, z, a = 0, p = 0, r = 0, s = 1) => { const [ca, sa, cp, sp, cr, sr] = [Math.cos(a), Math.sin(a), Math.cos(p), Math.sin(p), Math.cos(r), Math.sin(r)]; const turn = ([X, Y, Z]) => { [X, Y] = [X * cr - Y * sr, X * sr + Y * cr];[Y, Z] = [Y * cp - Z * sp, Y * sp + Z * cp]; return [X * ca + Z * sa, Y, Z * ca - X * sa]; }; return { turn, pt: v => add([x, y, z], turn(v), s) }; };
export function move(m, from, T) { const f = m.f; for (let i = from; i < m.n; i++) { const o = i * 16, p = T.pt([f[o], f[o + 1], f[o + 2]]), n = T.turn([f[o + 3], f[o + 4], f[o + 5]]); f.set(p, o); f.set(n, o + 3); } }
// rings [x, y, z, rx, rz], bottom to top
export function loft(m, rings, col, n = 14) {
  const b = m.n; rings.forEach((r, i) => { const p = rings[Math.max(0, i - 1)], q = rings[Math.min(rings.length - 1, i + 1)], sl = -(q[3] - p[3]) / (Math.hypot(q[1] - p[1], q[3] - p[3]) || 1); for (let j = 0; j <= n; j++) { const t = j / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), N = norm([c, sl, s]); m.vert([r[0] + c * r[3], r[1], r[2] + s * r[4]], ...N, 0, 0, 0, r[5] || col, 0); } });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const e = b + i * (n + 1) + j, f = e + n + 1; m.ix.push(e, e + 1, f + 1, e, f + 1, f); }
}
export function chain(m, pts, rs, col, em = 0) { pts.forEach((p, i) => { const r = Array.isArray(rs) ? rs[i] : rs; m.ball(...p, r, r, r, col, 8, 6, em); if (i) m.limb(pts[i - 1], p, Array.isArray(rs) ? rs[i - 1] : rs, r, col, 8); }); }
// a smooth tube through points; r = one radius or one per point, flat squashes it across `side`
export function sweep(m, pts, r, col, { sides = 10, per = 5, flat = 1, side = null } = {}) {
  const n = pts.length, R = i => Array.isArray(r) ? r[i] : r, S = []; for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n - 1, i + 2)]]; for (let k = 0; k < per + (i === n - 2 ? 1 : 0); k++) { const t = k / per; S.push([b.map((v, q) => .5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t * t * t)), R(i) + (R(i + 1) - R(i)) * t * t * (3 - 2 * t)]); } }
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], b0 = m.n; let u = side; S.forEach(([p, q], i) => { const d = norm(sub(S[Math.min(S.length - 1, i + 1)][0], S[Math.max(0, i - 1)][0])); if (!u) u = Math.abs(d[1]) > .8 ? [1, 0, 0] : [0, 1, 0]; const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = norm(add(u, d, -k)); const v = cr(d, u); for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, C = Math.cos(a), N = Math.sin(a); m.vert(p.map((o, e) => o + (u[e] * C + v[e] * N * flat) * q), ...norm(u.map((o, e) => o * C + v[e] * N / flat)), 0, 0, 0, col, 0); } });
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < sides; j++) { const e = b0 + i * (sides + 1) + j, f = e + sides + 1; m.ix.push(e, e + 1, f + 1, e, f + 1, f); }
}

function catHead(m, L, { eyes = 'open', angry = 0, mouth = 'closed', look = [0, 0] } = {}) {
  part(m); m.ball(0, 0, 0, .082, .07, .068, L.fur, 16, 12); for (const s of [-1, 1]) m.ball(s * .038, -.02, .03, .042, .034, .036, L.fur, 10, 8);
  if (L.stripes) for (const x of [-.02, 0, .02]) m.limb([x, .045, .05], [x * 1.3, .069, .018], .005, .004, L.dark, 5);
  for (const s of [-1, 1]) { part(m); m.limb([s * .048, .035, 0], [s * .072, .125, -.004], .038, .003, L.fur, 8, .6); m.limb([s * .05, .045, .016], [s * .068, .105, .012], .02, .002, L.nose, 6, .5); }
  part(m); for (const s of [-1, 1]) m.ball(s * .018, -.026, .062, .023, .018, .02, L.light, 9, 7); m.ball(0, -.047, .05, .02, .014, .018, L.light, 8, 6); m.ball(0, -.01, .08, .009, .006, .006, L.nose, 7, 5, .6);
  if (mouth === 'open') { m.ball(0, -.046, .068, .021, .02, .012, INKC, 9, 7, 1); for (const s of [-1, 1]) m.limb([s * .011, -.032, .08], [s * .01, -.046, .082], .004, .001, [1, 1, 1], 5); }
  for (const s of [-1, 1]) {
    const x = s * .035, y = .014, z = .056;
    if (eyes === 'shut') chain(m, [-1, 0, 1].map(t => [x + t * .018, y + (1 - t * t) * -.007, z + .008 - Math.abs(t) * .004]), .0032, INKC, 1);
    else { const w = eyes === 'wide' ? 1.25 : 1; m.ball(x, y, z, .023 * w, .021 * w, .011, INKC, 12, 9, 1); m.ball(x, y, z + .003, .0195 * w, .0175 * w, .0115, L.eyes, 12, 9, 1); m.ball(x + look[0] * .004, y, z + .0065, .0115 * w, .013 * w, .0088, L.eyes2, 12, 9, 1); m.ball(x + look[0] * .006, y + look[1] * .004, z + .0125, eyes === 'wide' ? .012 : .0045, .0145 * w, .004, INKC, 8, 7, 1); if (eyes === 'half') m.ball(x, y + .014, z + .003, .025, .014, .016, L.fur, 10, 7); }
    if (angry) m.limb([s * .012, .028, .072], [s * .056, .046, .052], .006, .004, L.dark, 5);
    for (const t of [-1, 0, 1]) m.limb([s * .035, -.024 + t * .006, .066], [s * .13, -.024 + t * .024, .05], .0018, .001, INKC, 4);
  }
}
// style: sit | lie | leap
export function cat(m, L, { x = 0, y = 0, z = 0, a = 0, pitch = 0, style = 'sit', head = [0, 0, 0], face, size = 1 } = {}) {
  const from = m.n, F = L.fur; let h;
  if (style === 'sit' || style === 'perch') { // perch: on a shoulder, the tail hangs down behind
    part(m); chain(m, style === 'perch' ? [[0, .06, -.12], [.01, .02, -.21], [.03, -.16, -.25], [.02, -.32, -.24], [-.04, -.42, -.27]] : [[.05, .035, -.12], [.15, .03, -.1], [.19, .03, 0], [.15, .03, .1]], style === 'perch' ? [.03, .029, .027, .025, .019] : [.028, .027, .025, .02], F);
    part(m); loft(m, [[0, 0, -.03, .02, .02], [0, .01, -.03, .115, .13], [0, .12, -.03, .115, .12], [0, .24, .02, .088, .09], [0, .33, .05, .06, .06], [0, .37, .06, .02, .02]], F, 16); m.ball(0, .2, .075, .055, .085, .04, L.light, 10, 8);
    for (const s of [-1, 1]) { part(m); m.ball(s * .085, .07, .02, .05, .07, .085, F, 10, 8); m.ball(s * .1, .02, .09, .032, .022, .045, L.light, 9, 6); part(m); chain(m, [[s * .04, .22, .09], [s * .04, .04, .125]], [.034, .026], F); m.ball(s * .04, .02, .14, .028, .021, .036, L.light, 9, 6); }
    h = [0, .42, .085];
  } else {
    const leap = style === 'leap'; part(m); if (leap) chain(m, [[0, .13, -.2], [.03, .22, -.33], [.02, .36, -.38]], [.027, .024, .018], F); else chain(m, [[.03, .06, -.18], [.13, .035, -.2], [.21, .035, -.12], [.23, .035, .02], [.18, .035, .12]], [.028, .027, .026, .024, .018], F);
    part(m); m.ball(0, .105, -.1, .1, .1, .15, F, 14, 10); m.ball(0, .115, .06, .088, .095, .15, F, 14, 10); m.ball(0, .13, .16, .06, .075, .06, L.light, 10, 8);
    if (L.stripes) for (const q of [-.17, -.1, -.03, .04]) { const k = Math.sqrt(Math.max(.1, 1 - ((q + .04) / .24) ** 2)); chain(m, [-.8, -.35, .1, .5].map(t => [Math.sin(t) * .1 * k + .002, .108 + Math.cos(t) * .098 * k, q]), .0065, L.dark); }
    for (const s of [-1, 1]) { part(m); m.ball(s * .075, .07, -.13, .045, .068, .085, F, 10, 8); if (leap) { chain(m, [[s * .07, .06, -.17], [s * .08, -.04, -.3]], [.036, .024], F); part(m); chain(m, [[s * .06, .1, .14], [s * .07, .1, .32]], [.034, .026], F); } else { m.ball(s * .1, .022, -.05, .03, .022, .05, L.light, 9, 6); part(m); chain(m, [[s * .055, .06, .13], [s * .05, .03, .3]], [.036, .027], F); m.ball(s * .05, .025, .32, .03, .023, .036, L.light, 9, 6); } }
    h = [0, .235, .2];
  }
  const n = m.n; catHead(m, L, face); move(m, n, place(...h, ...head, 1.12)); const T = place(x, y, z, a, pitch, 0, (L.size || 1) * size); move(m, from, T); return { head: T.pt(h), pt: T.pt };
}

export function duck(m, L, { x = 0, y = 0, z = 0, a = 0, head = [0, 0, 0], open = 0, wings = 0, size = 1 } = {}) {
  const from = m.n, F = L.fur, B = L.bill;
  for (const s of [-1, 1]) { part(m); m.limb([s * .06, .12, 0], [s * .065, .02, .01], .014, .012, B, 7); m.ball(s * .07, .012, .05, .042, .012, .055, B, 9, 5); }
  part(m); const whole = m.ex; m.ball(0, .22, 0, .135, .12, .19, F, 26, 18); m.ball(0, .215, .085, .112, .105, .118, mix(F, L.light, .55), 26, 18); m.limb([0, .25, -.13], [0, .36, -.27], .075, .012, F, 9, .6); for (const s of [-1, 1]) m.limb([s * .03, .28, -.17], [s * .05, .39, -.23], .02, .006, L.dark, 6);
  for (const s of [-1, 1]) { part(m); const n = m.n; m.ball(0, -.02, -.05, .03, .075, .14, L.dark, 12, 8); m.limb([0, -.02, -.12], [0, .01, -.24], .05, .006, L.dark, 8, .5); move(m, n, place(s * (.13 + wings * .07), .25 + wings * .03, 0, s * -wings * .5, 0, s * wings * 1)); }
  m.ex = whole; sweep(m, [[0, .2, .04], [0, .28, .098], [0, .345, .124], [0, .41, .122], [0, .47, .13], [0, .5, .14]], [.11, .094, .067, .054, .056, .06], F, { sides: 22, per: 7 }); part(m); loft(m, [[0, .368, .124, .058, .058], [0, .373, .124, .064, .064], [0, .388, .123, .062, .062], [0, .393, .123, .054, .054]], [.95, .95, .95], 22);
  const h = [0, .5, .14], n = m.n; m.ex = whole; m.ball(0, 0, 0, .085, .082, .085, F, 24, 16); for (const s of [-1, 1]) m.ball(s * .034, -.026, .024, .046, .042, .048, F, 16, 12); for (const t of [-1, 0, 1]) m.limb([t * .02, .07, 0], [t * .045, .125, -.03], .014, .003, F, 6);
  part(m); m.ball(0, -.018, .115, .05, .018, .068, B, 12, 7); m.ball(0, -.004, .08, .034, .022, .04, B, 10, 7); part(m); m.ball(0, -.034 - open * .03, .098, .034, .009, .046, mul(B, .8), 11, 6); if (open) m.ball(0, -.035, .085, .03, .02, .035, [.6, .12, .15], 8, 6);
  part(m); for (const s of [-1, 1]) { m.ball(s * .042, .024, .062, .029, .029, .018, INKC, 12, 9, 1); m.ball(s * .043, .023, .066, .0245, .0245, .0185, L.eyes, 12, 9, 1); m.ball(s * .042, .02, .083, .0055, .018, .005, INKC, 8, 7, 1); m.ball(s * .044, .043, .066, .031, .016, .022, F, 10, 7); m.limb([s * .012, .03, .09], [s * .075, .064, .062], .009, .006, L.dark, 6); }
  move(m, n, place(...h, ...head, 1.12)); const T = place(x, y, z, a, 0, 0, L.size * size); move(m, from, T); return { head: T.pt(h), pt: T.pt };
}
export const newMesh = () => new Mesh();
