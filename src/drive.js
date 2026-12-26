// Getting in and out of vehicles, driving physics, collisions and cameras.
import { clamp } from './gl.js';
import { SPEC } from './vehicles.js';
import { RW, SW, EX, L0, QUAY } from './city.js';
export const NAMES = { taxi: ['Taxík', '的士'], sedan: ['Sedan', '房車'], lux: ['Limuzína', '豪華房車'], hatch: ['Hatchback', '小型車'], coupe: ['Kupé', '跑車'], van: ['Dodávka', '客貨車'], mini: ['Minibus', '小巴'], bus: ['Poschodový autobus', '雙層巴士'], truck: ['Nákladiak', '貨車'] };
//               accel, top speed (m/s), grip
const TUNE = { taxi: [5.5, 27, 8], sedan: [5.8, 28, 8], lux: [6.6, 32, 7.5], hatch: [5.6, 26, 9.5], coupe: [8.4, 37, 9], van: [4.4, 23, 7], mini: [4.6, 25, 7], bus: [2.8, 17, 7], truck: [3.2, 19, 6.5] };
const HEIGHT = { bus: 4.3, truck: 2.2, mini: 2.3, van: 1.95 };

// A vehicle is a row of circles for collision
export function circles(c) { const n = Math.max(2, Math.round(c.hl / c.hw)), s = Math.sin(c.a), k = Math.cos(c.a), out = []; for (let i = 0; i < n; i++) { const o = (c.hl - c.hw) * (2 * i / (n - 1) - 1); out.push([c.x + s * o, c.z + k * o, o]); } return out; }

