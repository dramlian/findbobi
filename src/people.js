// Pedestrian models. Every body is lofted from rings and wrapped with the painted atlas layers pFace, pTopA, pTopB and pLimb.
// mesh.ex = [limb swing, pivot height, tint slot]; a negative em is the knee / elbow bend weight (see WORLD_VS).
import { Mesh } from './gl.js';
import { T } from './textures.js';
import { HER } from './story/looks.js';
const WHITE = [1, 1, 1], IN = .004;
const cell = (layer, i, nx, ny) => { const x = i % nx, y = i / nx | 0; return { layer, r: [x / nx + IN, y / ny + IN, (x + 1) / nx - IN, (y + 1) / ny - IN] }; };
const limbCell = i => cell(T.pLimb, i, 4, 4), topCell = i => cell(i < 4 ? T.pTopA : T.pTopB, i % 4, 2, 2), faceCell = i => cell(T.pFace, i, 4, 3);
export const VARIANTS = 4;
// limb atlas cells
const TROUSER = 0, DENIM = 1, PLEAT = 2, SLEEVE = 3, SKIN = 4, HAIR = 5, SHOE = 6, STRAW = 7, BROLLY = 8, BAG = 9, SLIP = 10, SLEEVE_STRIPE = 11, SLEEVE_CHECK = 12, CURL = 13, HAND = 14, SLEEVE_PRINT = 15;

// Loft through rings [x, y, z, ra, rb, em, shade], listed bottom to top. u = .5 faces forward, v runs top to bottom.
function loft(m, path, n, tex, col, { up = false, floor = -9, proj = null } = {}) {
  const base = m.n, k = path.length, L = [0], [u0, v0, u1, v1] = tex.r;
  for (let i = 1; i < k; i++) { const p = path[i], q = path[i - 1]; L.push(L[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2], (p[3] - q[3]) * .8)); }
  path.forEach((p, i) => {
    const q = path[Math.max(0, i - 1)], r = path[Math.min(k - 1, i + 1)], c = p[6] ?? 1; let d = [r[0] - q[0], r[1] - q[1], r[2] - q[2]]; const l = Math.hypot(...d) || 1; d = up ? [0, 1, 0] : d.map(v => v / l);
    const o = Math.abs(d[0]) > .92 ? [0, 0, 1] : [1, 0, 0], w = o[0] * d[0] + o[2] * d[2]; let a = [o[0] - d[0] * w, -d[1] * w, o[2] - d[2] * w]; const al = Math.hypot(...a); a = a.map(v => v / al);
    const b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], sl = Math.max(-3, Math.min(3, (r[3] + r[4] - q[3] - q[4]) / 2 / l));
    for (let j = 0; j <= n; j++) {
      const t = (j / n + .25) * Math.PI * 2, C = Math.cos(t), N = Math.sin(t), P = [0, 1, 2].map(e => p[e] + a[e] * C * p[3] + b[e] * N * p[4]); P[1] = Math.max(floor, P[1]);
      const mr = Math.max(p[3], p[4], .001); let nr = [0, 1, 2].map(e => a[e] * C * p[4] / mr + b[e] * N * p[3] / mr); const nl = Math.hypot(...nr) || 1; nr = nr.map((v, e) => v / nl - d[e] * sl); const nn = Math.hypot(...nr) || 1;
      const uv = proj ? proj(P) : [u0 + (u1 - u0) * j / n, v1 + (v0 - v1) * L[i] / L[k - 1]];
      m.vert(P, nr[0] / nn, nr[1] / nn, nr[2] / nn, uv[0], uv[1], tex.layer, [col[0] * c, col[1] * c, col[2] * c], p[5] || 0);
    }
  });
  for (let i = 0; i < k - 1; i++) for (let j = 0; j < n; j++) { const e = base + i * (n + 1) + j, f = e + n + 1; m.ix.push(e, e + 1, f + 1, e, f + 1, f); }
}

// head profile relative to the head centre: [dy, z, rx, rz]
const HEAD = [[-.11, .034, .014, .014], [-.1, .028, .032, .038], [-.074, .017, .052, .063], [-.036, .008, .068, .081], [.008, .004, .076, .09], [.05, 0, .078, .091], [.085, -.003, .064, .074], [.108, -.004, .036, .042], [.118, -.004, .004, .004]];
const headAt = dy => { if (dy <= HEAD[2][0]) return HEAD[2]; for (let i = 3; i < HEAD.length; i++) if (dy <= HEAD[i][0]) { const a = HEAD[i - 1], b = HEAD[i], t = (dy - a[0]) / (b[0] - a[0]); return a.map((v, e) => v + (b[e] - v) * t); } return HEAD[HEAD.length - 1]; };

