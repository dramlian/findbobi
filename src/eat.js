// Eating and drinking: she turns to the camera, lifts the thing to her mouth or up to Bobi on her shoulder, and it gets smaller with every bite.
// The raised arm is a row of ready-made figures, STEPS of them per move; the thing in her hand is a mesh of its own.
import { heroMesh } from './people.js';
import { newMesh } from './story/figures.js';
const STEPS = 12, S = [.158, 1.382, 0], UPPER = .26, LOWER = .245;
// where the wrist is and where the fingers point: arm down, in front of the chest, at her mouth, at Bobi's mouth
const REST = [[.223, .895, .035], [0, -.985, .17]], HOLD = [[.15, 1.17, .27], [-.72, .2, .66]], MOUTH = [[.115, 1.495, .21], [-.86, .42, .1]], CAT = [[-.02, 1.585, .265], [-.78, .4, -.1]];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), len = v => Math.hypot(...v), norm = v => { const l = len(v) || 1; return v.map(x => x / l); }, sub = (a, b) => a.map((v, i) => v - b[i]), soft = t => t * t * (3 - 2 * t);
// at: 0 arm down, 1 in front of the chest, 2 at the mouth, or at Bobi's when `cat`
export function reach(at, cat) {
  const [a, b] = at < 1 ? [REST, HOLD] : [HOLD, cat ? CAT : MOUTH], t = at < 1 ? at : at - 1; let W = mix(a[0], b[0], t); const f = norm(mix(a[1], b[1], t)); if (at < 1) W[2] += Math.sin(t * Math.PI) * .06;
  let d = sub(W, S), l = len(d); const far = UPPER + LOWER - .004; if (l > far) { d = d.map(v => v * far / l); l = far; W = S.map((v, i) => v + d[i]); }
  const n = norm(d), k = (UPPER ** 2 - LOWER ** 2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, UPPER ** 2 - k * k)), hint = [.55, -.8, -.35], q = hint[0] * n[0] + hint[1] * n[1] + hint[2] * n[2], side = norm(hint.map((v, i) => v - n[i] * q)); // the elbow points down and out
  return { W, f, L: S.map((v, i) => v + n[i] * k + side[i] * h) };
}
const PALM = .105, palm = r => r.W.map((v, i) => v + r.f[i] * PALM);

// things, each around the point where the fingers hold it
const thing = f => { const m = newMesh(); f(m); return m; };
const CRUST = [.86, .6, .28], CUSTARD = [1, .8, .22], FISH = [.95, .66, .3], TEAC = [.74, .5, .32], CHINA = [.95, .94, .88];
const tart = (m, bites) => { // a wedge of the circle is missing after each bite, on the side towards the mouth
  const N = 20, gone = [0, .5, .72][bites] * N, r = .042, P = i => { const a = Math.PI * 2 * i / N; return [-Math.cos(a), Math.sin(a)]; };
  for (let i = Math.round(gone / 2); i < N - Math.round(gone / 2); i++) { const [x0, z0] = P(i), [x1, z1] = P(i + 1), w = (x, y, z, c) => m.vert([x, y, z], 0, 1, 0, 0, 0, 0, c, 0), fan = (y, k, c, flip) => { const b = m.n; w(0, y, 0, c); w(x0 * k, y, z0 * k, c); w(x1 * k, y, z1 * k, c); m.ix.push(...(flip ? [b, b + 2, b + 1] : [b, b + 1, b + 2])); }; fan(.012, r, CUSTARD); fan(-.014, r * .8, CRUST, 1); m.limb([x0 * r, .012, z0 * r], [x1 * r, .012, z1 * r], .007, .007, CRUST, 5); m.limb([x0 * r * .9, -.003, z0 * r * .9], [x1 * r * .9, -.003, z1 * r * .9], .013, .013, CRUST, 5); }
  if (bites) for (const i of [Math.round(gone / 2), N - Math.round(gone / 2)]) { const [x, z] = P(i); m.limb([0, 0, 0], [x * r, 0, z * r], .011, .011, CUSTARD, 6); }
};
const tail = m => { m.limb([-.03, .012, .028], [.01, .012, .028], .016, .007, FISH, 7, .6); for (const s of [-1, 1]) m.limb([.005, .012, .028], [.036, .012 + s * .022, .028], .008, .004, FISH, 5); }; // held by the tail, in front of her fingers
const THINGS = {
  tea: thing(m => { m.tube([0, -.055, 0], [0, .05, 0], .03, .04, 14, CHINA); m.tube([0, -.012, 0], [0, .012, 0], .036, .038, 14, [.75, .12, .1]); m.tube([0, .049, 0], [0, .0515, 0], .035, .035, 14, TEAC); }),
  tart: thing(m => tart(m, 0)), tart1: thing(m => tart(m, 1)), tart2: thing(m => tart(m, 2)),
  fish: thing(m => { m.ball(-.07, .012, .028, .062, .025, .014, FISH, 12, 8); tail(m); for (const s of [-1, 1]) m.ball(-.112, .018, .028 + s * .01, .006, .006, .004, [.05, .04, .04], 6, 5); }),
  fish1: thing(m => { m.limb([-.065, .012, .028], [-.02, .012, .028], .023, .012, FISH, 8, .6); tail(m); })
};
export const meals = () => { const o = { ...THINGS }; for (let i = 0; i <= STEPS * 2; i++) o['reach' + i] = heroMesh(reach(i / STEPS, false)); for (let i = 1; i <= STEPS; i++) o['feed' + i] = heroMesh(reach(1 + i / STEPS, true)); return o; };

