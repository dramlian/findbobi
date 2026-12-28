import * as G from './gl.js';
import { paint, uploadTextures, STREETS } from './textures.js';
import { buildCity, PX, PZ, NI, NJ, RW, SW, EX, EZ, QUAY, PIER, LX, L0, L1, L2, L3, L4, L5, TOP, TAXI, TRAM, tramTrack, pathY, placeName } from './city.js';
import { createActors } from './actors.js';
import { createAudio } from './audio.js';
import { createDriving, circles, NAMES } from './drive.js';
import { createInteriors } from './interiors.js';
import { SHOPS } from './rooms.js';
import { createBody } from './body.js';
import { createTutorial } from './tutorial.js';
import { createDialog } from './dialog.js';
import { createTaxi } from './taxi.js';
import { createQuest } from './quest.js';
import { createGuide } from './guide.js';
import { createTram } from './tram.js';
import { createBobi } from './bobi.js';
import { createMeal, inHand } from './eat.js';
const $ = id => document.getElementById(id), { clamp, smooth, mix3 } = G;
const canvas = $('c'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('go').textContent = 'Hra potrebuje WebGL 2. Zapni v prehliadači hardvérovú akceleráciu.'; throw new Error('no webgl2'); }

// ---------- resources ----------
paint(); const tex = uploadTextures(gl), city = buildCity(), foot = city.foot;
const world = city.mesh.upload(gl), lamps = city.lamps.map(a => a.map(m => m.upload(gl))), actors = createActors(gl, city), audio = createAudio();
const water = (() => { const m = new G.Mesh(); m.quad([-2500, -1.6, 1300], [3000, -1.6, 1300], [3000, -1.6, QUAY], [-2500, -1.6, QUAY], 0, [1, 1, 1]); return m.upload(gl); })();
const AT = ['aPos', 'aNor', 'aUV', 'aLayer', 'aCol', 'aEm', 'aNight'];
const P = { ring: G.program(gl, G.RING_VS, G.RING_FS, ['aPos']), world: G.program(gl, G.WORLD_VS, G.WORLD_FS, AT), room: G.program(gl, G.WORLD_VS, G.ROOM_FS, AT), water: G.program(gl, G.WORLD_VS, G.WATER_FS, AT), sky: G.program(gl, G.SKY_VS, G.SKY_FS, ['aPos']), halo: G.program(gl, G.HALO_VS, G.HALO_FS, ['aPos', 'aCor', 'aCol']), blob: G.program(gl, G.BLOB_VS, G.BLOB_FS, ['aPos']) };
const vbuf = (data, sizes) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); const st = sizes.reduce((a, b) => a + b) * 4; let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o); o += n * 4; }); gl.bindVertexArray(null); return v; };
const CORN = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], quad = vbuf(CORN.flat(), [2]);
const post = G.createPost(gl), halo = vbuf(city.halos.flatMap(h => CORN.flatMap(c => [h.x, h.y, h.z, ...c, ...h.c, h.s])), [3, 2, 4]), haloN = city.halos.length * 6;

const ring = vbuf(Array.from({ length: 48 }, (_, i) => [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].flatMap(([a, y]) => [(i + a) / 48 * Math.PI * 2, y])).flat(), [2]);

