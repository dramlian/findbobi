// The Peak Tram: two cars on one cable between Lantern Street and the lookout, so one is always waiting at each end. The track itself is in city.js.
import { Mesh, clamp, smooth } from './gl.js';
import { T } from './textures.js';
import { CURB, LX, TOP, TRAM, tramTrack } from './city.js';
const TIME = 38, HL = 4.6, SEAT = [.5, 2.12, 3.95]; // seconds one way; half length; the player's eye, right at the downhill window

function carMesh() { // stands on the rails at y = 0, +z = downhill
  const m = new Mesh(), w = 1.25, G = [.1, .34, .22], C = [.9, .85, .68], D = [.12, .12, .12], W = [.55, .36, .2]; m.ex = [0, 0, 7];
  for (const s of [-1, 1]) {
    m.box(s * w - .04, .5, -HL, s * w + .04, 1.5, HL, G); m.box(s * w - .05, 1.42, -HL, s * w + .05, 1.54, HL, C); m.box(s * w - .04, 2.72, -HL, s * w + .04, 3.1, HL, C); // sides, open windows between
    for (let i = 0; i <= 6; i++) { const z = -HL + .05 + i * (2 * HL - .1) / 6; m.box(s * w - .04, 1.5, z - .05, s * w + .04, 2.75, z + .05, G); }
    m.box(-w, .5, s * HL - .04, w, 1.42, s * HL + .04, G); m.box(-w, 1.36, s * HL - .05, w, 1.46, s * HL + .05, C); m.box(-w, 2.78, s * HL - .04, w, 3.1, s * HL + .04, C); m.box(-.03, 1.4, s * HL - .03, .03, 2.8, s * HL + .03, G);
    m.ex = [0, 0, 0]; for (const x of [-.85, .85]) m.tube([x, .95, s * HL], [x, .95, s * (HL + .08)], .13, .12, 10, [1, .95, .75], 1);
    m.box(-w + .05, .8, s * 3 - .6, w - .05, .3, s * 3 + .6, D); for (const x of [-.72, .72]) for (const z of [-.42, .42]) m.tube([x - .06, .3, s * 3 + z], [x + .06, .3, s * 3 + z], .3, .3, 10, [.3, .3, .32]);
    m.ex = [0, 0, 7];
  }
  m.hexa(3.1, [-w - .08, w + .08, -HL - .1, HL + .1], 3.32, [-w + .25, w - .25, -HL + .2, HL - .2], G); m.ex = [0, 0, 0];
  m.box(-w, .72, -HL, w, .85, HL, W, T.wood); m.box(-w, 3.04, -HL, w, 3.1, HL, C); m.box(-.12, 3, -HL + .6, .12, 3.05, HL - .6, [1, .93, .75], 0, .8);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = -3.5 + i * 1.45; m.box(s * .68 - .5, .85, z - .25, s * .68 + .5, 1.27, z + .25, W, T.wood); m.box(s * .68 - .5, 1.27, z - .3, s * .68 + .5, 1.75, z - .23, W, T.wood); }
  return m;
}
const FOLK = [[0, 1, -.68, -3.5], [1, 2, .95, -2.05], [2, 0, -.9, -.6]]; // kind, variant, place