// Hair is one shell from an uneven hairline (edge) up to the crown. f = 1 at the forehead, 0 at the ears, -1 at the nape.
function hair(m, h, style, col, jag) {
  const S = { short: { front: .062, side: .004, back: -.062, th: .011 }, part: { front: .054, side: -.012, back: -.066, th: .016 }, thick: { front: .044, side: -.03, back: -.085, th: .021 }, thin: { front: .088, side: .0, back: -.06, th: .006 }, long: { front: .058, side: -.13, back: -.33, th: .016 }, bob: { front: .034, side: -.095, back: -.105, th: .022 }, perm: { front: .056, side: -.1, back: -.14, th: .034 }, tied: { front: .06, side: .0, back: -.05, th: .01 }, wavy: { front: .06, side: -.27, back: -.37, th: .025 } }[style];
  const wavy = style === 'wavy', n = wavy ? 24 : 12, rows = wavy ? 14 : style === 'long' ? 6 : 4, tex = limbCell(style === 'perm' ? CURL : HAIR), [u0, v0, u1, v1] = tex.r, base = m.n;
  for (let j = 0; j <= n; j++) {
    const t = (j / n + .25) * Math.PI * 2, C = Math.cos(t), N = Math.sin(t), f = -N; // f: +1 front
    const mix = f > 0 ? S.side + (S.front - S.side) * Math.min(1, Math.max(0, f - .42) * 2.6) : S.side + (S.back - S.side) * Math.min(1, -f * 1.5);
    const edge = mix + (f > .3 ? (style === 'part' ? C * .014 : 0) : 0) + jag[j % n % 12] * (wavy ? .02 : .007);
    for (let i = 0; i <= rows; i++) {
      const g = i / rows, dy = edge + (.118 - edge) * (1 - (1 - g) ** 1.45), H = headAt(dy), low = Math.min(1, Math.max(0, (-.06 - dy) / .25)), thick = S.th * (i === 0 ? (wavy || style === 'long' || style === 'perm' || style === 'bob' ? .8 : .25) : 1);
      let x = C * (H[2] + thick) * (1 - low * .12), z = H[1] - N * (H[3] + thick) * (1 - low * .45) - low * .055 - (dy < -.05 ? .012 : 0); if (wavy) { const a = .011 * Math.min(1, Math.max(0, (.05 - dy) / .12)), q = 1 + .09 * Math.sin(j / n * Math.PI * 18) * Math.min(1, low * 3); x = x * (1 + low * 1.35) * q + Math.sin(dy * 42 + t * 3) * a; z = z * q - low * .035 + Math.cos(dy * 38 + t * 5) * a; }
      const y = h + dy + S.th * .8 * g, nl = Math.hypot(C, N, g) || 1;
      m.vert([x, y, z], C / nl, g * g * 1.1 / nl, -N / nl, u0 + (u1 - u0) * j / n, v1 + (v0 - v1) * g, tex.layer, col.map(c => c * (.72 + .4 * g)), 0);
    }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < rows; i++) { const e = base + j * (rows + 1) + i, f = e + rows + 1; m.ix.push(e, f, f + 1, e, f + 1, e + 1); }
  // the shell ends in a ring as wide as the hair is thick: close it, or the scalp shows from above
  const top = headAt(.118), c = m.n; m.vert([0, h + .118 + S.th * 1.05, top[1]], 0, 1, 0, (u0 + u1) / 2, v0, tex.layer, col.map(c => c * 1.12), 0);
  for (let j = 0; j < n; j++) m.ix.push(base + j * (rows + 1) + rows, base + (j + 1) * (rows + 1) + rows, c);
}

