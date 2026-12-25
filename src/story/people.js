// The people: sculpted heads with painted faces, hair made of locks, shaped bodies and real hands. Built facing +z, then moved into place.
import { part, loft, move, mul, place, sweep } from './figures.js';
import { paintFace } from './faces.js';
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const INKC = [.05, .04, .08], SKIN = 3, FACE = 2, mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
function curve(K, x) { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const [x0, a] = K[i], [x1, b] = K[i + 1], h = x1 - x0, t = Math.max(0, Math.min(1, (x - x0) / h)), g = j => { const p = K[Math.max(0, j - 1)], q = K[Math.min(K.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }; return a * (1 + 2 * t) * (1 - t) ** 2 + g(i) * h * t * (1 - t) ** 2 + b * t * t * (3 - 2 * t) + g(i + 1) * h * t * t * (t - 1); }

// ---------- head; y = 0 at the eyes, metres ----------
const Y = [-.118, -.112, -.1, -.085, -.06, -.03, 0, .03, .07, .095, .11, .118], key = a => a.map((v, i) => [Y[i], v]);
const WIDE = { m: key([.004, .025, .041, .052, .064, .071, .0745, .0765, .068, .051, .031, .003]), f: key([.003, .017, .031, .0435, .0585, .0685, .073, .0745, .067, .05, .03, .003]) };
const FRONT = key([.06, .077, .086, .0865, .086, .086, .086, .0895, .081, .061, .037, -.008]), BACK = key([.045, .03, .005, -.025, -.058, -.084, -.098, -.101, -.092, -.073, -.05, -.012]), MID = key([.052, .045, .034, .02, .005, -.004, -.006, -.006, -.007, -.008, -.009, -.01]);
const bump = (x, y, cx, cy, sx, sy) => Math.exp(-((x - cx) ** 2) / (2 * sx * sx) - (y - cy) ** 2 / (2 * sy * sy));
function relief(x, y, L) { // nose, eye sockets, cheeks, lips and chin on the front of the head
  const a = Math.abs(x), n = L.nose || 1, r = y > -.041 ? sm(.016, -.041, y) : 1 - sm(-.041, -.054, y), h = (.003 + .02 * r) * (y > -.041 ? sm(.026, .004, y) : r) * n;
  return h * Math.exp(-(x * x) / (2 * (.0055 + .0045 * r) ** 2)) + .0055 * n * bump(a, y, .0105, -.043, .004, .005) - .0075 * bump(a, y, .032, .002, .013, .009) + .0025 * bump(a, y, .03, .019, .018, .006) + .003 * bump(a, y, .043, -.028, .014, .013) + .0045 * bump(x, y, 0, -.071, .015, .007) - .0025 * bump(x, y, 0, -.083, .014, .004) + .0035 * bump(x, y, 0, -.102, .013, .008);
}
function skull(t, y, L, off = 0) { const s = Math.sin(t), c = Math.cos(t), w = curve(WIDE[L.female ? 'f' : 'm'], y), m = curve(MID, y), pw = (v, e) => Math.sign(v) * Math.abs(v) ** e, x = w * pw(s, .92); let z = c >= 0 ? m + (curve(FRONT, y) - m) * pw(c, .86) : m + (m - curve(BACK, y)) * c; if (c > 0) z += relief(x, y, L) * sm(.1, .45, c); const p = [x, y, z]; return off ? add(p, norm([x, y * .8 + .01, z + .005]), off) : p; }
function grid(m, A, B, P, uv, col) { const b = m.n, e = .002; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const u = i / A, v = j / B, p = P(u, v), du = sub(P(Math.min(1, u + e), v), P(Math.max(0, u - e), v)), dv = sub(P(u, Math.min(1, v + e)), P(u, Math.max(0, v - e))); let n = norm(cross(du, dv)); if (!n.every(isFinite) || Math.hypot(...n) < .5) n = norm(p); if (dot(n, p) < 0) n = n.map(q => -q); const q = uv ? uv(p, u) : [0, 0]; m.vert(p, ...n, q[0], q[1], 0, typeof col === 'function' ? col(u, v) : col, 0); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const k = b + i * (B + 1) + j, f = k + B + 1; m.ix.push(k, f, f + 1, k, f + 1, k + 1); } }
const line = (K, t) => { const a = Math.abs(t) * 180 / Math.PI; for (let i = 1; i < K.length; i++) if (a <= K[i][0]) return mix(K[i - 1][1], K[i][1], sm(K[i - 1][0], K[i][0], a)); return K[K.length - 1][1]; };
// hair lying on the head from the hairline (height by angle from the front) to the crown
function cap(m, L, K, th, streak = 0) { part(m); grid(m, 56, 14, (u, v) => { const t = (u - .5) * Math.PI * 2, y0 = line(K, t), y = mix(y0, .1178, v ** .8); return skull(t, y, L, th * sm(-.02, .22, v) + .001 + (streak ? .0016 * Math.sin(t * streak) * sm(0, .3, v) : 0)); }, null, (u, v) => mul(L.hairC, .9 + .12 * Math.sin(u * 95) + .1 * v)); }
const lock = (m, pts, r, col, flat = .55, own = true) => { if (own) part(m); sweep(m, pts, r, col, { flat, sides: 8, per: 6 }); };
function wavyHair(m, L) { // big soft waves; locks of one mass share an outline, only a few get their own line
  const C = k => mul(L.hairC, [1, .84, 1.16, .92, 1.07][k % 5]); cap(m, L, [[0, .08], [20, .073], [42, .053], [66, .014], [84, -.045], [110, -.085], [180, -.095]], .014, 26);
  const wave = (p, ph, a) => { const k = sm(.04, -.16, p[1]); return [p[0] + Math.sin(ph - p[1] * 30) * a * k, p[1], p[2] + Math.cos(ph * 1.3 - p[1] * 27) * a * .7 * k]; }, run = (Q, ph, a) => { const out = []; for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 4; k++) out.push(Q[i].map((v, c) => mix(v, Q[i + 1][c], k / 4))); out.push(Q[Q.length - 1]); return out.map(p => wave(p, ph, a)); };
  const taper = (n, r) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return r * (.4 + .6 * sm(0, .22, t)) * (1 + .28 * sm(.35, .7, t)) * (1 - .93 * sm(.76, 1, t)); });
  part(m); for (let i = 0; i < 11; i++) { const u = i / 10 * 2 - 1, a = Math.abs(u), Q = run([[u * .035, .112, -.045], [u * .078, .055, -.1 + a * .045], [u * .098, -.05, -.1 + a * .055], [u * .128, -.17, -.108 + a * .05], [u * .148, -.28, -.115 + a * .05], [u * .13, -.36 - (i * 7 % 4) * .017, -.11 + a * .045]], i * .55, .024); lock(m, Q, taper(Q.length, .036), C(i * 3), .7, false); }
  for (const s of [-1, 1]) {
    part(m); for (const q of [2, 1, 0]) { const o = q * .024, Q = run([[s * .003, .117 - q * .002, .036 - q * .035], [s * .046, .104, .046 - q * .034], [s * (.078 + q * .002), .054, .026 - q * .026], [s * (.085 + q * .004), -.015, .016 - o], [s * (.094 + q * .007), -.09, .016 - o], [s * (.115 + q * .01), -.18, .045 - o], [s * (.122 + q * .016), -.265, .082 - o * 1.4], [s * (.1 + q * .022), -.345 - q * .02, .1 - o * 1.4]], (s > 0 ? .9 : 0) + q * .5, .023); lock(m, Q, taper(Q.length, .027), C(q * 2 + (s > 0 ? 1 : 0)), .72, false); }
    const Q = run([[s * .044, .1, .056], [s * .078, .045, .046], [s * .084, -.03, .038], [s * .098, -.12, .045], [s * .1, -.22, .08], [s * .088, -.29, .105]], 2.6 + s * .5, .017); lock(m, Q, taper(Q.length, .013), C(2), .75);
  }
}
function shortHair(m, L) {
  const C = k => mul(L.hairC, [1, 1.18, .88, 1.08][k % 4]); cap(m, L, [[0, .08], [30, .074], [52, .058], [66, .03], [76, -.012], [88, -.012], [96, .012], [112, -.02], [135, -.06], [180, -.07]], .011, 40);
  for (let i = 0; i < 13; i++) { const u = i / 12 * 2 - 1, z = .055 - u * u * .025; lock(m, [[u * .045 + .01, .112, -.045], [u * .056 + .004, .131 - u * u * .014, .01], [u * .063 - .008, .127 - u * u * .02, z + .012], [u * .066 - .024, .099 - u * u * .014, z + .04 - Math.abs(u) * .012]], [.012, .02, .018, .004], C(i), .7); }
  for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; lock(m, [[u * .03, .12, -.02], [u * .058, .098, -.075 + u * u * .03], [u * .07, .045, -.1 + u * u * .035]], [.013, .02, .005], C(i + 1), .55); }
}
function wildHair(m, L) { // bald on top, a white storm around it
  cap(m, L, [[0, .1165], [64, .1165], [76, .055], [84, .0], [95, .0], [120, -.045], [180, -.065]], .006, 30); part(m);
  for (let i = 0; i < 84; i++) { const h = k => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, s = i % 2 ? 1 : -1, t = s * mix(1.38, 3.1, h(1) ** .9), y = mix(-.045, .066, h(2)), p = skull(t, y, L, .002), out = norm([p[0], .25 * (y - .0) / .05 * .06 + .012, p[2] + .012]), l = .036 + h(3) * .036, k = [out[0] + (h(4) - .5) * .5, out[1] + (h(5) - .32) * .95, out[2] + (h(6) - .6) * .5]; lock(m, [p, add(p, out, l * .5), add(add(p, out, l * .8), k, l * .42), add(add(p, out, l), k, l * .85)], [.014, .017, .011, .0012], mul(L.hairC, .84 + h(7) * .24), .75, false); }
}
function head(m, L, face) {
  const { uv } = paintFace(L, face), K = L.skin; part(m, 1, FACE); grid(m, 72, 64, (u, v) => skull((u - .5) * Math.PI * 2, -.1179 + .2358 * (1 - Math.cos(Math.PI * v)) / 2, L), (p, u) => Math.abs(u - .5) > .25 ? uv(-.0845, -.1) : uv(p[0], p[1]), [1, 1, 1]);
  if (!L.female) for (const s of [-1, 1]) { part(m, 1, SKIN); const n = m.n; m.ball(0, 0, 0, .008, .031, .018, mul(K, .97), 12, 10); m.ball(s * .006, .002, .002, .004, .02, .01, mul(K, .8), 10, 8); move(m, n, place(s * .077, -.012, -.012, s * .35, -.12)); }
  if (L.hair === 'wavy') wavyHair(m, L); else if (L.hair === 'tufts') wildHair(m, L); else shortHair(m, L);
  if (L.moustache) for (const s of [-1, 1]) for (const [o, r] of [[0, .0085], [.005, .0065]]) lock(m, [[s * .002, -.0565 - o, .106], [s * .02, -.061 - o, .102], [s * .038, -.069 - o, .088], [s * .052, -.064 - o * 1.5, .074]], [r * .8, r, r * .75, .0012], mul(L.hairC, o ? .9 : 1), .7);
  if (L.glasses) { part(m); for (const s of [-1, 1]) { const P = Array.from({ length: 25 }, (_, k) => [s * .033 + Math.cos(k / 24 * 6.2832) * .0245, -.002 + Math.sin(k / 24 * 6.2832) * .0225, .103 - Math.abs(s * .033 + Math.cos(k / 24 * 6.2832) * .0245) * .12]); for (let k = 0; k < 24; k++) m.limb(P[k], P[k + 1], .0021, .0021, INKC, 5); m.limb([s * .057, .004, .096], [s * .079, .002, -.005], .002, .002, INKC, 5); } m.limb([-.009, .002, .102], [.009, .002, .102], .002, .002, INKC, 5); }
}