export function createDriving({ player, city, actors, audio, say }) {
  const R = { car: null, chase: false, steer: 0, lookIdle: 0 };
  const free = (x, z, r, y) => { for (const b of city.near(x, z)) if (b.y1 > y + .45 && b.y0 < y + 1.75 && Math.hypot(x - clamp(x, b.x0, b.x1), z - clamp(z, b.z0, b.z1)) < r) return false; return x > -RW - SW + r && x < EX + RW + SW - r && z > L0 + r && z < QUAY - .8; };
  const gapTo = (c, x, z) => Math.min(...circles(c).map(q => Math.hypot(q[0] - x, q[1] - z))) - c.hw;
  R.gap = c => gapTo(c, player.x, player.z);
  R.nearest = () => { if (R.car || player.y > 1) return null; let best = null, bd = 1.7; for (const c of actors.cars) { if (Math.abs(c.x - player.x) + Math.abs(c.z - player.z) > 14) continue; const d = gapTo(c, player.x, player.z); if (d < bd) { bd = d; best = c; } } return best; };
  R.enter = c => {
    const stolen = c.mode === 'ai'; if (stolen) actors.eject(c, player); c.mode = 'player'; c.curb = false; c.turn = null; c.vx = Math.sin(c.a) * c.v; c.vz = Math.cos(c.a) * c.v; c.y = city.groundY(c.x, c.z);
    R.car = c; R.steer = 0; R.lookIdle = 9; player.yaw = c.a + Math.PI; player.pitch = -.04; audio.engine(true, c.k); audio.door(); say(stolen ? '「喂！我架車呀！」\nHej! To je moje auto!' : `${NAMES[c.k][1]}\n${NAMES[c.k][0]}`, 3);
  };
  R.exit = (force = false) => {
    const c = R.car; if (!c) return true; if (!force && Math.hypot(c.vx, c.vz) > 6) { say('Najprv spomaľ', 1.2); return false; }
    const lx = Math.cos(c.a), lz = -Math.sin(c.a), fx = Math.sin(c.a), fz = Math.cos(c.a), g = c.hw + .5; let spot = null; // driver's side is the right
    for (const [l, f] of [[-g, .2], [g, .2], [-g, -c.hl * .7], [g, -c.hl * .7], [0, -c.hl - .6], [0, c.hl + .6]]) { const x = c.x + lx * l + fx * f, z = c.z + lz * l + fz * f; if (free(x, z, .36, city.groundY(x, z)) && !actors.cars.some(o => o !== c && Math.hypot(o.x - x, o.z - z) < 8 && gapTo(o, x, z) < .36)) { spot = [x, z]; break; } }
    if (!spot && !force) { say('Dvere sa nedajú otvoriť, je tu málo miesta', 1.5); return false; }
    c.mode = 'parked'; c.v = 0; c.vx = c.vz = 0; c.brake = 0; c.steer = 0; R.car = null; audio.engine(false); audio.door(); if (spot) { player.x = spot[0]; player.z = spot[1]; } player.y = city.groundY(player.x, player.z) + .02; player.vy = 0; player.pitch = 0; return true;
  };
  R.look = () => { R.lookIdle = 0; };

  R.update = (dt, keys) => {
    const c = R.car, [acc, vmax, grip] = TUNE[c.k], up = keys.KeyW || keys.ArrowUp, dn = keys.KeyS || keys.ArrowDown, st = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0), hb = !!keys.Space;
    let sx = Math.sin(c.a), sz = Math.cos(c.a), vf = c.vx * sx + c.vz * sz, vl = c.vx * sz - c.vz * sx; const a0 = c.a;
    if (up) vf += (vf < -.3 ? 11 : acc * Math.max(0, 1 - vf / vmax)) * dt; if (dn) vf = vf > .4 ? Math.max(0, vf - 11 * dt) : Math.max(-6.5, vf - 3.4 * dt);
    if (!up && !dn) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (1.1 + Math.abs(vf) * .08) * dt); if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 6 * dt);
    c.brake = (dn && vf > .4) || hb ? 1 : 0; vl *= Math.exp(-(hb ? 1.5 : grip) * dt);
    const lim = .62 / (1 + Math.abs(vf) * .085); R.steer += (st * lim - R.steer) * Math.min(1, dt * (st ? 5 : 8)); c.steer = R.steer;
    c.vx = sx * vf + sz * vl; c.vz = sz * vf - sx * vl; c.a += vf * Math.tan(R.steer) / (c.hl * 1.22) * dt * (hb ? 1.5 : 1);
    c.x += c.vx * dt; c.z += c.vz * dt; c.roll = (c.roll || 0) + (clamp(vf * R.steer * .012, -.05, .05) - (c.roll || 0)) * Math.min(1, dt * 6);
    let hit = 0; const gy = city.groundY(c.x, c.z), tall = HEIGHT[c.k] || 1.4;
    const bump = (nx, nz, d, o, share = 1) => { c.x += nx * d * share; c.z += nz * d * share; const vn = c.vx * nx + c.vz * nz; if (vn < 0) { hit = Math.max(hit, -vn); c.vx -= nx * vn * 1.2; c.vz -= nz * vn * 1.2; } c.a += clamp((nx * Math.cos(c.a) - nz * Math.sin(c.a)) * o / c.hl * d * .35, -.05, .05); };
    for (let it = 0; it < 2; it++) for (const [x, z, o] of circles(c)) {
      for (const b of city.near(x, z)) { if (b.y1 < gy + .4 || b.y0 > gy + tall) continue; const px = clamp(x, b.x0, b.x1), pz = clamp(z, b.z0, b.z1), dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d < c.hw && d > 1e-4) bump(dx / d, dz / d, c.hw - d, o); else if (d <= 1e-4) { const e = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z], k = e.indexOf(Math.min(...e)); bump(...[[-1, 0], [1, 0], [0, -1], [0, 1]][k], e[k] + c.hw, o); } }
      if (z < L0 + c.hw) bump(0, 1, L0 + c.hw - z, o); if (z > QUAY - .5 - c.hw) bump(0, -1, z - QUAY + .5 + c.hw, o); if (x < -RW - SW + c.hw) bump(1, 0, c.hw - RW - SW - x, o); if (x > EX + RW + SW - c.hw) bump(-1, 0, x - EX - RW - SW + c.hw, o);
    }
    for (const o of actors.cars) { if (o === c || Math.hypot(o.x - c.x, o.z - c.z) > o.hl + c.hl + .5) continue; for (const [x, z, k] of circles(c)) for (const [ox, oz] of circles(o)) { const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz) || .01, q = c.hw + o.hw - d; if (q > 0) { const loose = o.mode === 'parked'; if (loose) { const ax = o.x - dx / d * q * .4, az = o.z - dz / d * q * .4; if (free(ax, az, o.hw + .2, 0)) { o.x = ax; o.z = az; o.curb = false; } } else o.v = 0; bump(dx / d, dz / d, q, k, loose ? .6 : 1); } } }
    if (hit > 2) audio.crash(Math.min(1, hit / 14));
    sx = Math.sin(c.a); sz = Math.cos(c.a); vf = c.vx * sx + c.vz * sz; vl = c.vx * sz - c.vz * sx; c.v = vf; c.spin = (c.spin || 0) + vf * dt / .32; c.y += (gy - c.y) * Math.min(1, dt * 14);
    player.x = c.x; player.z = c.z; player.y = gy; player.vy = 0;
    // the view turns with the car and drifts back to straight ahead
    player.yaw += c.a - a0; R.lookIdle += dt; let off = player.yaw - c.a - Math.PI; off = Math.atan2(Math.sin(off), Math.cos(off)); if (R.lookIdle > 1.2 && Math.abs(vf) > 2) { off *= Math.exp(-3 * dt); player.pitch += ((R.chase ? -.12 : -.04) - player.pitch) * Math.min(1, dt * 2); } if (!R.chase) off = clamp(off, -2.3, 2.3); player.yaw = c.a + Math.PI + off;
    audio.drive(Math.abs(vf), vmax, up ? 1 : 0, clamp((Math.abs(vl) - 2.2) / 5, 0, 1)); R.kmh = Math.abs(vf) * 3.6;
  };
  const world = (c, [x, y, z]) => { const s = Math.sin(c.a), k = Math.cos(c.a); return [c.x + k * x + s * z, c.y + y, c.z - s * x + k * z]; };
  R.spec = c => SPEC[c.k === 'taxi' ? 'sedan' : c.k];
  R.eye = () => {
    const c = R.car; if (!R.chase) return world(c, R.spec(c).eye);
    const p = Math.min(player.pitch, .25), fx = -Math.sin(player.yaw) * Math.cos(p), fy = Math.sin(p), fz = -Math.cos(player.yaw) * Math.cos(p), h = c.k === 'bus' ? 3.6 : 1.7, far = c.hl * 1.5 + 3.4; let d = 1.5;
    for (; d < far; d += .4) { const x = c.x - fx * d, y = c.y + h - fy * d, z = c.z - fz * d; if (y < .4) break; let ok = true; for (const b of city.near(x, z)) if (b.x1 - b.x0 > 1 && b.z1 - b.z0 > 1 && x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3 && y > b.y0 - .3 && y < b.y1) { ok = false; break; } if (!ok) break; }
    return [c.x - fx * d, Math.max(.5, c.y + h - fy * d), c.z - fz * d];
  };
  return R;
}