export function createTram({ gl, player, actors, city, audio, say }) {
  const mesh = carMesh().upload(gl), B = { riding: false, chase: false }; let s = 0, t = 0, dir = 1, mine = 0, tilt = 0; // s: how far car 0 is up the hill
  const zAt = k => TRAM.z0 + (TRAM.z1 - TRAM.z0) * k, up = i => i ? 1 - s : s;
  function frame(i) { // where car i stands: a matrix along the rails
    const z = zAt(up(i)), a = tramTrack(z + 3, i ? 1 : -1), b = tramTrack(z - 3, i ? 1 : -1), f = [a.x - b.x, a.y - b.y, 6], l = Math.hypot(...f), F = f.map(v => v / l), q = Math.hypot(F[0], F[2]), X = [F[2] / q, 0, -F[0] / q], Y = [F[1] * X[2] - F[2] * X[1], F[2] * X[0] - F[0] * X[2], F[0] * X[1] - F[1] * X[0]];
    return [...X, 0, ...Y, 0, ...F, 0, (a.x + b.x) / 2, (a.y + b.y) / 2 + .12, z, 1];
  }
  const at = (M, x, y, z) => [0, 1, 2].map(i => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i]);
  const seat = () => { [player.x, player.y, player.z] = at(frame(mine), SEAT[0], .85, SEAT[2]); player.vy = 0; player.ground = true; };
  // F next to a waiting car
  B.here = () => {
    const low = Math.abs(player.x - LX - TRAM.dx) < 3.6 && player.z < -6 && player.z > -9.5, high = player.x > LX + 11.6 && Math.abs(player.z - TRAM.z1) < 2.8 && player.y > TOP - 2;
    return !B.riding && (low || high) ? { text: low ? 'Nastúpiť: lanovka na vyhliadku' : 'Nastúpiť: lanovka do mesta', use: () => go(low) } : null;
  };
  function go(low) { dir = s < .5 ? 1 : -1; mine = low === (dir > 0) ? 0 : 1; t = 0; B.riding = true; B.chase = false; tilt = 0; seat(); player.yaw = Math.PI; player.pitch = low ? .02 : -.12; audio.door(); audio.bell(); say(low ? '「叮叮！開車喇！」\nCink cink! Ideme hore. Pozri sa za seba na mesto!' : '「叮叮！開車喇！」\nCink cink! Ideme dole do mesta.', 5); }
  B.leave = () => { if (!B.riding) return; B.riding = false; s = dir > 0 ? 1 : 0; audio.tram(0); }; // the cars finish the trip without her
  B.update = dt => {
    t += dt / TIME; s = smooth(0, 1, dir > 0 ? t : 1 - t); audio.tram(Math.min(1, 6 * t * (1 - t))); seat(); const g = Math.asin(frame(mine)[9]) * .45; player.pitch = clamp(player.pitch + g - tilt, -1.5, 1.5); tilt = g; if (t < 1) return; // the view leans with the car
    const top = up(mine) > .5; B.leave(); [player.x, player.y, player.z] = top ? [LX + 13.3, CURB + TOP + .02, TRAM.z1] : [LX + TRAM.dx, CURB + .02, -7.4]; player.yaw = Math.PI; player.pitch = -.1; audio.door(); audio.bell(); say(top ? 'Konečná: vyhliadka!' : 'Konečná: Lantern Street!', 3); return true;
  };
  B.eye = () => {
    const M = frame(mine); if (!B.chase) return at(M, ...SEAT);
    const o = at(M, 0, 4, 0), c = Math.cos(player.pitch), v = [Math.sin(player.yaw) * c, -Math.sin(player.pitch), Math.cos(player.yaw) * c]; let d = 1.5, e = o; // backs away until something is in the way
    for (; d < 11; d += .5) { const p = [o[0] + v[0] * d, o[1] + v[1] * d + d * .12, o[2] + v[2] * d]; p[1] = Math.max(p[1], tramTrack(clamp(p[2], TRAM.z1, TRAM.z0)).y + 4); let hit = false; for (const b of city.near(p[0], p[2])) if (p[0] > b.x0 - .4 && p[0] < b.x1 + .4 && p[2] > b.z0 - .4 && p[2] < b.z1 + .4 && p[1] > b.y0 - .4 && p[1] < b.y1 + .4) { hit = true; break; } if (hit) break; e = p; } return e;
  };
  B.draw = (D, F, eye) => {
    for (const i of [0, 1]) {
      const M = frame(i), [x, y, z] = at(M, 0, 1.5, 0); if (!F.ball(x, y, z, 6)) continue; const light = city.sample(x, y + 1, z).map((v, k) => v + [.3, .25, .17][k]); D(mesh, new Float32Array(M), { light });
      if (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < 90) for (const [k, v, px, pz] of FOLK) { if (i && k === 1) continue; const P = M.slice(); [P[12], P[13], P[14]] = at(M, px, .85, pz); D(actors.models.sit[k][v], new Float32Array(P), { light, t1: i ? [.8, .5, .4] : [.5, .6, .8], t2: [.3, .3, .4] }); }
    }
  };
  Object.defineProperty(B, 'at', { get: () => s }); return B;
}