// 0 man, shirt  1 woman, long hair, bag  2 woman, ponytail, skirt  3 man, white singlet  4 conical hat  5 umbrella. v = 0..3 changes face, hair, clothes and build.
const LOOK = [
  [{ face: 0, hair: 'part', top: 2, arm: SLEEVE, tuck: 1 }, { face: 1, hair: 'thick', top: 1, arm: SLEEVE_STRIPE, leg: DENIM, flare: 1 }, { face: 2, hair: 'thin', grey: 1, top: 2, arm: SLEEVE, long: 1, tuck: 1, bw: 1.07, belly: .03 }, { face: 3, hair: 'short', top: 3, arm: SLEEVE_CHECK, long: 1, leg: DENIM, bw: .95 }],
  [{ face: 6, hair: 'long', top: 5, arm: SLEEVE }, { face: 7, hair: 'bob', top: 6, arm: SLEEVE_PRINT, flare: 1 }, { face: 8, hair: 'perm', top: 7, arm: SLEEVE, long: 1, bw: 1.08 }, { face: 9, hair: 'long', top: 0, arm: SLEEVE, leg: DENIM, flare: 1, bw: .96 }],
  [{ face: 9, hair: 'tied', top: 5, arm: SLEEVE }, { face: 6, hair: 'tied', top: 0, arm: SLEEVE }, { face: 10, hair: 'tied', top: 6, arm: SLEEVE_PRINT, bw: .96 }, { face: 7, hair: 'tied', top: 7, arm: SLEEVE, long: 1 }],
  [{ face: 4, hair: 'short', top: 4 }, { face: 5, hair: 'thin', grey: 1, top: 4, bw: 1.06, belly: .045 }, { face: 1, hair: 'thick', top: 4, leg: DENIM, bw: .97 }, { face: 2, hair: 'short', grey: .6, top: 4, bw: 1.1, belly: .03 }],
  [{ face: 5, hair: 'thin', grey: 1, top: 2, arm: SLEEVE, long: 1 }, { face: 11, f: 1, hair: 'tied', grey: 1, top: 6, arm: SLEEVE_PRINT, long: 1 }, { face: 4, hair: 'short', top: 0, arm: SLEEVE }, { face: 11, f: 1, hair: 'bob', grey: .7, top: 5, arm: SLEEVE, long: 1, bw: 1.05 }],
  [{ face: 8, hair: 'perm', top: 6, arm: SLEEVE_PRINT }, { face: 10, hair: 'long', top: 5, arm: SLEEVE, long: 1 }, { face: 11, hair: 'perm', grey: 1, top: 7, arm: SLEEVE, long: 1, bw: 1.08 }, { face: 9, hair: 'bob', top: 0, arm: SLEEVE }]
];
const TONE = [1, .95, 1.05, .9];

// The player: the girlfriend as she looks in the comic. Colours come from story/looks.js; top and trousers are tinted when drawn.
const HERO = { face: 7, hair: 'wavy', top: 0, arm: SLEEVE, long: 1, leg: DENIM, bw: .95, her: HER };
export const heroMesh = reach => pedMesh(1, false, 0, reach ? { ...HERO, reach } : HERO); // reach: her left arm raised, see eat.js
export const monkMesh = () => pedMesh(0, false, 0, { face: 2, hair: 'thin', top: 0, arm: SLEEVE, long: 1, monk: true, belly: .02 });