// ---------- player and input ----------
const player = { x: LX + .6, y: .15, z: -6.5, vy: 0, yaw: 0, pitch: -.1, ground: true, bob: 0 };
const keys = {}; let playing = false, hour = 16.3, last = performance.now(), subT = 0, showBig = false, zoom = 0, fov = 1.18, stepAcc = 0, elapsed = 0;
const menu = $('menu'), sub = $('sub'), say = (s, t = 4) => { sub.textContent = s; subT = t; };
const ride = createDriving({ player, city, actors, audio, say }), shops = createInteriors({ player, city, actors, audio }), meal = createMeal({ audio }), body = createBody({ player, city, actors, shops, meal }), tutorial = createTutorial($('teach')), dialog = createDialog($('talk'));
const taxi = createTaxi({ player, city, actors, ride, audio, say, paid: n => quest.paid(n) }), guide = createGuide({ player, city, actors, say }), bobi = createBobi({ body, player, city, actors, audio, say }), quest = createQuest({ body, player, city, actors, shops, ride, taxi, guide, bobi, audio, dialog, say }); let goal = null; const tram = createTram({ gl, player, actors, city, audio, say });
if (quest.state.stage !== 'ask') tutorial.skip();
let roomGL = null; // GPU copies of the one room being visited
shops.on(e => { if (e.type === 'sleep' && quest.slept()) return; if (e.type === 'sleep') { hour = 7; say('早晨！\nDobré ráno.'); } if (e.type !== 'enter' && e.type !== 'exit') return; if (roomGL) for (const k of ['mesh', 'fan']) G.freeMesh(gl, roomGL[k]); roomGL = null; if (e.type === 'enter') { roomGL = { mesh: e.room.mesh.upload(gl), fan: e.room.fan.upload(gl) }; e.room.mesh = e.room.fan = null; } hudT = 0; queueMicrotask(body.reset); });
// What F would do right now: use something indoors (door, lift, bed), enter a door or take a vehicle, whichever is nearer and more in front.
function target() {
  if (ride.car || tram.riding || meal.busy) return null; if (shops.room) return shops.here(); if (bobi.busy) return null; const lift = tram.here(); if (lift) return lift;
  const c = ride.nearest(), d = shops.nearest(), aim = (x, z) => { x -= player.x; z -= player.z; return (-Math.sin(player.yaw) * x - Math.cos(player.yaw) * z) / (Math.hypot(x, z) || 1); };
  if (d && (!c || shops.gap(d) - aim(d.x, d.z) * 1.2 <= ride.gap(c) - aim(c.x, c.z) * 1.2)) return { door: d, text: `Vojsť dnu: ${SHOPS[d.type][0]}` };
  return c ? { car: c, text: `Nastúpiť: ${NAMES[c.k][0].toLowerCase()}` } : null;
}
let begun = false; // the game has started at least once
function start() { playing = begun = true; menu.style.display = 'none'; menu.className = ''; if (navigator.userActivation?.hasBeenActive ?? true) audio.init(); const p = canvas.requestPointerLock?.(); p?.catch?.(() => { }); }
const grab = () => { canvas.requestPointerLock?.()?.catch?.(() => { }); }; let pausedAt = 0;
function pause() { playing = false; pausedAt = performance.now(); menu.style.display = 'flex'; $('go').textContent = 'Pokračovať'; for (const k in keys) keys[k] = false; audio.pause(); }
$('go').addEventListener('click', start); $('home').addEventListener('click', () => { location.href = './'; });
$('again').addEventListener('click', e => { const a = e.currentTarget; if (!a.dataset.sure) { a.dataset.sure = 1; a.textContent = 'Naozaj? Peniaze aj mapa sa stratia. Klikni ešte raz.'; return; } quest.reset(); location.reload(); });
addEventListener('wheel', e => { if (playing && dialog.active) dialog.wheel(e.deltaY); });
for (const e of ['mousedown', 'keydown']) addEventListener(e, () => { if (playing) audio.init(); }, { once: true }); // browsers allow sound only after a click or key
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing) pause(); });
const look = (dx, dy) => { ride.look(); tutorial.did('look', Math.abs(dx) + Math.abs(dy)); player.yaw -= dx * .002 * fov; player.pitch = clamp(player.pitch - dy * .002 * fov, -1.5, 1.5); };
addEventListener('mousemove', e => { if (!playing || dialog.active || meal.busy) return; if (document.pointerLockElement) look(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); else if (document.hasFocus()) look(clamp(e.movementX, -60, 60), clamp(e.movementY, -60, 60)); });
addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mousedown', e => { if (!playing) return; if (dialog.active) { if (!document.pointerLockElement) canvas.requestPointerLock?.()?.catch?.(() => { }); if (e.button === 0) dialog.next(); return; } if (e.button === 2) { zoom = 1; return; } if (!document.pointerLockElement) canvas.requestPointerLock?.()?.catch?.(() => { }); });
addEventListener('mouseup', e => { if (e.button === 2) zoom = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('keydown', e => {
  if (!playing) { if (e.code === 'Enter' && document.activeElement?.closest('#menu button')) return; if (e.code === 'Enter' || e.code === 'Escape' && !e.repeat && performance.now() - pausedAt > 300) start(); return; } // the Escape that paused must not resume as well
  if (e.code !== 'Escape' && !document.pointerLockElement) grab(); // after Escape the browser gives the mouse back only on the next key or click
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (dialog.active) { if (e.code === 'Escape' && !document.pointerLockElement) pause(); else if (!e.repeat) dialog.key(e.code); return; }
  keys[e.code] = true; if (e.repeat) return; if (e.code === 'Enter') tutorial.skip();
  if (e.code === 'Escape' && !document.pointerLockElement) pause();
  if (e.code === 'KeyT') hour = (hour + 1) % 24; if (e.code === 'KeyM' && !quest.state.map) say('Mapu ešte nemám. Predávajú ju v potravinách.', 3); else if (e.code === 'KeyM') { showBig = !showBig; $('big').style.display = showBig ? 'block' : 'none'; }
  if (e.code === 'KeyN') say(audio.toggle() ? 'Zvuk zapnutý' : 'Zvuk vypnutý', 1.5);
  if (e.code === 'KeyF') { if (ride.car) { if (ride.exit()) body.reset(); } else if (!shops.busy && !meal.busy) { const t = target(); if (t) { sub.textContent = ''; t.use ? t.use() : t.door ? shops.enter(t.door) : (ride.chase = body.third, ride.enter(t.car)); } } }
  if (bobi.busy || meal.busy) return;
  if (tram.riding) { if (e.code === 'KeyC') tram.chase = !tram.chase; return; }
  if (e.code === 'KeyC' && !ride.car) { tutorial.did('view'); body.third = !body.third; body.d = .9; if (body.third) player.pitch = Math.min(player.pitch, -.1); }
  if (e.code === 'KeyC' && ride.car) { body.third = ride.chase = !ride.chase; player.yaw = ride.car.a + Math.PI; player.pitch = ride.chase ? -.12 : -.04; } if (e.code === 'KeyH' && ride.car) audio.horn(); if (e.code === 'KeyE' && ride.car) taxi.repeat();
  if (e.code === 'KeyE' && !ride.car && !shops.room && !shops.busy && guide.near()) guide.go();
  else if (e.code === 'KeyE' && !ride.car && !shops.busy && player.ground) { const p = facing(); if (p) { for (const k in keys) keys[k] = false; zoom = 0; sub.textContent = ''; quest.talk(p); } }
});
function facing() { if (bobi.busy || meal.busy) return null; let best = null, bd = 2.7; for (const p of shops.room ? shops.room.people : actors.peds) { const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz); if (d < bd && (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d > .6) { bd = d; best = p; } } return best; }

function move(dt) {
  if (shops.busy) return; const inside = shops.room;
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), run = keys.ShiftLeft || keys.ShiftRight;
  const oz = player.z; player.yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * 1.9 * dt;
  const n = Math.hypot(f, s) || 1, v = (run ? 9 : 4) * dt / n, sy = Math.sin(player.yaw), cy = Math.cos(player.yaw), r = .36;
  player.x += (-sy * f + cy * s) * v; player.z += (-cy * f - sy * s) * v;
  if (keys.Space && player.ground) { player.vy = 5.4; player.ground = false; tutorial.did('jump'); }
  const near = inside ? inside.solids : city.near(player.x, player.z);
  const push = (x0, z0, x1, z1) => { const cx = clamp(player.x, x0, x1), cz = clamp(player.z, z0, z1), dx = player.x - cx, dz = player.z - cz, d = Math.hypot(dx, dz); if (d >= r) return; if (d > 1e-5) { player.x = cx + dx / d * r; player.z = cz + dz / d * r; } else { const e = [player.x - x0, x1 - player.x, player.z - z0, z1 - player.z], k = e.indexOf(Math.min(...e)); if (k === 0) player.x = x0 - r; else if (k === 1) player.x = x1 + r; else if (k === 2) player.z = z0 - r; else player.z = z1 + r; } };
  for (let i = 0; i < 2; i++) for (const b of near) if (b.y1 > player.y + .45 && b.y0 < player.y + 1.75) push(b.x0, b.z0, b.x1, b.z1);
  if (inside) for (const p of inside.people) { const dx = player.x - p.x, dz = player.z - p.z, d = Math.hypot(dx, dz), q = p.sit ? .5 : .6; if (d < q && d > .01) { player.x = p.x + dx / d * q; player.z = p.z + dz / d * q; } }
  if (inside) { for (let i = 0; i < 2; i++) for (const b of near) push(b.x0, b.z0, b.x1, b.z1); return fall(dt, 0, f || s, v * n, run); }
  for (const c of actors.cars) if (Math.hypot(player.x - c.x, player.z - c.z) < c.hl + 1.5 && player.y < (c.k === 'bus' ? 4.3 : 1.35)) for (const [x, z] of circles(c)) { const dx = player.x - x, dz = player.z - z, d = Math.hypot(dx, dz) || .01, q = c.hw + r * .8; if (d < q) { player.x = x + dx / d * q; player.z = z + dz / d * q; } }
  for (const p of actors.peds) { const dx = player.x - p.x, dz = player.z - p.z, d = Math.hypot(dx, dz); if (!p.up && d < .6 && d > .01 && player.z > L5 && Math.abs(player.y - city.groundY(p.x, p.z)) < 1.5) { player.x = p.x + dx / d * .6; player.z = p.z + dz / d * .6; } }
  const pier = player.x > PIER[0] + .5 && player.x < PIER[1] - .5; player.x = clamp(player.x, -RW - SW + r, EX + RW + SW - r); player.z = Math.min(player.z, pier ? PIER[2] - .8 : QUAY - .8);
  if (player.z < L0 + r) { // north: only the stepped market, path and terrace are open
    const dx = player.x - LX, lim = w => { player.x = LX + clamp(dx, -w, w); };
    if (player.z < L3 + .6 || oz < L3 + .6) { // the pilgrims' steps and the temple terrace
      if (player.z > L3 + .6); else if (player.z > L4) { if (Math.abs(dx) <= 2.15); else if (oz >= L3 + .6) player.z = L3 + .6; else if (oz <= L4) player.z = L4 - .01; else lim(2.15); } else if (oz > L4 && Math.abs(dx) > 2.6) player.z = L4 + .01; else { lim(25); player.z = Math.max(player.z, L5 + 1); }
    } else if (player.z < L2) lim(14.4); else if (player.z < L1) { if (Math.abs(dx) <= 2.15); else if (oz <= L2) player.z = L2 - .01; else if (oz >= L1) player.z = L1 + .01; else lim(2.15); } else if (Math.abs(dx) > 6.6) { if (oz >= L0 + r - .02) player.z = L0 + r; else lim(6.6); }
  }
  let gy = city.groundY(player.x, player.z);
  for (const b of near) if (b.y1 <= player.y + .5 && b.y1 > gy && player.x > b.x0 - .2 && player.x < b.x1 + .2 && player.z > b.z0 - .2 && player.z < b.z1 + .2) gy = b.y1;
  for (const c of actors.cars) if (c.k !== 'bus' && player.y >= 1.35 && Math.hypot(player.x - c.x, player.z - c.z) < 1.4) gy = Math.max(gy, 1.42);
  fall(dt, gy, f || s, v * n, run);
}
function fall(dt, gy, walking, dist, run) {
  player.vy -= 15 * dt; player.y += player.vy * dt;
  if (player.y <= gy) { player.y = gy; player.vy = 0; player.ground = true; } else if (player.ground && player.y - gy < .55) { player.y = gy; player.vy = 0; } else player.ground = false;
  if (walking && player.ground) { tutorial.did(run ? 'run' : 'walk', dist); player.bob += dist; stepAcc += dist; if (stepAcc > (run ? 2.3 : 1.55)) { stepAcc = 0; audio.step(); } }
}

// ---------- HUD ----------
const MS = 2, mapC = document.createElement('canvas'), OX = 30, OZ = 370; mapC.width = (EX + 60) * MS; mapC.height = (PIER[2] + OZ + 15) * MS;
{ const c = mapC.getContext('2d'); c.scale(MS, MS); c.translate(OX, OZ); c.fillStyle = '#2c5b6b'; c.fillRect(-OX, -OZ, 999, 1999); c.fillStyle = '#4a463f'; c.fillRect(-OX, -23, EX + 60, QUAY + 23); c.fillStyle = '#3d5733'; c.fillRect(-OX, -OZ, EX + 60, OZ - 23); c.fillStyle = '#7c5a48'; c.fillRect(LX - 21, L1, 42, 112); c.fillStyle = '#cbbf9f'; c.fillRect(LX - 7, L1, 14, 113); c.fillRect(LX - 2.5, L2, 5, L1 - L2); c.fillRect(LX - 15, L3, 30, 21); c.strokeStyle = '#1c1a18'; c.lineWidth = 2.4; for (const dash of [[], [1.2, 2.4]]) { c.setLineDash(dash); c.beginPath(); for (let z = L0; z >= TRAM.z1; z -= 4) c.lineTo(tramTrack(z).x, z); c.stroke(); c.strokeStyle = '#e8cf86'; c.lineWidth = 1.4; } c.setLineDash([]); c.fillStyle = '#b7ad97'; c.fillRect(-9, -9, EX + 18, QUAY + 9); c.fillRect(PIER[0], QUAY, 14, 40); c.fillStyle = '#6d6a66'; c.fillRect(-RW, -RW, EX + 10, EZ + 10); for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { c.fillStyle = i === 2 && j === 2 ? '#6e9450' : '#b7ad97'; c.fillRect(i * PX + RW, j * PZ + RW, PX - 10, PZ - 10); } for (const f of foot) { c.fillStyle = '#7c5a48'; c.fillRect(f[0], f[1], f[2] - f[0], f[3] - f[1]); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 6px "Trebuchet MS","Microsoft JhengHei"'; c.fillStyle = '#fff'; for (let j = 0; j <= NJ; j++) STREETS[j].forEach((t, k) => c.fillText(t, (2.5 + k) * PX, j * PZ, PX - 12)); /* between the junctions, which the names of the other streets run across */ for (let i = 0; i <= NI; i++) { c.save(); c.translate(i * PX, EZ / 2 - 26); c.rotate(-Math.PI / 2); c.fillText(STREETS[6 + i].join('  '), 0, 0); c.restore(); }
  c.fillStyle = '#ffe08a'; for (const [t, x, z] of [['LOOKOUT 瞭望台', LX, -341], ['STEP MARKET 石級街市', LX, -65], ['PEAK TRAM 山頂纜車', LX + 66, -150], ['TEMPLE 廟', 160, 119], ['NIGHT MARKET 夜市', 96, 182], ['ESTATE 屋邨', 288, 78], ['CLOCK TOWER 鐘樓', 114, 277], ['FERRY PIER 碼頭', 203, 308], ['TAXI 的士', TAXI.x + 21, TAXI.z + 3]]) { c.strokeStyle = '#000'; c.lineWidth = 1.5; c.strokeText(t, x, z); c.fillText(t, x, z); }
  const tag = (x, z) => { c.fillStyle = '#ff3d78'; c.strokeStyle = '#fff'; c.lineWidth = .8; c.beginPath(); c.roundRect(x - 4, z - 4, 8, 8, 1.6); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '900 7px "Trebuchet MS"'; c.fillText('H', x, z + .5); }; for (const h of city.hotels) tag(h.x - h.nx * 6, h.z - h.nz * 6);
  tag(-20, -352); c.textAlign = 'left'; c.font = '700 7px "Trebuchet MS","Microsoft JhengHei"'; c.fillText('HOTEL 酒店', -13, -351.5); }
const big = $('big'), mini = $('mini').getContext('2d'); big.width = mapC.width; big.height = mapC.height;
const arrow = (c, s) => { c.fillStyle = '#ff3355'; c.strokeStyle = '#fff'; c.lineWidth = s * .2; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * .7, s * .8); c.lineTo(0, s * .4); c.lineTo(-s * .7, s * .8); c.closePath(); c.fill(); c.stroke(); };
let hudT = 0, streetNow = '';
function hud(dt) {
  const px = shops.room ? shops.door.x : player.x, pz = shops.room ? shops.door.z : player.z, pyaw = shops.room ? shops.yaw() : player.yaw; // indoors the maps show the doorway
  $('fade').style.opacity = shops.fade; tutorial.update(dt, playing && !dialog.active && !ride.car && !shops.busy);
  if ((subT -= dt) < 0) sub.textContent = '';
  mini.save(); mini.fillStyle = pz < 0 ? '#3d5733' : '#2c5b6b'; /* the temple is on no map */ mini.fillRect(0, 0, 170, 170); mini.translate(85, 85); mini.rotate(pyaw); mini.scale(.75, .75); mini.drawImage(mapC, -(px + OX) * MS, -(pz + OZ) * MS); mini.restore(); mini.save(); mini.translate(85, 85); arrow(mini, 8); mini.restore();
  if (showBig) { const c = big.getContext('2d'); c.drawImage(mapC, 0, 0); c.save(); c.translate((px + OX) * MS, Math.max(18, (pz + OZ) * MS)); c.rotate(-pyaw); arrow(c, 13); c.restore(); if (goal?.at) { c.fillStyle = '#ffd35c'; c.strokeStyle = '#000'; c.lineWidth = 4; c.beginPath(); c.arc((goal.at.x + OX) * MS, (goal.at.z + OZ) * MS, 10, 0, 7); c.fill(); c.stroke(); } }
  goal = quest.goal();
  if ((hudT -= dt) > 0) return; hudT = .2;
  $('dot').style.display = dialog.active ? 'none' : 'block'; $('mini').style.display = quest.state.map ? 'block' : 'none'; { const g = $('goal'), s = quest.state, on = begun && !tutorial.active, t = on ? `<small>ÚLOHA</small>${goal.text}${s.hired || s.money ? `<b>$${s.money}</b>` : ''}` : ''; if (g.dataset.t !== t) { g.dataset.t = t; g.innerHTML = t; } }
  $('clock').textContent = `${String(hour | 0).padStart(2, '0')}:${String((hour % 1) * 60 | 0).padStart(2, '0')}`; { const t = playing && !shops.busy && target(), sp = $('speed'); $('hint').textContent = !playing || ride.car || shops.busy || dialog.active ? '' : tram.riding ? 'C  pohľad      Myš  obzerať sa' : [t && 'F  ' + t.text, !shops.room && guide.near() ? 'E  Ísť za Mingom' : facing() && 'E  Rozprávať sa'].filter(Boolean).join('      '); sp.style.display = ride.car ? 'block' : 'none'; sub.style.bottom = ride.car && !ride.chase ? '66%' : '13%'; if (ride.car) sp.innerHTML = `${Math.round(ride.kmh || 0)}<small> km/h</small><i>F vystúpiť &nbsp; C pohľad &nbsp; Medzerník ručná brzda &nbsp; H klaksón${taxi.fare?.way ? ' &nbsp; E kam teraz?' : ''}</i>`; }
  const s = tram.riding ? ['Peak Tram', '山頂纜車'] : shops.room ? shops.room.name : placeName(player.x, player.z);
  if (s[0] !== streetNow) { streetNow = s[0]; $('street').innerHTML = `${s[0]}<small>${s[1]}</small>`; }
}

// ---------- rendering ----------
const set = (u, k, v) => { if (!u[k]) return; if (typeof v === 'number') gl.uniform1f(u[k], v); else v.length === 16 ? gl.uniformMatrix4fv(u[k], false, v) : v.length === 3 ? gl.uniform3fv(u[k], v) : gl.uniform2fv(u[k], v); };
const use = (p, o) => { gl.useProgram(p.p); for (const k in o) set(p.u, k, o[k]); return p.u; };
const mesh = m => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0); };
const decals = (u, list) => { for (const [x, y, z, r, sx, sz] of list) { const c = Math.cos(r), n = Math.sin(r); set(u, 'uM', new Float32Array([c * sx, 0, -n * sx, 0, 0, 1, 0, 0, n * sz, 0, c * sz, 0, x, y, z, 1])); gl.drawArrays(gl.TRIANGLES, 0, 6); } };
const size = () => { const h = Math.min(720, innerHeight), w = Math.round(h * innerWidth / innerHeight); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } return [w, h]; }; // 2001-ish resolution
function renderRoom(eye, yaw, pitch) { // the room and its people, nothing of the city
  const [w, h] = size(), r = shops.room, V = G.viewProj(eye, yaw, pitch, fov, w / h, .07, 60);
  post.begin(w, h); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.depthFunc(gl.LEQUAL); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  const u = use(P.room, { uVP: V.m, uAmb: [.26, .25, .24], uDyn: 0, uDyn2: 0, uSwing: 0, uSteer: 0, uBrake: 0, uGloss: 0 }); mesh(roomGL.mesh);
  const one = (m, M, o) => { set(u, 'uM', M); set(u, 'uTint1', o.t1 || [1, 1, 1]); set(u, 'uTint2', o.t2 || [1, 1, 1]); set(u, 'uSwing', o.swing || 0); set(u, 'uSteer', o.steer || 0); set(u, 'uLocal', o.light || [0, 0, 0]); mesh(m); };
  set(u, 'uDyn', 1); set(u, 'uDyn2', 1); for (const f of r.fans) one(roomGL.fan, G.modelMat(f.x, f.y, f.z, f.ph + elapsed * f.sp), { light: r.sample(f.x, f.y - .3, f.z) });
  const blobs = []; for (const p of r.people) { if (Math.hypot(p.x - eye[0], p.z - eye[2]) < .6) continue; one((p.sit ? actors.models.sit : actors.models.peds)[p.kind][p.v], G.modelMat(p.x, p.moving ? Math.abs(Math.sin(p.ph * .5)) * .03 : 0, p.z, p.a, p.size), { t1: p.t1, t2: p.t2, swing: p.moving ? Math.sin(p.ph * .5) * .55 : 0, steer: p.moving ? Math.cos(p.ph * .5) : 0, light: r.sample(p.x, 1.35, p.z) }); blobs.push([p.x, .012, p.z, 0, .45, .45]); }
  const me = body.figure(); if (me) { const M = G.modelMat(me.x, me.y, me.z, me.a, me.size), e = me.meal, light = r.sample(me.x, 1.35, me.z); one(actors.models[e?.figure || 'hero'], M, { ...me, light }); if (e?.thing) one(actors.models[e.thing], inHand(M, e.at, e.tip), { light }); const h = bobi.perch(me); if (h) one(actors.models[h.mesh], G.modelMat(h.x, h.y, h.z, h.a), { light: r.sample(me.x, 1.35, me.z) }); blobs.push([me.x, .012, me.z, 0, .45, .45]); }
  gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const q = use(P.blob, { uVP: V.m }); gl.bindVertexArray(quad); gl.uniform4f(q.uCol, 0, 0, 0, .5); decals(q, blobs);
  gl.depthMask(true); post.end(quad, .35, elapsed);
}
const stats = { indices: world.count, chunks: city.chunks.length, drawn: 0, calls: 0, halos: city.halos.length, cars: actors.cars.length, peds: actors.peds.length }; // drawn, calls: the city in the last frame
function render(eye, yaw, pitch) {
  const [w, h] = size();
  const hc = ride.car, hs = hc ? [Math.sin(hc.a), Math.cos(hc.a)] : [0, 1];
  post.begin(w, h); gl.viewport(0, 0, w, h); const V = G.viewProj(eye, yaw, pitch, fov, w / h, .16, 3200);
  // sunrise 06:15, sunset 18:30; el = sun elevation, negative at night
  const a = (hour - 6.25) / 12.25 * Math.PI, el = hour >= 6.25 && hour <= 18.5 ? Math.sin(a) : -Math.sin(((hour - 18.5 + 24) % 24) / 11.75 * Math.PI);
  const day = smooth(-.1, .3, el), night = 1 - smooth(-.12, .24, el), dusk = Math.exp(-el * el / (el < 0 ? .004 : .03));
  const sun = [Math.cos(a), Math.max(el, -.2) + .02, .32], zen = mix3([.022, .066, .25], [.25, .45, .7], day), hz = mix3([.1, .2, .47], [.74, .75, .71], day), hor = [hz[0] + dusk * .34, hz[1] + dusk * .1, hz[2] - dusk * .02];
  const U = { uVP: V.m, uEye: eye, uZen: zen, uHor: hor, uSun: sun, uNight: night, uTime: elapsed, uFog: .00045 + .00045 * day, uSunC: [day * .9 + dusk * .4, day * .76 + dusk * .16, day * .58].map(v => v * smooth(-.04, .1, el)), uAmb: mix3([.15, .19, .36], [.58, .57, .56], day).map((v, i) => v + dusk * [.12, .05, .03][i]), uR: V.r, uU: V.u, uB: V.b, uHead: hc ? 1 : 0, uHeadP: hc ? [hc.x + hs[0] * hc.hl, .75 + hc.y, hc.z + hs[1] * hc.hl] : [0, 0, 0], uHeadD: [hs[0] * .995, -.09, hs[1] * .995] };
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.depthFunc(gl.LEQUAL);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  const F = G.frustum(V.m); let u = use(P.world, { ...U, uDyn: 0, uDyn2: 0 }); Object.assign(stats, G.drawChunks(gl, world, city.chunks, F, eye, Math.max(1, Math.tan(.59) / V.tan)));
  const sg = actors.signal(); [sg.ew, sg.ns].forEach((k, i) => mesh(lamps[i][k]));
  set(u, 'uDyn', 1); set(u, 'uDyn2', 1); const blobs = [], beams = [];
  const D = (m, M, o) => { set(u, 'uM', M); set(u, 'uTint1', o.t1 || [1, 1, 1]); set(u, 'uTint2', o.t2 || [1, 1, 1]); set(u, 'uSwing', o.swing || 0); set(u, 'uLocal', o.light); set(u, 'uGloss', o.gloss || 0); set(u, 'uSteer', o.steer || 0); set(u, 'uBrake', o.brake || 0); mesh(m); }; actors.draw(eye, F, D, blobs, beams, ride); tram.draw(D, F, eye);
  const me = !ride.car && !tram.riding && body.figure(); if (me) { const M = G.modelMat(me.x, me.y, me.z, me.a, me.size), e = me.meal, light = city.sample(me.x, me.y + 1.4, me.z); D(actors.models[e?.figure || 'hero'], M, { ...me, light }); if (e?.thing) D(actors.models[e.thing], inHand(M, e.at, e.tip), { light }); const h = bobi.perch(me); if (h) D(actors.models[h.mesh], G.modelMat(h.x, h.y, h.z, h.a), { light: city.sample(me.x, me.y + 1.4, me.z) }); blobs.push([me.x, city.groundY(me.x, me.z) + .06, me.z, 0, .45, .45]); }
  use(P.water, { ...U, uDyn: 0 }); mesh(water);
  use(P.sky, { ...U, uTan: [V.tan * w / h, V.tan] }); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 6);
  gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); u = use(P.blob, U); gl.bindVertexArray(quad);
  gl.uniform4f(u.uCol, 0, 0, 0, .6); decals(u, blobs); if (night > .05) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.uniform4f(u.uCol, 1, .86, .55, .3 * night); decals(u, beams); }
  for (const spot of [taxi.spot(), bobi.spot()]) if (spot) { const y = city.groundY(spot.x, spot.z) + .05, c = spot.c || [1, .78, .12]; gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(quad); u = use(P.blob, U); gl.uniform4f(u.uCol, ...c, .45); decals(u, [[spot.x, y, spot.z, 0, spot.r, spot.r]]); use(P.ring, { uVP: V.m, uAt: [spot.x, y, spot.z], uR: spot.r * (1 + Math.sin(elapsed * 4) * .04), uC: c }); gl.bindVertexArray(ring); gl.drawArrays(gl.TRIANGLES, 0, 288); }
  if (night > .02) { gl.blendFunc(gl.ONE, gl.ONE); use(P.halo, U); gl.bindVertexArray(halo); gl.drawArrays(gl.TRIANGLES, 0, haloN); }
  gl.depthMask(true); post.end(quad, night, elapsed);
}
function face(dt) { // while talking, the camera and the body turn to the other person
  const p = dialog.person, near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), a = Math.atan2(p.x - player.x, p.z - player.z), k = Math.min(1, dt * 6); player.yaw += near(player.yaw, a + Math.PI - (body.third ? -.5 : 0)) * k; player.pitch += ((p.duck ? -.3 : -.06) - player.pitch) * k; body.update(dt); body.a += near(body.a, a) * k;
}
function tick(dt) {
  fov += ((dialog.active || meal.busy ? .95 : zoom ? .45 : ride.car ? 1.22 + Math.min(.16, (ride.kmh || 0) * .0013) : 1.18) - fov) * Math.min(1, dt * 9);
  elapsed += dt; hour = (hour + dt / 60) % 24; const n = Math.ceil(dt / .034); for (let i = 0; i < n; i++) { if (playing) { if (ride.car) ride.update(dt / n, keys); else if (tram.riding) { if (tram.update(dt / n)) body.reset(); } else if (meal.busy) body.perform(dt / n); else if (dialog.active) face(dt / n); else { move(dt / n); body.update(dt / n); } } if (!shops.room && actors.update(dt / n, player).horn && playing) audio.horn(); } // the street waits while the player is in a shop
  if (playing) { dialog.update(dt); if (!shops.room) { taxi.update(dt, quest.state.hired); guide.update(dt, !!ride.car || tram.riding); } if (!shops.room) { if (bobi.update(dt, quest.state.stage, !!ride.car || tram.riding)) quest.arrived(); } quest.update(dt, !tutorial.active); shops.update(dt); } if (shops.room) { if (playing) audio.indoors(shops.room.type); return; }
  const pl = actors.plane, pd = Math.hypot(pl.x - player.x, pl.y - player.y, pl.z - player.z), md = Math.min(...city.music.map(m => Math.hypot(m[0] - player.x, m[1] - player.z)));
  if (playing) audio.update(smooth(EZ - 25, QUAY, player.z), pl.on ? smooth(620, 60, pd) : 0, smooth(48, 8, md));
}
function draw() {
  if (tram.riding) return render(tram.eye(), player.yaw, player.pitch);
  if (body.third && !ride.car && (playing || begun)) return shops.room ? renderRoom(body.eye(), player.yaw, player.pitch) : render(body.eye(), player.yaw, player.pitch);
  if (shops.room) renderRoom([player.x, player.y + 1.62 + (playing ? Math.abs(Math.sin(player.bob * 1.9)) * .04 : 0), player.z], player.yaw, player.pitch); else if (ride.car) render(ride.eye(), player.yaw, player.pitch); else if (playing) render([player.x, player.y + 1.66 + Math.abs(Math.sin(player.bob * 1.9)) * .05, player.z], player.yaw, player.pitch); else if (elapsed && begun) render([player.x, player.y + 1.66, player.z], player.yaw, player.pitch); else render([LX + Math.sin(elapsed * .15) * .8, pathY(-8 - (elapsed * .9) % 90) + 2.3, -7 - (elapsed * .9) % 90], Math.sin(elapsed * .2) * .12, .1); }
function frame(t) { const dt = Math.min(.1, (t - last) / 1000); last = t; tick(dt); draw(); hud(dt); requestAnimationFrame(frame); }
start(); requestAnimationFrame(frame);
window.game = { meal, bobi, tram, tutorial, dialog, taxi, guide, quest, body, ride, shops, target, player, actors, city, keys, tick, draw, get hour() { return hour; }, set hour(v) { hour = v; }, stats };
