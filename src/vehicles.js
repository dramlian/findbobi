// Vehicle models: original, unbadged designs in early-80s proportions. Forward = +z, left = +x, driver sits on the right (-x).
// mesh.ex = [a, b, slot]. Slots: 1 tinted paint, 3 glass, 4 chrome, 5 wheel (a = axle z, b = axle y), 6 brake lamp, 7 untinted paint.
import { Mesh } from './gl.js';
import { T } from './textures.js';
const W3 = [1, 1, 1], GLASS = [.1, .13, .15], BLACK = [.05, .05, .055], CHROME = [.72, .73, .75], AMBER = [.95, .45, .06], RED = [.8, .05, .04], LAMP = [1, .96, .82];
const lerp = (a, b, t) => a + (b - a) * t;

// Shapes. hood/deck = [height at the outer end, height at the glass]; cz/rz = windscreen/rear-window base; zt = roof [rear, front]
export const SPEC = {
  sedan: { w: .84, f: 2.2, b: -2.15, wz: [1.32, -1.28], r: .31, hood: [.79, .9], deck: [.85, .91], belt: .92, cz: .84, rz: -1.12, zt: [-.8, .2], yt: 1.36, doors: 4, eye: [-.36, 1.17, -.12] },
  lux: { w: .9, f: 2.5, b: -2.45, wz: [1.55, -1.42], r: .33, hood: [.87, .95], deck: [.87, .95], belt: .96, cz: .9, rz: -1.32, zt: [-.98, .2], yt: 1.41, doors: 4, grand: true, eye: [-.4, 1.21, -.12] },
  hatch: { w: .78, f: 1.85, b: -1.75, wz: [1.16, -1.12], r: .285, hood: [.77, .9], deck: [.9, .92], belt: .92, cz: .78, rz: -1.62, zt: [-1.24, .16], yt: 1.37, doors: 2, round: true, eye: [-.34, 1.17, -.14] },
  coupe: { w: .86, f: 2.2, b: -2.05, wz: [1.32, -1.22], r: .31, hood: [.63, .84], deck: [.84, .87], belt: .88, cz: .78, rz: -1.5, zt: [-.52, -.02], yt: 1.2, doors: 2, stripe: true, eye: [-.36, 1.06, -.3] },
  van: { w: .86, f: 2.25, b: -2.25, wz: [1.45, -1.4], r: .31, hood: [1, 1.08], deck: [1.08, 1.08], belt: 1.09, cz: 2.02, rz: -2.2, zt: [-2.12, 1.4], yt: 1.9, doors: 2, panel: true, round: true, eye: [-.38, 1.56, 1.1] },
  mini: { w: .98, f: 2.75, b: -2.8, wz: [1.8, -1.65], r: .34, hood: [1.04, 1.14], deck: [1.14, 1.14], belt: 1.15, cz: 2.5, rz: -2.76, zt: [-2.7, 1.95], yt: 2.25, doors: 2, bands: 5, eye: [-.42, 1.72, 1.55] },
  bus: { w: 1.2, belt: 1.35, cz: 4.72, yt: 2.25, zt: [3, 4.6], eye: [-.6, 1.98, 3.85] },
  truck: { w: 1.02, belt: 1.35, cz: 2.95, yt: 2.16, zt: [1.5, 2.5], eye: [-.46, 1.83, 2.05] },
};

export function wheels(m, hw, zs, r) {
  const N = 14;
  for (const z of zs) for (const s of [-1, 1]) {
    m.ex = [z, r, 5]; const x0 = s * (hw - .21), x1 = s * (hw - .02), P = (x, q, k) => [x, r + Math.sin(k / N * Math.PI * 2) * q, z + Math.cos(k / N * Math.PI * 2) * q];
    m.tube([x0, r, z], [x1, r, z], r, r, N, [.07, .07, .075]);
    m.tube([x1, r, z], [x1 + s * .012, r, z], r * .66, r * .62, N, [.6, .61, .63]);
    for (let k = 0; k < N; k += 2) m.quad(P(x1 + s * .016, r * .36, k + .1), P(x1 + s * .016, r * .36, k + .9), P(x1 + s * .016, r * .52, k + .85), P(x1 + s * .016, r * .52, k + .15), 0, [.08, .08, .09]);
    m.tube([x1 + s * .012, r, z], [x1 + s * .03, r, z], r * .24, r * .16, 8, [.75, .76, .78]);
  }
  m.ex = [0, 0, 0];
}

