// Finding the way: along the pavements for people on foot, and turn by turn along the roads for taxi passengers.
import { PX, PZ, NI, NJ, RW, DIR, LX, L0 } from './city.js';
const LANE = RW + 2.4; // walking line, metres from the middle of the road
const corner = (i, j, sx, sz) => ({ x: i * PX + sx * LANE, z: j * PZ + sz * LANE });

// ---------- on foot: four corners at every junction, joined along the pavements and over the crossings ----------
const nodes = [], id = (i, j, sx, sz) => (j * (NI + 1) + i) * 4 + (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0), links = [], sides = [];
for (let j = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++) for (const sz of [-1, 1]) for (const sx of [-1, 1]) nodes[id(i, j, sx, sz)] = corner(i, j, sx, sz);
const link = (a, b) => { const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); (links[a] ||= []).push([b, d]); (links[b] ||= []).push([a, d]); };
for (let j = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++) for (const s of [-1, 1]) {
  link(id(i, j, -1, s), id(i, j, 1, s)); link(id(i, j, s, -1), id(i, j, s, 1));
  if (i < NI) { const e = [id(i, j, 1, s), id(i + 1, j, -1, s)]; link(...e); sides.push(e); } if (j < NJ) { const e = [id(i, j, s, 1), id(i, j + 1, s, -1)]; link(...e); sides.push(e); }
}
// the nearest point on a pavement line: { x, z, ends }
export function pavement(p) {
  let best = null, bd = 1e9; for (const [a, b] of sides) { const A = nodes[a], B = nodes[b], x = Math.max(A.x, Math.min(B.x, p.x)), z = Math.max(A.z, Math.min(B.z, p.z)), d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = { x, z, ends: [a, b] }; } } return best;
}
// The way out from a shop door, around stalls and corners, to the nearest pavement line or the middle of the stepped market. free(x, z) = room to stand.
export function wayOut(from, free) {
  const C = .5, N = 160, seen = new Map([[0, null]]), queue = [0], at = k => [Math.round(k / 4096), k - Math.round(k / 4096) * 4096], pos = k => { const [a, b] = at(k); return { x: from.x + a * C, z: from.z + b * C }; };
  const there = p => p.z < L0 ? Math.abs(p.x - LX) < 1.6 : (s => Math.hypot(s.x - p.x, s.z - p.z) < .4)(pavement(p));
  const line = (p, q) => { const l = Math.hypot(p.x - q.x, p.z - q.z); for (let t = .2; t < l; t += .2) if (!free(p.x + (q.x - p.x) * t / l, p.z + (q.z - p.z) * t / l)) return false; return true; };
  for (let n = 0; n < queue.length; n++) {
    const k = queue[n], p = pos(k); if (there(p)) { const way = []; for (let c = k; c !== null; c = seen.get(c)) way.unshift(pos(c)); const out = [way[0]]; for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !line(way[i], way[j])) j--; out.push(way[i = j]); } return out; }
    const [a, b] = at(k); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const o = (a + x) * 4096 + b + z; if (seen.has(o) || Math.abs(a + x) > N || Math.abs(b + z) > N) continue; const q = pos(o); if (!free(q.x, q.z)) continue; seen.set(o, k); queue.push(o); }
  }
  return [from];
}
// points to walk through from one place to another; the stepped market is left down its middle
export function walkPath(from, to) {
  const out = [{ x: from.x, z: from.z }]; let p = from; if (from.z < L0) { out.push({ x: LX, z: from.z }, p = { x: LX, z: L0 + 1 }); }
  const s = pavement(p), e = pavement(to), dist = nodes.map(() => 1e9), prev = [], open = new Set(); out.push({ x: s.x, z: s.z });
  if (s.ends[0] !== e.ends[0] || s.ends[1] !== e.ends[1]) {
    for (const a of s.ends) { dist[a] = Math.hypot(nodes[a].x - s.x, nodes[a].z - s.z); open.add(a); }
    while (open.size) { let a = -1; for (const o of open) if (a < 0 || dist[o] < dist[a]) a = o; open.delete(a); for (const [b, d] of links[a]) if (dist[a] + d < dist[b] - 1e-6) { dist[b] = dist[a] + d; prev[b] = a; open.add(b); } }
    const last = e.ends.map(a => [dist[a] + Math.hypot(nodes[a].x - e.x, nodes[a].z - e.z), a]).sort((a, b) => a[0] - b[0])[0][1], way = []; for (let a = last; a !== undefined; a = prev[a]) way.unshift(nodes[a]); out.push(...way);
  }
  out.push({ x: e.x, z: e.z }, { x: to.x, z: to.z }); return out;
}
export const onRoad = (x, z) => z > -RW && (Math.abs(x - Math.round(x / PX) * PX) < RW || Math.abs(z - Math.round(z / PZ) * PZ) < RW) && z < NJ * PZ + RW;