// ---------- hands ----------
function hand(m, w, dir, d, K, { point = false, k = 1 } = {}) { // w wrist, dir along the forearm, d = 1 left, -1 right
  let T = add([0, .8, .6], dir, -dot([0, .8, .6], dir)); T = norm(T); const N = norm(cross(dir, T)).map(v => v * -d), at = (a, b, c) => w.map((v, i) => v + (dir[i] * a + T[i] * b + N[i] * c) * k); part(m, 1, SKIN); // N: towards the palm
  sweep(m, [at(-.03, 0, 0), at(.0, 0, 0), at(.035, .001, .002), at(.075, 0, .004)], [.021 * k, .022 * k, .035 * k, .034 * k], K, { flat: .5, sides: 12, per: 4, side: T });
  for (let i = 0; i < 4; i++) { const b = .0245 - i * .0165, l = [.064, .072, .067, .052][i], c = point && i ? 1 : point ? 0 : .32 + i * .05, a0 = .076 - (i === 3 ? .006 : 0); sweep(m, c === 1 ? [at(a0 - .01, b, .002), at(a0 + .02, b, .01), at(a0 + .018, b, .034), at(a0 - .01, b, .036)] : [at(a0 - .012, b, .003), at(a0 + l * .42, b * 1.04, .004 + c * .01), at(a0 + l * (.78 - c * .1), b * 1.02, .006 + c * .034), at(a0 + l * (1 - c * .28), b, .008 + c * .062)], [.0095 * k, .0092 * k, .0082 * k, .0062 * k], K, { sides: 8, per: 3 }); m.ball(...(c === 1 ? at(a0 - .01, b, .036) : at(a0 + l * (1 - c * .28), b, .008 + c * .062)), .0063 * k, .0063 * k, .0063 * k, K, 8, 6); }
  sweep(m, [at(.008, .016, .004), at(.035, .038, .012), at(.058, .049, .021), at(.078, .05, .028)], [.013 * k, .0125 * k, .0102 * k, .0068 * k], K, { sides: 8, per: 3 }); m.ball(...at(.078, .05, .028), .007 * k, .007 * k, .007 * k, K, 8, 6); return { at };
}
function ik(a, b, l1, l2, hint) { let d = sub(b, a), l = Math.hypot(...d); const u = norm(d); if (l > l1 + l2 - .004) { l = l1 + l2 - .004; b = add(a, u, l); } l = Math.max(l, Math.abs(l1 - l2) + .02); const c = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); return [add(add(a, u, c), norm(add(hint, u, -dot(hint, u))), h), b]; }