export function carMesh(o, { roof = null, taxi = false, paint = null, band = null } = {}) {
  const m = new Mesh(), { w, f, b, r, cz, rz, belt, yt } = o, R = r + .075, body = paint || W3, slot = s => { m.ex = [0, 0, s]; }, PAINT = paint ? 7 : 1;
  const top = z => z >= cz ? lerp(o.hood[1], o.hood[0], (z - cz) / (f - cz)) : z <= rz ? lerp(o.deck[1], o.deck[0], (rz - z) / Math.max(.01, rz - b)) : belt;
  const sill = z => { let y = .23; for (const q of o.wz) { const d = Math.abs(z - q); if (d < R) y = Math.max(y, r + Math.sqrt(R * R - d * d)); } return y; };
  // lofted body with real wheel arches
  let st = [b, b + .14, f - .14, f, cz, rz]; for (const q of o.wz) for (let k = 0; k <= 10; k++) st.push(q + Math.cos(k / 10 * Math.PI) * R * .9999); st = [...new Set(st.map(v => +v.toFixed(4)))].filter(v => v >= b && v <= f).sort((p, q) => p - q);
  const sec = z => { const k = z === f ? .955 : z === b ? .965 : 1, y0 = sill(z), t = top(z) - (z === f || z === b ? .02 : 0), y1 = Math.max(.5, y0 + .015), y2 = Math.max(t - .085, y1 + .01); return [[w * .965 * k, y0], [w * k, y1], [w * .992 * k, y2], [w * .925 * k, t]]; };
  slot(PAINT);
  for (let i = 0; i < st.length - 1; i++) {
    const z0 = st[i], z1 = st[i + 1], A = sec(z0), B = sec(z1);
    for (let k = 0; k < 3; k++) { m.quad([B[k][0], B[k][1], z1], [A[k][0], A[k][1], z0], [A[k + 1][0], A[k + 1][1], z0], [B[k + 1][0], B[k + 1][1], z1], 0, body); m.quad([-A[k][0], A[k][1], z0], [-B[k][0], B[k][1], z1], [-B[k + 1][0], B[k + 1][1], z1], [-A[k + 1][0], A[k + 1][1], z0], 0, body); }
    m.quad([-B[3][0], B[3][1], z1], [B[3][0], B[3][1], z1], [A[3][0], A[3][1], z0], [-A[3][0], A[3][1], z0], 0, body);
  }
  for (const [z, s] of [[f, 1], [b, -1]]) { const A = sec(z); for (let k = 0; k < 3; k++) m.quad([-s * A[k][0], A[k][1], z], [s * A[k][0], A[k][1], z], [s * A[k + 1][0], A[k + 1][1], z], [-s * A[k + 1][0], A[k + 1][1], z], 0, body); }
  slot(0); m.box(-w * .84, .17, b + .1, w * .84, Math.min(.75, o.hood[0] - .06), f - .1, [.03, .03, .03]);
  // glasshouse
  const wb = w * .925, wt = w * .77, [rr, fr] = o.zt; slot(3); m.hexa(belt - .02, [-wb, wb, rz, cz], yt, [-wt, wt, rr, fr], GLASS);
  slot(roof ? 7 : PAINT); const rc = roof || body; m.hexa(yt - .01, [-wt - .035, wt + .035, rr - .04, fr + .04], yt + .03, [-wt - .02, wt + .02, rr, fr], rc); m.hexa(yt + .03, [-wt - .02, wt + .02, rr, fr], yt + .055, [-wt + .1, wt - .1, rr + .12, fr - .12], rc);
  const pillar = (z0, z1, t0, t1, c = rc) => { for (const s of [1, -1]) { const q = [[s * (wb + .008), belt - .01, z1], [s * (wb + .008), belt - .01, z0], [s * (wt + .008), yt, t0], [s * (wt + .008), yt, t1]]; s > 0 ? m.quad(...q, 0, c) : m.quad(q[1], q[0], q[3], q[2], 0, c); } };
  pillar(cz - .09, cz + .01, fr - .06, fr + .02); const cw = o.panel ? 2.75 : o.bands ? .14 : o.doors === 4 ? .3 : .34; pillar(rz - .01, rz + cw, rr - .02, o.panel ? rr + 2.4 : rr + cw * .75);
  if (o.bands) for (let k = 1; k < o.bands; k++) { const t = k / o.bands; pillar(lerp(rz, cz - .5, t) - .05, lerp(rz, cz - .5, t) + .05, lerp(rr, fr - .3, t) - .05, lerp(rr, fr - .3, t) + .05); }
  else if (!o.panel) { const t = o.doors === 4 ? .5 : .42; pillar(lerp(rz, cz, t) - .045, lerp(rz, cz, t) + .045, lerp(rr, fr, t) - .035, lerp(rr, fr, t) + .035, o.doors === 4 ? rc : BLACK); }
  for (const [zb, zt, s] of [[cz, fr, 1], [rz, rr, -1]]) { for (const e of [1, -1]) m.quad([s * e > 0 ? wb - .07 : -wb, belt - .01, zb + s * .012], [s * e > 0 ? wb : -wb + .07, belt - .01, zb + s * .012], [s * e > 0 ? wt : -wt + .05, yt, zt + s * .012], [s * e > 0 ? wt - .05 : -wt, yt, zt + s * .012], 0, rc); }
  slot(0); for (const x of [-.42, .1]) m.quad([x, belt + .01, cz + .016], [x + .02, belt + .01, cz + .016], [x + .42, lerp(belt, yt, .42), lerp(cz, fr, .42) + .016], [x + .4, lerp(belt, yt, .42), lerp(cz, fr, .42) + .016], 0, BLACK); // wipers
  // brightwork, trim, shut lines
  slot(4); for (const s of [-1, 1]) { m.box(s * (wb + .006) - .012, belt - .02, rz, s * (wb + .006) + .012, belt + .008, cz, CHROME); m.box(s * (wt + .035) - .01, yt - .012, rr, s * (wt + .035) + .01, yt + .008, fr, CHROME); }
  const doorZ = o.doors === 4 ? [cz - .06, lerp(rz, cz, .5), rz + .12] : [cz - .06, lerp(rz, cz, o.panel ? .72 : .42)];
  for (const s of [-1, 1]) {
    slot(0); m.box(s * w - .012, .585, o.wz[1] + R + .03, s * w + .014, .635, o.wz[0] - R - .03, BLACK); const L = (z) => m.box(s * w - .01, .3, z - .006, s * w + .003, belt - .08, z + .006, [.02, .02, .02]); doorZ.forEach(L);
    slot(4); for (const z of doorZ.slice(1)) m.box(s * w - .01, belt - .17, z + .06, s * w + .02, belt - .135, z + .2, CHROME);
    slot(o.grand ? 4 : 0); m.box(s * (w + .01), belt + .02, cz - .3, s * (w + .15), belt + .13, cz - .22, o.grand ? CHROME : BLACK);
    if (o.stripe) { slot(0); m.box(s * w - .01, .66, b + .15, s * w + .006, .7, f - .15, [.9, .88, .82]); }
    if (band) { slot(7); m.box(s * w - .01, belt - .32, b + .12, s * w + .008, belt - .1, f - .12, band); }
  }
  if (band) { slot(7); m.box(-w * .93, belt - .3, f - .01, w * .93, belt - .1, f + .008, band); m.box(-w * .93, belt - .3, b - .008, w * .93, belt - .1, b + .01, band); }
  // nose
  const hy = o.hood[0] - .06, ly = Math.max(.5, hy - .19), lw = o.round ? .17 : o.stripe ? .3 : .26;
  slot(0); m.box(-w * .9, ly - .015, f - .01, w * .9, hy, f + .012, [.045, .045, .05]);
  slot(4); if (o.grand) { m.box(-.33, ly - .03, f, .33, hy + .07, f + .05, CHROME); slot(0); m.box(-.29, ly, f + .02, .29, hy + .035, f + .055, BLACK); slot(4); for (let x = -.26; x < .28; x += .065) m.box(x - .009, ly, f + .03, x + .009, hy + .035, f + .066, CHROME); } else { const n = o.stripe ? 2 : 4; for (let k = 0; k < n; k++) { const y = lerp(ly + .015, hy - .02, k / (n - 1)); m.box(-w * .9 + lw + .1, y - .007, f, w * .9 - lw - .1, y + .007, f + .025, CHROME); } m.box(-w * .91, hy - .004, f - .01, w * .91, hy + .014, f + .02, CHROME); }
  for (const s of [-1, 1]) {
    const x = s * (w * .9 - lw / 2 - .07), y = (ly + hy) / 2; slot(4);
    if (o.round) { m.tube([x, y, f], [x, y, f + .035], lw / 2 + .02, lw / 2 + .012, 12, CHROME); slot(0); m.tube([x, y, f + .03], [x, y, f + .045], lw / 2, lw / 2 * .8, 12, LAMP, 1); }
    else { m.box(x - lw / 2 - .012, ly - .005, f, x + lw / 2 + .012, hy - .005, f + .03, CHROME); slot(0); for (const q of o.grand ? [-1, 1] : [0]) m.box(x + q * lw / 4 - lw / (q ? 4.4 : 2), ly + .012, f + .02, x + q * lw / 4 + lw / (q ? 4.4 : 2), hy - .02, f + .04, LAMP, 0, 1); }
    slot(0); m.box(s * w * .9 - .045, ly, f - .05, s * w * .9 + .045, hy - .01, f + .02, AMBER, 0, .25);
  }
  // bumpers, plates, tail
  for (const [z, s] of [[f, 1], [b, -1]]) {
    const a = Math.min(z - s * .06, z + s * .13), e = Math.max(z - s * .06, z + s * .13); slot(o.stripe ? 0 : 4); const c = o.stripe ? [.1, .1, .11] : CHROME; m.box(-w - .02, .33, a, w + .02, .465, e, c); for (const k of [-1, 1]) m.box(k * (w + .005) - .025, .34, Math.min(z, z - s * .36), k * (w + .005) + .025, .455, Math.max(z, z - s * .36), c);
    slot(0); m.box(-w - .025, .375, a - .006, w + .025, .425, e + .006, BLACK); for (const k of [-.42, .42]) m.box(k - .04, .3, a - .02, k + .04, .5, e + .02, BLACK);
    const y = s > 0 ? .27 : .56, zz = z + s * (s > 0 ? .15 : .03), h = .13, q = .29; m.quad([-s * q, y, zz], [s * q, y, zz], [s * q, y + h, zz], [-s * q, y + h, zz], T.auto, W3, [0, s > 0 ? .25 : .5, 1, s > 0 ? .5 : .75], .25);
  }
  const ty = o.deck[0] - .1, tl = Math.max(.5, ty - .2);
  for (const s of [-1, 1]) { const x1 = w * .93, x0 = x1 - (o.panel || o.bands ? .13 : .42), hi = o.panel || o.bands ? tl + .32 : ty, B = (p, q, c, k, e) => { slot(k); m.box(Math.min(s * p, s * q), tl, b - .022, Math.max(s * p, s * q), hi, b + .01, c, 0, e); }; if (x1 - x0 > .2) { B(x0, x0 + .1, [.85, .85, .82], 0, 0); B(x0 + .1, x0 + .3, RED, 6, .8); B(x0 + .3, x1, AMBER, 0, .15); } else B(x0, x1, RED, 6, .8); }
  slot(0); m.box(-w * .62, ty + .035, b - .006, w * .62, ty + .043, b + .01, [.02, .02, .02]); m.tube([w * .55, .22, b + .2], [w * .55, .22, b - .1], .028, .028, 7, [.3, .3, .3]); m.box(w * .8, top(cz + .1) - .02, cz + .1, w * .8 + .012, top(cz + .1) + .72, cz + .112, [.4, .4, .4]);
  if (taxi) { slot(0); const y = yt + .05; m.box(-.27, y, -.36, .27, y + .16, -.24, [.95, .93, .85], 0, .8); for (const s of [1, -1]) m.quad([-s * .26, y + .01, -.3 + s * .065], [s * .26, y + .01, -.3 + s * .065], [s * .26, y + .15, -.3 + s * .065], [-s * .26, y + .15, -.3 + s * .065], T.auto, W3, [0, 0, 1, .25], 1); }
  if (o.bands) { slot(0); m.box(-.62, yt + .02, fr - .2, .62, yt + .24, fr - .06, [.95, .92, .8], 0, .8); }
  wheels(m, w, o.wz, r); return m;
}