// moves: [until second, arm, tip of the cup]; things: [from second, mesh or null]; cat: Bobi's turn; sounds: [second, name]
const PLANS = {
  tea: { moves: [[.7, 1, 0], [1.2, 1, 0], [1.8, 2, .25], [2.7, 2, .75], [3.2, 1, 0], [3.8, 1, 0], [4.3, 2, .35], [5.4, 2, 1.05], [5.9, 1, 0], [6.4, 1, 0], [7, 0, 0]], things: [[0, 'tea'], [6.75, null]], sounds: [[1.9, 'slurp'], [4.5, 'slurp']] },
  tart: { moves: [[.7, 1, 0], [1.1, 1, 0], [1.6, 2, 0], [1.9, 2, 0], [2.4, 1, 0], [3.4, 1, 0], [3.9, 2, 0], [4.2, 2, 0], [4.6, 0, 0]], feed: 3.4, things: [[0, 'tart'], [1.75, 'tart1'], [4.1, null]], sounds: [[1.75, 'munch'], [2.3, 'munch'], [2.7, 'munch'], [4.1, 'munch'], [4.5, 'munch'], [4.9, 'munch']], end: 5.6 },
  fish: { moves: [[.7, 1, 0], [1.2, 1, 0], [1.8, 2, 0], [3.1, 2, 0], [3.7, 0, 0]], feed: 0, things: [[0, 'fish'], [2.1, 'fish1'], [2.9, null]], sounds: [[2.1, 'munch'], [2.5, 'munch'], [2.9, 'munch'], [3.3, 'munch'], [3.7, 'munch']], end: 4.6 }
};
export function createMeal({ audio }) {
  const E = {}; let g = null;
  Object.defineProperty(E, 'busy', { get: () => !!g });
  E.start = (kind, then) => { g = { plan: PLANS[kind], t: 0, then }; };
  E.update = dt => { const was = g.t, P = g.plan; g.t += dt; for (const [t, s] of P.sounds) if (was < t && g.t >= t) audio[s](); if (g.t >= (P.end || P.moves.at(-1)[0])) { const f = g.then; g = null; f(); } };
  // what to draw now: the figure, the thing with its place in her hand, and how Bobi moves
  E.pose = () => {
    if (!g) return null; const { moves, things, feed = 99, sounds } = g.plan, t = g.t; let a = 0, tip = 0, from = 0, at = moves.at(-1)[1];
    for (const [end, p, q] of moves) { if (t < end) { const k = soft((t - from) / (end - from)); at = a + (p - a) * k; tip += (q - tip) * k; break; } a = p; tip = q; from = end; }
    const cat = t >= feed, i = Math.round(at * STEPS), r = reach(i / STEPS, cat), last = things.filter(q => t >= q[0]).at(-1)[1];
    const chewing = cat && sounds.some(([s]) => s > feed && t >= s && t < s + .45), k = cat ? Math.max(0, Math.min(1, at - 1)) : 0;
    return { figure: cat && i > STEPS ? 'feed' + (i - STEPS) : 'reach' + i, thing: last, at: palm(r), tip, cat: { y: chewing ? Math.sin(t * 26) * .007 : 0, a: k * .45 } };
  };
  return E;
}
// the thing's matrix: M = the figure's matrix, p = its place there, tip = tilted towards her mouth
export function inHand(M, p, tip) {
  const c = Math.cos(tip), s = Math.sin(tip), R = [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, ...p, 1], o = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[i * 4 + r] += M[k * 4 + r] * R[i * 4 + k]; return o;
}