// keep the thighs inside the hem of the jacket
function tuck(m, from, hipY, lean) { const back = place(0, 0, 0, 0, -lean), out = place(0, hipY, 0, 0, lean), f = m.f; for (let i = from; i < m.n; i++) { const o = i * 16, p = back.pt([f[o], f[o + 1] - hipY, f[o + 2]]), k = sm(-.24, -.12, p[1]), e = Math.hypot(p[0] / .16, p[2] / .112); if (k && e > 1) { const q = 1 + (1 / e - 1) * k; f.set(out.pt([p[0] * q, p[1], p[2] * q]), o); } } }

// pose: x, y, z, a (facing), lean, head: [yaw, pitch, roll], face, L / R: hand targets from the feet (facing +z, L is +x), eL / eR: elbow direction, fL / fR: feet, hipY, bare: sleeve rolled up on that side, scratched: marks on both hands
export function person(m, L, pose = {}) {
  const from = m.n, { x = 0, y = 0, z = 0, a = 0, lean = 0, head: H = [0, 0, 0], hipY = .88 } = pose, s = L.size || 1, U = place(0, hipY, 0, 0, lean), up = v => U.pt([v[0], v[1] - .88, v[2]]), K = L.skin, F = L.female, q = F ? .84 : 1, top = L.top, rib = mul(top, .8), body = f => { const n = m.n; f(); move(m, n, U); };
  // legs, seat and shoes
  for (const d of [1, -1]) { const h = [d * .082, hipY - .02, 0], f = pose[d > 0 ? 'fL' : 'fR'] || [d * .1, .075, 0], [k, e] = ik(h, f, .4, .392, [d * .12, 0, 1]), t = norm(sub(e, k)), l0 = m.n; part(m); sweep(m, [add(h, [0, .02, 0]), h, add(h, sub(k, h), .5), k, add(k, sub(e, k), .35), add(e, t, .02)], [.07, .08, .071 * (F ? .98 : 1), .056 * q ** .5, .054 * q ** .5, .046], L.legs, { sides: 14, per: 5 }); if (!L.coat && f[1] < .15) tuck(m, l0, hipY, lean); part(m); m.ball(e[0], e[1] - .018, e[2] + .045, .042, .04, .1, L.shoes, 14, 9); m.box(e[0] - .04, e[1] - .073, e[2] - .05, e[0] + .04, e[1] - .053, e[2] + .13, mul(L.shoes, .7)); }
  body(() => { part(m); loft(m, [[0, -.11, 0, .1, .07], [0, -.07, 0, .15, .1], [0, -.02, 0, .12, .08]], L.legs, 20); });
  // torso
  const T = F ? [[-.1, 0, .174, .128], [0, 0, .16, .112], [.09, 0, .134, .094], [.18, .003, .137, .1], [.27, .013, .15, .122], [.34, .012, .157, .118], [.41, .002, .159, .096], [.455, -.004, .143, .083], [.495, -.006, .1, .069], [.53, -.004, .058, .056]] : [[-.1, 0, .174, .128], [0, 0, .164, .118], [.1, 0, .158, .112], [.21, .003, .167, .118], [.31, .006, .183, .124], [.39, .002, .192, .117], [.445, -.003, .178, .1], [.49, -.006, .125, .08], [.53, -.004, .066, .062]];
  const TR = Array.from({ length: 34 }, (_, i) => { const v = mix(T[0][0], T[T.length - 1][0], i / 33), c = j => curve(T.map(r => [r[0], r[j]]), v); return [0, v, c(1), c(2), c(3)]; }); const on = (x, v, o = 0) => { const k = Math.max(0, Math.min(32.999, (v - TR[0][1]) / (TR[33][1] - TR[0][1]) * 33)), i = k | 0, c = j => mix(TR[i][j], TR[i + 1][j], k - i); return [x, v, c(2) + c(4) * Math.sqrt(Math.max(0, 1 - (x / c(3)) ** 2)) + o]; }; // a point on the front of the body
  const cloth = (v0, v1, l, r, o, col) => { const b = m.n; for (let i = 0; i <= 14; i++) for (let j = 0; j <= 6; j++) { const v = mix(v0, v1, i / 14), p = on(mix(l(v), r(v), j / 6), v, o), q = on(p[0] + .004, v, o), u = on(p[0], v + .004, o); m.vert(p, ...norm(cross(sub(q, p), sub(u, p))), 0, 0, 0, col, 0); } for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) { const k = b + i * 7 + j; m.ix.push(k, k + 1, k + 8, k, k + 8, k + 7); } }; // flat cloth lying on it, between two edges
  body(() => {
    part(m); loft(m, L.coat ? TR.slice(5) : TR, top, 28); if (L.coat) return; part(m); loft(m, [[0, -.115, 0, .15, .105, rib], [0, -.115, 0, .181, .14, rib], [0, -.065, 0, .177, .132, rib], [0, -.06, 0, .15, .1, rib]], rib, 28);
    const fr = v => { const r = TR.reduce((p, c) => Math.abs(c[1] - v) < Math.abs(p[1] - v) ? c : p); return r[2] + r[4]; };
    if (F) { part(m); sweep(m, [-.1, 0, .1, .2, .3, .4, .47].map(v => [0, v, fr(v) + .001]), .0035, mul(top, .5), { sides: 6, per: 3 }); for (const d of [-1, 1]) { part(m); sweep(m, [on(d * .062, .05, .003), on(d * .08, .015, .003), on(d * .096, -.025, .003)], .0032, mul(top, .5), { sides: 6, per: 4 }); } }
    else if (L.crew) { // sweatshirt: ribbed round collar with the little stitched V under it
      part(m); sweep(m, Array.from({ length: 17 }, (_, k) => { const a = k / 16 * Math.PI * 2; return [Math.sin(a) * .083, .512 - Math.cos(a) * .014, -.006 + Math.cos(a) * .078]; }), .0125, rib, { sides: 10, per: 3, flat: 1.25 });
      part(m); sweep(m, [on(-.03, .478, .002), on(0, .435, .002), on(.03, .478, .002)], .0025, mul(top, .62), { sides: 5, per: 1 });
    }
  });
  if (L.coat) {
    part(m); loft(m, [[0, hipY - .46, .012, .235, .222], [0, hipY - .3, .008, .216, .195], [0, hipY - .12, 0, .19, .152], [0, hipY + .04, 0, .166, .121]], top, 28);
    body(() => {
      const V = .2, inn = v => .003 + .047 * sm(V, .5, v), lap = v => mix(.008, .1, sm(V, .4, v)), S = [.6, .72, .85];
      part(m); cloth(V, .525, v => -inn(v) - .006, v => inn(v) + .006, .003, S); part(m); loft(m, [[0, .505, -.004, .068, .068], [0, .542, -.002, .061, .063]], S, 20); for (const d of [-1, 1]) { const a = v => mix(.034, .008, sm(.455, .53, v)), b = v => mix(.037, .062, sm(.455, .5, v)); part(m); cloth(.455, .528, ...(d > 0 ? [a, b] : [v => -b(v), v => -a(v)]), .017, mul(S, 1.12)); }
      part(m); cloth(V + .02, .49, v => -mix(.019, .011, sm(.24, .49, v)), v => mix(.019, .011, sm(.24, .49, v)), .007, L.tie); part(m); cloth(.485, .522, v => -mix(.011, .018, sm(.485, .52, v)), v => mix(.011, .018, sm(.485, .52, v)), .012, mul(L.tie, .9));
      for (const d of [-1, 1]) { const side = (a, b) => d > 0 ? [a, b] : [v => -b(v), v => -a(v)]; part(m); cloth(V, .4, ...side(inn, lap), .011, mul(top, .94)); part(m); cloth(.405, .515, ...side(inn, v => mix(.084, .06, sm(.4, .515, v))), .013, mul(top, .88)); }
      part(m); sweep(m, [[0, -.1, .1505], [0, -.03, .1365], [0, .035, .1235], on(0, .06), on(0, .13), on(0, V)], .003, mul(top, .45), { sides: 5, per: 4 }); for (const v of [.07, .125, .18]) { part(m); m.ball(...on(.018, v), .007, .007, .004, [.3, .3, .35], 8, 6); } part(m); sweep(m, [on(.078, .27), on(.1, .27), on(.122, .27)], .003, mul(top, .45), { sides: 5, per: 4 });
    });
  }
  if (L.scarf) body(() => { part(m); sweep(m, [[-.07, .495, .045], [-.082, .515, -.03], [0, .53, -.072], [.082, .515, -.03], [.07, .49, .045], [0, .462, .085], [-.07, .495, .045]], .034, L.scarf, { sides: 12, per: 6, flat: .85 }); part(m); sweep(m, [[.03, .475, .1], [.048, .41, .132], [.055, .3, .146], [.06, .2, .134]], [.024, .032, .036, .038], L.scarf, { sides: 10, per: 5, flat: .35 }); });
  // arms
  const sx = F ? .148 : .17; for (const d of [1, -1]) {
    const S = up([d * sx, 1.318, -.002]), I = up([d * sx * .62, 1.335, -.004]), t = pose[d > 0 ? 'L' : 'R'] || up([d * (F ? .22 : .25), .79, .07]), [e, w] = ik(S, t, .285, .255, pose[d > 0 ? 'eL' : 'eR'] || [d * .7, -.6, -.4]), dir = norm(sub(w, e)), bare = pose.bare === d, M = (p, c, k) => add(p, sub(c, p), k);
    if (bare) { part(m); sweep(m, [I, S, M(S, e, .5), M(S, e, .82)], [.045, .057, .054, .053], top, { sides: 14, per: 6 }); part(m); sweep(m, [M(S, e, .76), M(S, e, .9)], .059, rib, { sides: 14, per: 3 }); part(m, 1, SKIN); sweep(m, [M(S, e, .8), e, M(e, w, .35), w], [.041, .041, .042, .025], K, { sides: 12, per: 7 }); }
    else { part(m); sweep(m, [I, S, M(S, e, .5), M(S, e, .92), M(e, w, .1), M(e, w, .5), add(w, dir, -.02)], [.045 * q, .058 * q, .055 * q, .05 * q, .05 * q, .046 * q, .038 * q], top, { sides: 14, per: 6 }); if (!L.coat) { part(m); sweep(m, [add(w, dir, -.045), add(w, dir, -.008)], .041 * q, rib, { sides: 14, per: 3 }); } }
    const h = hand(m, w, dir, d, K, { point: pose.point === d, k: F ? .92 : 1.05 });
    if (pose.scratched) for (const b of [-.014, 0, .014]) { part(m, 1, SKIN); for (const c of [-.019, .021]) m.limb(h.at(.018, b + .004, c), h.at(.066, b - .004, c), .0022, .0016, [.8, .1, .12], 5); }
    if (bare) { const c = add(M(e, w, .5), norm(pose.scar || [0, 0, 1]), .0385), out = norm(pose.scar || [0, 0, 1]); for (const k of [-1, 1]) { part(m, 1, SKIN); m.ball(...add(add(c, dir, k * .012), out, k * -.0025), .0055, .0055, .0055, [.78, .1, .14], 8, 6, 1); } }
  }
  body(() => { part(m, 1, SKIN); loft(m, [[0, .47, -.006, .06, .056], [0, .54, -.004, F ? .044 : .054, F ? .046 : .055], [0, .66, .008, F ? .045 : .055, F ? .048 : .057]], mul(K, .95), 18); });
  const c = up([0, F ? 1.59 : 1.598, .008]), n = m.n; head(m, L, pose.face); move(m, n, place(...c, H[0], H[1] + lean * .4, H[2], 1.19)); const W = place(x, y, z, a, 0, 0, s); move(m, from, W); return { head: W.pt(add(c, [0, .02, 0])), pt: W.pt };
}