export function busMesh() {
  const m = new Mesh(), w = 1.2, f = 4.8, b = -4.8, H = 4.25, PR = [.72, .07, .065], CR = [.93, .88, .74], slot = s => { m.ex = [0, 0, s]; }; slot(7);
  for (const s of [1, -1]) { const x = s * w; for (let i = 0; i < 2; i++) { const a = s > 0 ? [f - i * 4.8, f - (i + 1) * 4.8] : [b + i * 4.8, b + (i + 1) * 4.8]; m.quad([x, 1, a[0]], [x, 1, a[1]], [x, H, a[1]], [x, H, a[0]], T.busside, [.95, .13, .11], [0, 0, 1, .845]); } }
  for (const s of [1, -1]) { let z = b; for (const q of [-2.8, 3, null]) { const e = q === null ? f : q - .62; m.box(s * w - .03, .35, z, s * w + .012, 1.02, e, PR); if (q !== null) { m.box(s * w - .03, .98, q - .62, s * w + .012, 1.06, q + .62, PR); slot(0); m.box(s * (w - .3) - .02, .3, q - .6, s * (w - .3) + .02, 1, q + .6, [.02, .02, .02]); slot(7); z = q + .62; } } }
  m.box(-w + .01, 1, b, w - .01, H, f, PR); m.box(-w, .35, f - .3, w, 1.02, f, PR); m.box(-w, .35, b, w, 1.02, b + .3, PR);
  m.hexa(H, [-w, w, b, f], H + .14, [-w + .16, w - .16, b + .16, f - .16], CR); for (const y of [2.28, 3.92]) m.box(-w - .02, y, b - .02, w + .02, y + .1, f + .02, CR);
  slot(3); for (const [y0, y1] of [[1.32, 2.2], [2.72, 3.6]]) for (const s of [-1, 1]) m.box(s * .58 - .54, y0, f, s * .58 + .54, y1, f + .025, GLASS); m.box(-w * .7, 2.75, b - .03, w * .7, 3.5, b, GLASS);
  slot(0); m.quad([-.78, 2.38, f + .03], [.78, 2.38, f + .03], [.78, 2.68, f + .03], [-.78, 2.68, f + .03], T.auto, W3, [0, .75, 1, 1], 1); m.box(-.5, .62, f, .5, 1.12, f + .03, BLACK); slot(4); for (let k = 0; k < 6; k++) m.box(-.48, .66 + k * .08, f + .02, .48, .68 + k * .08, f + .045, CHROME);
  for (const s of [-1, 1]) { slot(4); m.tube([s * .82, .86, f], [s * .82, .86, f + .05], .17, .16, 12, CHROME); slot(0); m.tube([s * .82, .86, f + .04], [s * .82, .86, f + .06], .14, .11, 12, LAMP, 1); m.box(s * 1.05 - .05, .8, f, s * 1.05 + .05, .92, f + .03, AMBER, 0, .3); slot(6); m.box(s * 1.02 - .09, .8, b - .03, s * 1.02 + .09, 1.1, b, RED, 0, .8); slot(0); m.box(s * (w + .02), 2, f - .02, s * (w + .28), 2.05, f + .1, BLACK); m.box(s * (w + .2), 1.62, f + .06, s * (w + .36), 2.05, f + .12, BLACK); }
  slot(0); for (const [z, s] of [[f + .035, 1], [b - .035, -1]]) m.quad([-s * .32, .42, z], [s * .32, .42, z], [s * .32, .56, z], [-s * .32, .56, z], T.auto, W3, [0, s > 0 ? .25 : .5, 1, s > 0 ? .5 : .75], .25);
  wheels(m, w + .02, [3, -2.8], .5); return m;
}