export function pedMesh(kind, sit = false, v = 0, o = LOOK[kind][v], wave = false) { // wave: standing with both arms up
  const m = new Mesh(), F = o.f || kind === 1 || kind === 2 || kind === 5, vest = kind === 3, skirt = kind === 2, tone = vest ? 1 : TONE[(v + kind) % 4], SK = o.her ? o.her.skin : (F ? [.95, .72, .55] : [.87, .63, .46]).map(c => c * tone);
  const g = o.grey || 0, HC = o.her ? o.her.hairC.map(c => c * 1.15) : (v === 3 && !g ? [.13, .085, .06] : [.095, .08, .078]).map((c, i) => c + ([.52, .51, .5][i] - c) * g), D = sit ? -.4 : 0, hip = .92 + D, w = (F ? .9 : 1.04) * (o.bw || 1), E = (x = 0, y = 0, z = 0) => { m.ex = [x, y, z]; };
  const jag = Array.from({ length: 12 }, (_, i) => Math.sin(i * 7.3 + v * 2.1 + kind) * (v % 2 ? 1 : .5));
  const legC = limbCell(skirt ? SKIN : o.leg ?? TROUSER), legK = skirt ? SK : WHITE, thin = skirt ? .74 : 1, fl = o.flare ? 1.28 : 1, shoeC = o.her ? o.her.shoes : skirt || F ? [.3, .13, .11] : vest || kind === 4 ? [.3, .36, .42] : v % 2 ? [.85, .83, .78] : [.2, .14, .11], q = F ? .94 : 1;

  for (const s of [-1, 1]) {
    const x = s * .092 * q;
    // leg and shoe
    const step = sit || wave ? 0 : skirt ? s * .68 : s; E(step, hip, skirt ? 0 : 2); // a skirt shortens the stride
    if (sit) loft(m, [[x * 1.4, .07, .4, .062 * thin * fl, .066 * thin * fl, 0, .8], [x * 1.45, .3, .425, .06 * thin, .066 * thin], [x * 1.5, .475, .42, .068 * thin, .068 * thin], [x * 1.45, .515, .32, .08 * thin, .072], [x * 1.1, .53, .06, .098, .085, 0, .8]], 8, legC, legK);
    else loft(m, [[x, .06, -.008, .063 * thin * fl, .072 * thin * fl, -1, .78], [x, .29, -.012, .058 * (skirt ? .92 : fl > 1 ? .95 : 1), .066 * (skirt ? .9 : 1), -1, .95], [x, .5, .006, .062 * thin, .066 * thin, -.5], ...(skirt ? [[x, .63, .004, .06, .062, 0, .7]] : [[x, .7, .006, .075 * q, .082 * q, 0], [x * .9, .92, 0, .076 * q, .092 * q, 0, .8]])], 8, legC, legK);
    E(step, hip, 0);
    { const X = sit ? x * 1.4 : x, Z = sit ? .405 : 0, b = sit ? 0 : -1, k = F ? .9 : 1; loft(m, [[X, .04, Z - .088, .014, .02, b, .8], [X, .045, Z - .066, .037 * k, .05, b, .9], [X, .044, Z + .03, .041 * k, .052, b], [X, .03, Z + .11, .047 * k, .032, b], [X, .022, Z + .172 * k, .02, .014, b, .85]], 6, limbCell(!o.her && (vest || F) ? SLIP : SHOE), shoeC, { floor: 0 }); }

    // arm: t = 0 shoulder, 1 elbow, 2 wrist
    const up = s > 0 && o.reach, hold = kind === 5 && s > 0 && !sit, sw = wave ? s * .25 : sit || hold || up ? 0 : -s * .75, y = 1.382 + D, S = [s * (F ? .178 : .186) * w, y, 0], L = up ? up.L : wave ? [s * .28, 1.6, .02] : sit ? [s * .27, 1.13 + D, .1] : hold ? [s * .25, 1.15, .1] : [s * .238 * w, 1.13, -.018], W = up ? up.W : wave ? [s * .2, 1.85, .05] : sit ? [s * .15, 1.18 + D, .33] : hold ? [s * .205, 1.28, .235] : [s * .248 * w, .895, .035];
    const A = (t, r, sh = 1) => { const a = t < 1 ? S : L, b = t < 1 ? L : W, f = t < 1 ? t : t - 1, e = sw && !wave ? -Math.max(0, Math.min(1, (t - .8) / .4)) : 0; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, r, r * 1.08, e, sh]; };
    const cap = [S[0] * .62, y + .03, 0, .022, .034, 0, 1], k = F ? .86 : 1;
    if (vest) { E(sw, y, 0); loft(m, [A(2, .025), A(1.55, .037), A(1, .039, .92), A(.55, .049), A(.2, .058), A(.0, .046), cap], 7, limbCell(SKIN), SK); }
    else if (o.long) { E(sw, y, 1); loft(m, [A(1.96, .036 * k, .8), A(1.55, .043 * k), A(1, .046 * k, .88), A(.5, .055 * k), A(.2, .06 * k), A(.0, .047 * k), cap], 7, limbCell(o.arm), WHITE); }
    else { E(sw, y, 0); loft(m, [A(2, .025 * k), A(1.6, .037 * k), A(1, .037 * k, .94), A(.5, .042 * k, .7)], 7, limbCell(SKIN), SK); E(sw, y, 1); loft(m, [A(.72, .06 * k, .84), A(.4, .06 * k), A(.2, .06 * k), A(.0, .047 * k), cap], 7, limbCell(o.arm), WHITE); }
    E(sw, y, 0); const e = sw && !wave ? -1 : 0, fwd = up ? up.f : wave ? [0, .99, .12] : sit ? [0, .1, .99] : hold ? [-.1, .55, .8] : [0, -.985, .17], H = (d, r1, r2, dx = 0) => [W[0] + fwd[0] * d + dx, W[1] + fwd[1] * d, W[2] + fwd[2] * d, r1, r2, e];
    loft(m, [H(.165, .006, .011), H(.125, .012, .027), H(.065, .015, .037), H(-.006, .021 * k, .024 * k)], 6, limbCell(HAND), SK);
    { const p = H(.03, 0, 0), r = H(.09, 0, 0), z = sit || hold ? 0 : .034, u = sit || hold ? .034 : 0; loft(m, [[r[0] - s * .008, r[1] + u, r[2] + z + .008, .005, .006, e], [p[0], p[1] + u * .5, p[2] + z * .55, .012, .014, e]], 4, limbCell(HAND), SK); }
  }

  // hips, skirt
  E(0, 0, 2); const pel = (F ? .152 : .15) * (o.tuck || skirt ? 1 : .96), bel = o.belly || 0, seat = o.tuck ? 1.06 : .86;
  if (skirt && !sit) loft(m, [[0, .55, .005, .222, .222, 0, .82], [0, .74, .002, .188, .172], [0, .9, 0, .152, .112], [0, 1.0, 0, .124, .09, 0, .9]], 14, limbCell(PLEAT), WHITE, { up: true });
  else { loft(m, [[0, hip - .13, 0, .07, .075, 0, .7], [0, hip - .05, -.004, pel, .108, 0, .9], [0, hip + .04, 0, pel * seat, .104 * seat + bel * .6], [0, hip + .09, 0, (F ? .13 : .148) * seat * w, .096 * seat + bel * .8]], 10, limbCell(o.leg ?? TROUSER), WHITE, { up: true }); if (skirt) loft(m, [[0, .5, .4, .165, .085, 0, .85], [0, .52, .2, .168, .1], [0, .53, 0, .16, .108]], 6, limbCell(PLEAT), WHITE); }

  // torso
  E(0, 0, vest ? 0 : 1); const hem = o.tuck || skirt ? .97 : .855, bz = F ? .014 : .004;
  loft(m, (F ? [[hem, hem < .9 ? .17 : .125, hem < .9 ? .124 : .09, .84], [1.01, .132, .1, .95], [1.1, .13, .094], [1.23, .15, .114], [1.35, .16, .096], [1.42, .115, .074], [1.462, .052, .05, .85]] : [[hem, hem < .9 ? .17 : .15, hem < .9 ? .124 : .1, .84], [1.0, .158, .114, .95], [1.13, .16, .11], [1.27, .184, .118], [1.365, .186, .102], [1.425, .125, .078], [1.465, .056, .054, .85]]).map(([y, a, b, c], i) => [0, y + D, i > 1 && i < 5 ? bz : bel * (i < 3 ? .8 : 0), a * w / (F ? .9 : 1.04), b + (i < 3 ? bel : i === 3 ? bel * .4 : 0), 0, c]), 12, topCell(o.top), WHITE, { up: true });

  // neck, head
  E(); const h = 1.622 + D, C = faceCell(o.face), [u0, v0, u1, v1] = C.r, k = F ? .965 : 1, proj = P => [u0 + (u1 - u0) * Math.max(0, Math.min(1, .5 + P[0] / .17)), v0 + (v1 - v0) * Math.max(0, Math.min(1, (h + .12 - P[1]) / .235))];
  loft(m, [[0, 1.41 + D, -.006, .052, .05, 0, .8], [0, 1.555 + D, .0, .044 * k, .048 * k, 0, .8]], 8, limbCell(SKIN), SK, { up: true });
  loft(m, HEAD.slice(0, 7).map(([dy, z, a, b]) => [0, h + dy, z, a * k, b, 0, 1]), 12, C, SK.map(c => c * 1.1), { up: true, proj });
  { const n = [[0, h + .014, .092], [0, h - .031, .112], [-.0145, h - .037, .084], [.0145, h - .037, .084]], f = (a, b, c, nx, ny, nz) => { const i = m.n; for (const p of [a, b, c]) { const t = proj(p); m.vert(p, nx, ny, nz, t[0], t[1], C.layer, SK.map(c => c * 1.1), 0); } m.ix.push(i, i + 1, i + 2); }; f(n[0], n[2], n[1], -.45, .15, .88); f(n[0], n[1], n[3], .45, .15, .88); f(n[2], n[3], n[1], 0, -.8, .6); }
  if (!['long', 'bob', 'perm', 'wavy'].includes(o.hair)) for (const s of [-1, 1]) loft(m, [[s * .073 * k, h - .03, .006, .003, .006], [s * .081 * k, h - .008, .004, .007, .013], [s * .085 * k, h + .014, 0, .008, .016], [s * .078 * k, h + .03, .002, .003, .006]], 5, limbCell(SKIN), SK.map(c => c * .93));
  if (o.monk) { // shaved head, a long robe, a red shawl over one shoulder and prayer beads
    loft(m, HEAD.slice(5).map(([dy, z, a, b]) => [0, h + dy, z, a * 1.01, b * 1.01, 0, 1]), 14, limbCell(SKIN), SK.map(c => c * 1.12), { up: true });
    E(0, 0, 1); loft(m, [[0, .05, .01, .25, .22, 0, .8], [0, .4, .005, .215, .18, 0, .92], [0, .8, 0, .185, .15], [0, 1.02, 0, .172, .132]], 16, limbCell(SLEEVE), WHITE, { up: true }); E();
    loft(m, [[-.17, .98, .02, .06, .15, 0, .8], [-.07, 1.13, .02, .11, .155], [.05, 1.28, .02, .13, .15], [.15, 1.41, .01, .07, .11]], 12, limbCell(SLEEVE), [.62, .14, .1]);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; m.ball(Math.sin(a) * .1, 1.29 + Math.cos(a) * .15, .165 - Math.cos(a) * .045, .016, .016, .016, [.36, .17, .08], 6, 5); }
  } else hair(m, h, o.hair, HC, jag);
  if (kind === 2) { const t = limbCell(HAIR); loft(m, [[0, h - .27, -.135, .006, .006], [0, h - .15, -.165, .036, .03], [0, h - .02, -.16, .044, .036], [0, h + .045, -.125, .026, .026], [0, h + .05, -.09, .03, .03]], 7, t, HC); m.box(-.024, h + .032, -.142, .024, h + .062, -.112, [[.3, .4, .75], [.75, .2, .25], [.9, .85, .7], [.2, .5, .4]][v]); }

  if (o.her) { // scarf: a loose ring and one end hanging in front
    const S = o.her.scarf, t = limbCell(SLEEVE); loft(m, [[0, 1.4, .012, .1, .088, 0, .7], [0, 1.425, .014, .115, .102], [0, 1.465, .008, .098, .092], [0, 1.49, .002, .07, .068, 0, .75]], 14, t, S, { up: true });
    loft(m, [[.06, 1.13, .125, .034, .008, 0, .8], [.058, 1.25, .132, .034, .012], [.05, 1.36, .122, .03, .014], [.04, 1.44, .1, .024, .014]], 8, t, S);
  }
  // things carried
  if (!o.her && (kind === 1 || kind === 2) && !sit) { const c = kind === 1 ? [.8, .7, .54] : [.4, .27, .2], t = limbCell(BAG); m.ex = [0, 0, 0]; const q = [[.215, .83, .13], [.215, .83, -.12], [.215, 1.02, -.1], [.215, 1.02, .11]], r = q.map(p => [p[0] + .075, p[1], p[2]]); const face = (a, b, c2, d) => m.quad(a, b, c2, d, t.layer, c, t.r); face(r[0], r[1], r[2], r[3]); face(q[1], q[0], q[3], q[2]); face(q[0], r[0], r[3], q[3]); face(r[1], q[1], q[2], r[2]); face(q[3], r[3], r[2], q[2]); for (const z of [-.08, .09]) m.quad([.25, 1.01, z], [.25, 1.01, z + .018], [.12, 1.462, .02], [.12, 1.462, 0], t.layer, c, [t.r[0], t.r[1], t.r[0] + .02, t.r[3]]); }
  if (kind === 4) loft(m, [[0, h + .03, 0, .29, .29, 0, .85], [0, h + .125, 0, .15, .15], [0, h + .215, 0, .006, .006, 0, 1.1]], 12, limbCell(STRAW), [.9, .76, .48], { up: true });
  if (kind === 5 && !sit) { m.box(.195, 1.24, .255, .213, 2.16, .273, [.42, .38, .34]); E(0, 0, 1); loft(m, [[.15, 1.94, .15, .66, .66, 0, .85], [.15, 2.09, .15, .44, .44], [.15, 2.18, .15, .02, .02, 0, 1.1]], 8, limbCell(BROLLY), WHITE, { up: true }); }
  return m;
}
