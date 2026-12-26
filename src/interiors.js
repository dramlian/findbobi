// Being inside a shop: which door is near, going in and out, the people in the room. Game state only, no drawing.
// Hotels have two rooms behind one door: the lobby (room.type 'lobby') and a bedroom ('bedroom'), joined by the lift.
// Hooks for later features: interiors.on(fn) receives { type: 'enter' | 'exit' | 'talk' | 'sleep', door, room, person }.
// Moving between lobby and bedroom is an 'exit' of one room and an 'enter' of the other. 'sleep' fires while the screen is black: the place to save.
import { clamp } from './gl.js';
import { buildRoom, SHOPS } from './rooms.js';
import { circles } from './drive.js';
import { RW, SW, EX, QUAY, L0, L1, LX } from './city.js';
const FADE = .2, NAP = 1.1; // seconds to black, and back

export function createInteriors({ player, city, actors, audio }) {
  const S = { room: null, door: null, fade: 0, visits: 0, maySleep: null }, hooks = []; let job = null, phase = 0, time = 0, F = FADE;
  const emit = (type, person) => { for (const f of hooks) f({ type, door: S.door, room: S.room, person }); };
  S.on = f => { hooks.push(f); return () => hooks.splice(hooks.indexOf(f), 1); };
  Object.defineProperty(S, 'busy', { get: () => !!job });

  // nearest open door the player is standing in front of
  S.nearest = () => { if (S.room) return null; let best = null, bd = 1.9; for (const d of city.doors) { const x = player.x - d.x, z = player.z - d.z; if (Math.abs(x) > 2 || Math.abs(z) > 2 || Math.abs(player.y - d.y) > .8 || x * d.nx + z * d.nz < 0) continue; const q = Math.hypot(x, z); if (q < bd) { bd = q; best = d; } } return best; };
  S.gap = d => Math.hypot(player.x - d.x, player.z - d.z);
  // what F does at this spot indoors: { text, use }, or null
  S.here = () => {
    const r = S.room; if (!r || job) return null; let best = null, bd = 9; const aim = (x, z) => { x -= player.x; z -= player.z; return (-Math.sin(player.yaw) * x - Math.cos(player.yaw) * z) / (Math.hypot(x, z) || 1); };
    const offer = (p, reach, text, use) => { const d = Math.hypot(player.x - p.x, player.z - p.z), q = d - aim(p.x, p.z) * .8; if (d < reach && q < bd) { bd = q; best = { text, use }; } };
    offer(r.exit, 1.5, r.type === 'bedroom' ? 'Späť do haly' : 'Vyjsť von', () => r.type === 'bedroom' ? S.go('lobby') : S.leave());
    for (const s of r.spots) s.id === 'lift' ? offer(s, s.r, `Výťahom do izby ${r.no}`, () => S.go('bedroom')) : offer(s, s.r, 'Spať do 7:00', S.sleep); return best;
  };
  // direction the player would face if the room were lying behind its front, for the maps
  S.yaw = () => player.yaw + Math.atan2(S.door.nx, S.door.nz);

  const free = (x, z, y, d) => { // room for a person, clear of walls, cars and people?
    if (z < L0 + .4 ? Math.abs(x - LX) > 6.62 || z < L1 : x < -RW - SW + .36 || x > EX + RW + SW - .36 || z > QUAY - .8) return false; const g = city.groundY(x, z); if (Math.abs(g - y) > .5) return false;
    for (const b of city.near(x, z)) if (b.y1 > g + .45 && b.y0 < g + 1.75 && Math.hypot(x - clamp(x, b.x0, b.x1), z - clamp(z, b.z0, b.z1)) < .37) return false;
    for (const c of actors.cars) if (Math.hypot(c.x - x, c.z - z) < c.hl + 1.5) for (const [a, b] of circles(c)) if (Math.hypot(a - x, b - z) < c.hw + .4) return false;
    return !actors.peds.some(p => Math.abs(p.x - x) < d && Math.abs(p.z - z) < d && Math.hypot(p.x - x, p.z - z) < d);
  };
  S.spot = d => { // where to stand after leaving: the doorway, or the nearest clear pavement if something is parked there
    for (const pd of [.62, 0]) for (let r = 0; r < 7; r += .3) for (let i = 0, n = r ? 16 : 1; i < n; i++) { const a = i / n * Math.PI * 2, x = d.sx + Math.cos(a) * r, z = d.sz + Math.sin(a) * r; if ((x - d.x) * d.nx + (z - d.z) * d.nz > .36 && free(x, z, d.y, pd)) return [x, z]; }
    return [d.sx, d.sz];
  };

  const stand = (x, z, yaw, pitch = -.03) => { player.x = x; player.z = z; player.y = 0; player.vy = 0; player.yaw = yaw; player.pitch = pitch; player.ground = true; };
  function goIn(d) { S.door = d; S.room = d.type === 'hotel' ? buildRoom(d, 'lobby') : buildRoom(d); S.visits++; const s = S.room.start; stand(s.x, s.z, s.yaw); audio.bell?.(); emit('enter'); }
  function change(kind) { emit('exit'); S.room = buildRoom(S.door, kind); const l = kind === 'lobby' && S.room.spots.find(s => s.id === 'lift'), s = S.room.start; l ? stand(l.x, l.z, l.yaw + Math.PI) : stand(s.x, s.z, s.yaw); audio.bell?.(); emit('enter'); }
  function goOut() { const d = S.door; emit('exit'); S.room = null; const [x, z] = S.spot(d); player.x = x; player.z = z; player.y = city.groundY(x, z) + .02; player.vy = 0; player.yaw = Math.atan2(-d.nx, -d.nz); player.pitch = 0; player.ground = true; S.door = null; }
  const run = (f, now, slow = FADE) => { if (now || !job) F = slow; if (now) { job = null; phase = S.fade = 0; f(); } else if (!job) { job = f; phase = 0; audio.door(); } };
  S.enter = (d, now = false) => { if (!S.room) run(() => goIn(d), now); };
  S.leave = (now = false) => { if (S.room) run(goOut, now); else if (now) { job = null; phase = S.fade = 0; } };

  S.go = (kind, now = false) => { if (S.room && S.door.type === 'hotel' && S.room.type !== kind) run(() => change(kind), now); };
  S.sleep = (now = false) => { if (S.maySleep && !S.maySleep()) return; const b = S.room?.spots.find(s => s.id === 'bed'); if (b) run(() => { const [x, z] = b.wake; stand(x, z, Math.atan2(x - S.room.exit.x, z - S.room.exit.z), 0); emit('sleep'); }, now === true, NAP); };

  S.update = dt => {
    if (job || phase) { phase += dt; if (job && phase >= F) { const f = job; job = null; f(); phase = F; dt = 0; } S.fade = phase < F ? phase / F : Math.max(0, 1 - (phase - F) / (F * 1.4)); if (!job && S.fade === 0) phase = 0; }
    if (!S.room) return; time += dt;
    for (const p of S.room.people) {
      p.moving = 0; const turn = a => { let q = a - p.a; q = Math.atan2(Math.sin(q), Math.cos(q)); p.a += q * Math.min(1, dt * 6); };
      if (p.talk > 0) { p.talk -= dt; if (!p.sit) turn(Math.atan2(player.x - p.x, player.z - p.z)); continue; }
      const near = Math.hypot(player.x - p.x, player.z - p.z) < 3.2;
      if (p.role === 'keeper' && near) { turn(Math.atan2(player.x - p.x, player.z - p.z)); continue; } // looks up when somebody comes to the counter
      if (p.pace) { if (p.wait > 0) { p.wait -= dt; turn(p.a0); continue; } const g = p.pace[p.to ? 1 : 0], x = g[0] - p.x, z = g[1] - p.z, q = Math.hypot(x, z); if (q < .05) { p.to = !p.to; p.wait = 3 + (p.ph * 7 + time) % 5; continue; } const st = Math.min(q, .7 * dt); p.x += x / q * st; p.z += z / q * st; p.ph += st * 4.3; p.moving = 1; turn(Math.atan2(x, z)); continue; }
      p.a += (p.a0 + Math.sin(time * .4 + p.ph) * (p.sit ? .12 : .25) - p.a) * Math.min(1, dt * 2);
    }
  };
  S.talk = p => { p.talk = 4; const l = p.lines[p.line++ % p.lines.length]; emit('talk', p); return l; };
  return S;
}