// ---------- by car ----------
const inside = (i, j) => i >= 0 && j >= 0 && i <= NI && j <= NJ;
// Best direction to leave junction i, j when arriving with heading d. goal = { i, j, d }: the stretch of road leaving junction i, j in direction d.
function leave(i, j, d, goal) {
  const gi = goal.i + DIR[goal.d][0], gj = goal.j + DIR[goal.d][1], key = (a, b, c) => (b * (NI + 1) + a) * 4 + c, cost = new Array((NI + 1) * (NJ + 1) * 4).fill(1e9), best = [];
  for (let go = true; go;) { go = false; for (let b = 0; b <= NJ; b++) for (let a = 0; a <= NI; a++) for (let c = 0; c < 4; c++) for (let n = 0; n < 4; n++) {
    const x = a + DIR[n][0], y = b + DIR[n][1]; if (!inside(x, y)) continue; const turn = n === c ? 0 : (n - c + 4) % 4 === 2 ? 4 : .35;
    const v = turn + (a === goal.i && b === goal.j && n === goal.d ? 0 : a === gi && b === gj && n === (goal.d + 2) % 4 ? .6 : 1 + cost[key(x, y, n)]); if (v < cost[key(a, b, c)] - 1e-6) { cost[key(a, b, c)] = v; best[key(a, b, c)] = n; go = true; }
  } }
  return best[key(i, j, d)];
}
// What a passenger would say now: { do: 'left' | 'right' | 'ahead' | 'back' | 'stop', far: metres to where it happens, side, key, d, want }
export function direction(car, to) {
  const sx = Math.sin(car.a), sz = Math.cos(car.a), d = Math.abs(sx) > Math.abs(sz) ? sx > 0 ? 0 : 2 : sz > 0 ? 1 : 3, along = d % 2 ? [car.z, PZ, NJ] : [car.x, PX, NI], s = d < 2 ? 1 : -1;
  let n = s > 0 ? Math.ceil((along[0] - 6) / along[1]) : Math.floor((along[0] + 6) / along[1]); const i = d % 2 ? Math.round(car.x / PX) : n, j = d % 2 ? n : Math.round(car.z / PZ), far = Math.abs(n * along[1] - along[0]);
  const bi = i - DIR[d][0], bj = j - DIR[d][1], gi = to.i + DIR[to.d][0], gj = to.j + DIR[to.d][1], here = bi === to.i && bj === to.j && i === gi && j === gj || bi === gi && bj === gj && i === to.i && j === to.j;
  if (here) { const dx = to.x - car.x, dz = to.z - car.z, f = dx * DIR[d][0] + dz * DIR[d][1]; if (f > -6) return { do: 'stop', far: Math.max(0, f), side: dx * DIR[d][1] - dz * DIR[d][0] > 0 ? 'left' : 'right', key: `stop${d}`, d, want: d }; return { do: 'back', far: 0, key: `back${d}`, d, want: (d + 2) % 4, passed: true }; }
  if (!inside(i, j)) return { do: 'back', far: 0, key: `out${d}`, d, want: (d + 2) % 4 };
  const want = leave(i, j, d, to), t = (want - d + 4) % 4; return { do: ['ahead', 'right', 'back', 'left'][t], far, key: `${i},${j},${d}`, d, want };
}
