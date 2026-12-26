// The grocer's son, who walks ahead of the player to the taxi office. He waits when she falls behind and turns up again if she loses him.
import { TAXI, EX } from './city.js';
import { walkPath, wayOut, pavement, onRoad } from './nav.js';
const TALES = ['Ocko hovorí, že keď vyrastiem, obchod bude môj. Ja chcem byť radšej pilot.', 'Vidíte tie lietadlá? Letia tak nízko, že im vidno kolesá!', 'V chráme sa dá zapáliť vonná tyčinka. Ja som si želal bicykel.', 'Pán Wong stále kričí, ale je dobrý. Raz mi dal zatrúbiť.', 'Na nočnom trhu majú najlepšie rybie guľôčky. Fakt!', 'Odkiaľ ste? Košice? To je ďalej ako Macao?', 'Pozor na autobusy. Tie nikdy nebrzdia.'];
const CALLS = ['Tadiaľto! Poďte!', 'Počkám vás tu!', 'Pomalšie to už nejde, slečna!'], pick = a => a[Math.random() * a.length | 0];

// boy: who he is while he is around; waiting: at the shop door until the player says go; there: arrived
export function createGuide({ player, city, actors, say }) {
  const G = { boy: null, there: false, waiting: false }; let path = [], at = 0, v = 0, hold = 0, hint = 0, tale = 9, call = 0, story = Math.random() * TALES.length | 0;
  const gap = () => Math.hypot(G.boy.x - player.x, G.boy.z - player.z), end = { x: Math.min(TAXI.x + 2.6, EX), z: TAXI.z - .6 };
  const free = (x, z) => { const y = city.groundY(x, z); for (const b of city.near(x, z)) if (b.y1 > y + .45 && b.y0 < y + 1.3 && x > b.x0 - .22 && x < b.x1 + .22 && z > b.z0 - .22 && z < b.z1 + .22) return false; return true; };
  G.route = from => { const out = wayOut(from, free); return [...out, ...walkPath(out.at(-1), end).slice(1)]; };
  const plan = from => { path = G.route(from); at = 1; };
  G.start = from => { // beside the shop door, or on the pavement nearest to the player
    const s = from || (player.z < 0 ? player : pavement(player)), n = from || { nx: 0, nz: 0 }, o = from && [[n.nx * 2.4 - n.nz * .9, n.nz * 2.4 + n.nx * .9], [n.nx * 2.4 + n.nz * .9, n.nz * 2.4 - n.nx * .9], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].find(([a, b]) => Math.hypot(s.x + a - player.x, s.z + b - player.z) > .8 && free(s.x + a, s.z + b) && free(s.x + a * .5, s.z + b * .5)) || [0, 0], x = s.x + o[0], z = s.z + o[1]; G.there = false; v = 0; tale = 9; hold = 0; hint = 6; G.waiting = !!from;
    if (G.boy) Object.assign(G.boy, { x, z }); else G.boy = actors.spawn({ k: 0, v: 1, x, z, a: 0, size: .74, t1: [.85, .7, .2], t2: [.2, .26, .42], script: true, son: true }); plan({ x, z }); say(from ? 'Ming: Dobrý deň! Ocko povedal, že vás mám odviesť k taxíkom. Môžeme ísť?' : 'Ming: Tu ste! Poďte, ukážem vám to.', 5);
  };
  G.near = () => G.waiting && !!G.boy && gap() < 6;
  G.go = () => { G.waiting = false; hint = 4; say('Ming: Tak poďme! Držte sa ma.', 3); };
  G.stop = () => { if (G.boy) { actors.release(G.boy); G.boy = null; } }; // goes his own way
  G.update = (dt, driving) => {
    const p = G.boy; if (!p) return; p.moving = 0; p.cross = false; if (p.talk > 0) { p.talk -= dt; v = 0; p.a = Math.atan2(player.x - p.x, player.z - p.z); return; }
    const d = gap(); if (d > 90 && !driving) return G.start(); tale -= dt; call -= dt; hold -= dt;
    const ahead = Math.hypot(player.x - end.x, player.z - end.z) < Math.hypot(p.x - end.x, p.z - end.z) - 3, want = G.there || G.waiting || driving || hold > 0 ? 0 : ahead ? 8.2 : d > 13 ? 0 : d < 4.5 ? 8.2 : d < 8 ? 5 : 3.6; v += Math.max(-14 * dt, Math.min(9 * dt, want - v)); if (onRoad(p.x, p.z)) { p.cross = true; if (!G.there && !G.waiting && hold <= 0) v = Math.max(v, 2.4); } // never stops in the middle of the road
    hint -= dt; if (d > 9 && !ahead && !G.there && !G.waiting && !driving && hint <= 0) { hint = 14; call = 7; say(`Ming: ${pick(CALLS)}\nDrž Shift a bež za ním!`, 4); }
    if (want === 0 && v < .1 || v <= 0) { v = 0; let t = Math.atan2(player.x - p.x, player.z - p.z) - p.a; p.a += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 6); if (!G.there && !G.waiting && !driving && d > 13 && d < 60 && call <= 0) { call = 9; say('Ming: ' + pick(CALLS), 3); } return; }
    let step = v * dt; while (step > 0 && at < path.length) { const g = path[at], x = g.x - p.x, z = g.z - p.z, q = Math.hypot(x, z); if (q < .05) { at++; continue; } const s = Math.min(q, step); p.x += x / q * s; p.z += z / q * s; step -= s; p.ph += s * (v > 5 ? 3.4 : 4.6); let t = Math.atan2(x, z) - p.a; p.a += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 9); if (s === q) at++; }
    p.moving = 1; if (at >= path.length) { G.there = true; v = 0; say('Ming: Sme tu! Za pultom je pán Wong. Povedzte mu, že chcete jazdiť.', 6); } else if (tale <= 0 && d < 12) { tale = 17; say('Ming: ' + TALES[story++ % TALES.length], 5); }
  };
  return G;
}