export function truckMesh(rand) {
  const m = new Mesh(), w = 1.02, slot = s => { m.ex = [0, 0, s]; }; slot(1);
  m.box(-w, .72, 1.45, w, 1.36, 3, W3); m.box(-w, .42, 2.62, w, .74, 3, W3); m.hexa(1.36, [-w, w, 1.45, 3], 2.16, [-w * .9, w * .9, 1.5, 2.55], W3);
  slot(3); m.hexa(1.4, [-w * .86, w * .86, 2.7, 2.99], 2.06, [-w * .8, w * .8, 2.4, 2.64], GLASS); for (const s of [-1, 1]) m.quad([s * (w + .004), 1.4, 2.7], [s * (w + .004), 1.4, 1.7], [s * (w * .905 + .012), 2.06, 1.7], [s * (w * .905 + .012), 2.06, 2.42], 0, GLASS);
  slot(0); m.box(-.62, .82, 3, .62, 1.2, 3.02, BLACK); m.box(-w * .8, .5, -3, w * .8, .7, 2.6, [.08, .08, .08]); m.box(-w, .78, -3, w, .9, 1.38, [.4, .33, .24]); slot(4); for (let k = 0; k < 4; k++) m.box(-.6, .86 + k * .09, 3.01, .6, .88 + k * .09, 3.035, CHROME); m.box(-w - .02, .4, 2.98, w + .02, .56, 3.12, CHROME);
  for (const s of [-1, 1]) { slot(0); m.box(s * w - .04, .9, -3, s * w + .04, 1.4, 1.38, [.5, .36, .22]); for (let z = -2.8; z < 1.4; z += 1.3) m.box(s * w - .06, .8, z, s * w + .06, 1.5, z + .08, [.25, .2, .16]); slot(4); m.tube([s * .8, 1.02, 3], [s * .8, 1.02, 3.05], .14, .13, 12, CHROME); slot(0); m.tube([s * .8, 1.02, 3.04], [s * .8, 1.02, 3.06], .115, .09, 12, LAMP, 1); m.box(s * .97 - .04, .95, 2.98, s * .97 + .04, 1.1, 3.03, AMBER, 0, .3); slot(6); m.box(s * .85 - .1, .62, -3.05, s * .85 + .1, .76, -3, RED, 0, .8); slot(0); m.box(s * (w + .02), 1.55, 2.6, s * (w + .2), 1.95, 2.66, BLACK); }
  for (let i = 0; i < 11; i++) { const x = rand(-.95, .3), z = rand(-2.9, .6), c = [[.6, .45, .28], [.68, .58, .4], [.32, .42, .36], [.7, .66, .58]][i % 4]; m.box(x, .9, z, x + .62, rand(1.35, 2.1), z + .7, c, T.cloth); }
  wheels(m, w, [2.12, -1.8], .42); return m;
}

