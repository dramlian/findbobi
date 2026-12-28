// The player's own body and the camera behind it. State only, no drawing. C switches between first and third person.
import { clamp } from './gl.js';
import { circles } from './drive.js';
import { HER } from './story/looks.js';
const LOOK = { t1: HER.top, t2: HER.legs.map(c => c * 1.25), size: HER.size }; // clothes and height; the mesh is heroMesh in people.js
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function createBody({ player, city, actors, shops, meal }) {
  const B = { third: true, a: player.yaw + Math.PI, ph: 0, amp: 0, d: .9, y: player.y }; let ox = player.x, oz = player.z, near = null, show = null;
  B.reset = () => { ox = player.x; oz = player.z; B.y = player.y; B.a = player.yaw + Math.PI; B.amp = 0; B.d = .9; near = null; };

  // is this point too close to something solid for the camera?
  function blocked(x, y, z) {
    const r = shops.room; if (r) { const [W, D, H] = r.size; return Math.abs(x) > W / 2 - .22 || z > -.22 || z < -D + .22 || y > H - .16 || y < .2 || r.solids.some(b => y < b.top + .12 && x > b.x0 - .14 && x < b.x1 + .14 && z > b.z0 - .14 && z < b.z1 + .14); }
    if (y < city.groundY(x, z) + .25) return true;
    for (const b of near) if ((b.x1 - b.x0 > .6 || b.z1 - b.z0 > .6) && x > b.x0 - .25 && x < b.x1 + .25 && z > b.z0 - .25 && z < b.z1 + .25 && y > b.y0 - .2 && y < b.y1 + .2) return true; // posts and poles are too thin to matter
    for (const c of actors.cars) if (Math.abs(c.x - x) < 8 && Math.abs(c.z - z) < 8 && y < (c.y || 0) + (c.k === 'bus' ? 4.5 : c.k === 'truck' || c.k === 'mini' ? 2.7 : 1.6)) for (const [a, b] of circles(c)) if (Math.hypot(a - x, b - z) < c.hw + .25) return true;
    return false;
  }
  const pivot = () => { const s = show ? 0 : shops.room ? .22 : .34; return [player.x, B.y + 1.6, player.z, Math.cos(player.yaw) * s, -Math.sin(player.yaw) * s]; }; // last two: over the right shoulder
  const place = d => { const [x, y, z, sx, sz] = pivot(), c = Math.cos(player.pitch), k = Math.min(1, d / 1.2); return [x + sx * k + Math.sin(player.yaw) * c * d, y - Math.sin(player.pitch) * d, z + sz * k + Math.cos(player.yaw) * c * d]; };

  B.update = dt => {
    const dx = player.x - ox, dz = player.z - oz, step = Math.hypot(dx, dz), v = step / Math.max(dt, 1e-4); ox = player.x; oz = player.z; if (step > 3) return B.reset();
    const walking = v > .5, run = v > 6; if (walking) B.a += turn(B.a, Math.atan2(dx, dz)) * Math.min(1, dt * 12);
    B.amp += ((!player.ground ? .6 : walking ? run ? .8 : .5 : 0) - B.amp) * Math.min(1, dt * 10); if (player.ground) B.ph += step * (run ? 1.55 : 1.95);
    B.y += (player.y - B.y) * Math.min(1, dt * (player.ground ? 14 : 40)); if (Math.abs(player.y - B.y) > 1.2) B.y = player.y;
    if (!B.third) return;
    near = shops.room ? null : city.near(player.x, player.z); const far = shops.room ? 2.3 : 3.1; let d = .2; while (d < far && !blocked(...place(d + .1))) d += .1;
    d = Math.min(d, far); B.d = d < B.d ? d : B.d + (d - B.d) * Math.min(1, dt * 5); // in at once, out gently
  };
  // Eating or drinking: she turns to where the camera has room to look at her from the front. then() runs when she has finished.
  B.consume = (kind, then) => {
    near = shops.room ? null : city.near(player.x, player.z); show = { third: B.third, yaw: player.yaw, pitch: player.pitch }; const yaw = player.yaw, keep = player.pitch; let best = -9; player.pitch = -.08;
    for (let i = 0; i < 24; i++) { player.yaw = yaw + i / 24 * Math.PI * 2; let d = .3; while (d < 1.55 && !blocked(...place(d + .1)) && !(shops.room ? shops.room.people : actors.peds).some(p => { const [x, , z] = place(d + .1); return Math.hypot(p.x - x, p.z - z) < .45; })) d += .1; const q = d - (1 - Math.cos(player.yaw - yaw)) * .12; if (q > best) { best = q; show.to = player.yaw; show.d = d; } }
    player.yaw = yaw; player.pitch = keep; B.third = true; meal.start(kind, () => { const s = show; show = null; B.third = s.third; player.yaw = s.yaw; player.pitch = s.pitch; B.d = .9; then(); });
  };
  B.perform = dt => { const k = Math.min(1, dt * 7); player.yaw += turn(player.yaw, show.to) * k; player.pitch += (-.08 - player.pitch) * k; B.a += turn(B.a, show.to - .3) * k; B.d += (show.d - B.d) * k; B.amp *= 1 - k; B.y = player.y; meal.update(dt); };
  B.eye = () => place(B.d);
  // the figure to draw, or null in first person and when the camera is pressed up against it
  B.figure = () => !B.third || B.d < .62 ? null : { ...LOOK, x: player.x, y: player.y + Math.abs(Math.sin(B.ph)) * .04 * B.amp, z: player.z, a: B.a, swing: Math.sin(B.ph) * B.amp, steer: B.amp > .08 ? Math.cos(B.ph) * Math.min(1, B.amp * 1.8) : 0, meal: meal.pose() };
  return B;
}