// What the driver sees. Built around the eye point so it fits every vehicle.
export function cockpitMesh(o) {
  const m = new Mesh(), slot = s => { m.ex = [0, 0, s]; }, { w, belt, cz, yt } = o, [ex, , ez] = o.eye, V = [.17, .12, .09], V2 = [.23, .165, .12], iw = w - .06, dz = Math.max(cz - .42, ez + .56), top = belt - .02; slot(0);
  m.hexa(.45, [-iw, iw, dz + .08, cz], top - .02, [-iw, iw, dz, cz], V, T.cloth); m.box(-iw, top - .02, dz - .01, iw, top, cz, V2); m.box(-iw, top - .11, dz - .015, iw, top - .095, dz, [.6, .42, .24]);
  m.hexa(top, [ex - .24, ex + .24, dz - .05, dz + .2], top + .1, [ex - .21, ex + .21, dz - .07, dz + .16], V); // binnacle
  m.quad([ex + .2, top - .07, dz - .075], [ex - .2, top - .07, dz - .075], [ex - .2, top + .085, dz - .075], [ex + .2, top + .085, dz - .075], T.dash, W3, [0, 0, 1, 1], .6);
  m.box(.02, top - .3, dz - .03, .3, top - .13, dz + .02, BLACK); m.box(.05, top - .22, dz - .035, .27, top - .17, dz - .02, [.5, .75, .45], 0, .6); for (const x of [.045, .275]) m.tube([x, top - .26, dz - .06], [x, top - .26, dz - .02], .018, .018, 8, CHROME);
  m.limb([ex + .02, .4, dz + .1], [ex, top - .12, dz - .1], .035, .03, BLACK);
  const xt = w * .77, zt = o.zt[1]; for (const s of [-1, 1]) { m.limb([s * (w - .05), top, cz - .02], [s * xt, yt, zt], .035, .03, V, 6); m.box(s * w - .05, .3, ez - .9, s * w + .02, top + .01, cz - .02, V, T.cloth); m.box(s * w - .1, top - .28, ez - .4, s * w - .02, top - .22, ez + .3, V2); slot(0); }
  m.box(-xt - .02, yt - .03, Math.min(ez, zt - .3), xt + .02, yt + .02, zt + .02, [.55, .5, .42]); { const t = Math.min(.75, Math.max(.2, (ez + .52 - zt) / (cz - zt))), z = lerp(zt, cz, t) - .05, y = lerp(yt, belt, t) - .005; m.box(-.1, y - .055, z, .1, y, z + .02, BLACK); slot(4); m.box(-.093, y - .05, z - .004, .093, y - .005, z, [.4, .44, .48]); slot(0); m.limb([0, y - .02, z + .02], [0, y + .01, z + .055], .008, .008, BLACK, 5); } // mirror on the windscreen
  if (o.hood) { slot(1); const n = 5, y = z => lerp(o.hood[1], o.hood[0], (z - cz) / (o.f - cz)), k = w * .925; for (let i = 0; i < n; i++) { const a = lerp(cz, o.f, i / n), e = lerp(cz, o.f, (i + 1) / n); for (const [x0, x1, h0, h1] of [[-k, -k * .55, 0, .018], [-k * .55, k * .55, .018, .018], [k * .55, k, .018, 0]]) m.quad([x0, y(e) + h0, e], [x1, y(e) + h1, e], [x1, y(a) + h1, a], [x0, y(a) + h0, a], 0, W3); } }
  slot(0); for (const x of [-.42, .1]) m.box(x, belt, cz + .01, x + .44, belt + .015, cz + .03, BLACK);
  return m;
}
export function steeringMesh(big = 1) { const m = new Mesh(), r = .185 * big, P = k => [Math.cos(k / 16 * Math.PI * 2) * r, Math.sin(k / 16 * Math.PI * 2) * r, 0], c = [.06, .05, .05]; for (let k = 0; k < 16; k++) m.limb(P(k), P(k + 1), .014, .014, c, 6); for (const k of [0, 8, 12]) m.limb([0, 0, .02], P(k), .016, .011, [.3, .3, .31], 5); m.ball(0, 0, .01, .055, .045, .03, c, 8, 5); return m; }
export function needleMesh() { const m = new Mesh(); m.quad([-.004, -.012, 0], [.004, -.012, 0], [.002, .052, 0], [-.002, .052, 0], 0, [1, .3, .08], undefined, 1); return m; }
