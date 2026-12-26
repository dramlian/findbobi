// The comic reader and the start menu. Saved in the browser: bobi.done = the story was read to the end, bobi.at = where the reader stopped.
import { createInk } from './ink.js';
import { paintPictures } from './pictures.js';
import { newMesh } from './figures.js';
import { PAGES as STORY, ENDING, cover } from './script.js';
const $ = id => document.getElementById(id), store = { get: k => { try { return localStorage.getItem('bobi.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('bobi.' + k, v); } catch { } } };
let ink; try { ink = createInk(paintPictures()); } catch (e) { $('menu').innerHTML = '<h2>Príbeh potrebuje WebGL 2. Zapni v prehliadači hardvérovú akceleráciu.</h2>'; throw e; }
const INK = '#0d0a14', ASPECT = 1.6, NS = 'http://www.w3.org/2000/svg', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const ending = location.hash === '#koniec', PAGES = ending ? ENDING : STORY, won = () => { try { return JSON.parse(store.get('quest')).stage === 'end'; } catch { return false; } }; // the game opens index.html#koniec after the last night
const flat = PAGES.map(p => p.flatMap(([h, slant, ...ps], r) => ps.map((d, i) => ({ d, r, i, ps, h, slant })))), steps = flat.flatMap((ps, p) => ps.flatMap(({ d }, n) => Array.from({ length: Math.max(1, d.say.length) }, (_, b) => ({ p, n, b }))));
let mode = 'menu', at = 0, page = null, live = null, frozen = 0;

// ---------- pictures ----------
const build = d => { if (d.black) return null; const m = newMesh(), s = d.build(m); s.mesh = m; return ink.load(s); };
const res = (w, h) => { const k = Math.min(2, Math.sqrt(3.2e6 / (w * h))); return [Math.round(w * k), Math.round(h * k)]; };
function effects(c, fx, w, h, t) {
  if (fx.rain) { c.strokeStyle = '#cfe6ffb0'; c.lineWidth = Math.max(1, h / 380); c.beginPath(); for (let i = 0; i < 110; i++) { const x = (i * 97.3 % 100) / 100 * w * 1.1, y = ((i * 53.7 % 100) / 100 + t * (1.1 + i % 5 * .12)) % 1.1 * h, l = h * (.05 + i % 4 * .015); c.moveTo(x - y * .12, y - l); c.lineTo(x - (y + l) * .12, y); } c.stroke(); }
  if (fx.burst) { const [x, y, col] = fx.burst, R = Math.hypot(w, h); c.fillStyle = col; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2 + Math.sin(i * 7) * .05, b = .012 + (i * 37 % 10) * .0028, r = h * (.42 + (i * 61 % 10) * .022); c.beginPath(); c.moveTo(x * w + Math.cos(a) * r, y * h + Math.sin(a) * r); c.lineTo(x * w + Math.cos(a - b) * R, y * h + Math.sin(a - b) * R); c.lineTo(x * w + Math.cos(a + b) * R, y * h + Math.sin(a + b) * R); c.fill(); } }
  if (fx.eyes) { const u = h * .05, k = t % 4 > 3.75 ? .1 : 1; for (const s of [-1, 1]) { c.fillStyle = '#cfe03a'; c.beginPath(); c.ellipse(w / 2 + s * u * 1.7, h * .36, u, u * k, 0, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.ellipse(w / 2 + s * u * 1.6, h * .36, u * .2, u * .8 * k, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(w / 2 + s * u * .5, h * .36 - u * .05); c.lineTo(w / 2 + s * u * 3.1, h * .36 - u * 1.15); c.lineTo(w / 2 + s * u * .5, h * .36 - u * 1.8); c.fill(); } }
  for (const [s, x, y, z, rot, col] of fx.sfx || []) { const pop = still ? 1 : 1 + .5 * Math.exp(-t * 9) * Math.cos(t * 22); let q = z * h; c.font = `400 ${q}px Impact,"Arial Black",sans-serif`; const tw = c.measureText(s).width; if (tw > w * .82) { q *= w * .82 / tw; c.font = `400 ${q}px Impact,"Arial Black",sans-serif`; } c.save(); c.translate(x * w, y * h); c.rotate(rot); c.scale(pop, pop); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = q * .2; c.strokeText(s, q * .04, q * .05); c.strokeText(s, 0, 0); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }
}
function paintPanel(v, t) {
  const { cv, c, poly, w, h, d } = v, W = cv.width, H = cv.height, k = W / w; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.beginPath(); poly.forEach(([x, y]) => c.lineTo(x * k, y * k)); c.closePath(); c.clip();
  if (d.black) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); } else c.drawImage(ink.draw(v.scene, d.cam, ...res(w, h), still ? 6 : t), 0, 0, W, H);
  if (d.fx) effects(c, d.fx, W, H, still ? 6 : t); c.restore(); c.beginPath(); poly.forEach(([x, y]) => c.lineTo(x * k, y * k)); c.closePath(); c.lineWidth = Math.max(3, page.h * .0055) * k; c.strokeStyle = INK; c.lineJoin = 'miter'; c.stroke();
}

// ---------- page layout: panels with slanted gutters ----------
function openPage(p) {
  closePage(); const h = Math.min(innerHeight - 56, (innerWidth - 24) / ASPECT), w = h * ASPECT, el = $('page'); el.innerHTML = ''; Object.assign(el.style, { width: w + 'px', height: h + 'px', left: (innerWidth - w) / 2 + 'px', top: Math.max(6, (innerHeight - h) / 2 - 10) + 'px' });
  const pad = h * .022, gap = h * .017, rows = PAGES[p], IW = w - pad * 2, IH = h - pad * 2 - gap * (rows.length - 1); let y = pad; const box = [];
  rows.forEach(([rh, slant, ...ps]) => { const H = IH * rh, sl = slant / 100 * w, total = ps.reduce((a, d) => a + d.w, 0), iw = IW - gap * (ps.length - 1); let x = pad; ps.forEach((d, i) => { const W = iw * d.w / total, a = i ? sl / 2 : 0, b = i < ps.length - 1 ? sl / 2 : 0, L = Math.min(x + a, x - a), R = Math.max(x + W + b, x + W - b); box.push({ x: L, y, w: R - L, h: H, poly: [[x + a - L, 0], [x + W + b - L, 0], [x + W - b - L, H], [x - a - L, H]], d }); x += W + gap; }); y += H + gap; });
  const back = document.createElementNS(NS, 'svg'); page = { p, w, h, el, box, svg: back, views: [], z: 1 };
}
function closePage() { if (live) ink.free(live.scene); live = null; page = null; }
function showPanel(n) {
  if (live) { ink.free(live.scene); live = null; }
  const b = page.box[n], cv = document.createElement('canvas'), k = Math.min(2, Math.max(1, devicePixelRatio || 1)), edge = Math.ceil(page.h * .004); cv.className = 'panel'; cv.width = Math.round(b.w * k); cv.height = Math.round(b.h * k); Object.assign(cv.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', outline: 'none', zIndex: 1 }); page.el.append(cv);
  live = { ...b, cv, c: cv.getContext('2d'), scene: build(b.d), t0: performance.now(), edge }; page.views[n] = live; paintPanel(live, 0);
}

// ---------- bubbles ----------
const node = (tag, at, into) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); into.append(e); return e; };
function showBubble(n, i) {
  const v = page.views[n], s = v.d.say[i]; if (!s) return; let [who, text, x, y, wide, tx, ty] = s; const loud = who[0] === '!', quiet = who[0] === '~', cap = who === 'cap'; if (loud || quiet) who = who.slice(1);
  const div = document.createElement('div'), f = page.h * .0235 * (loud ? 1.12 : quiet ? .95 : 1); div.className = 'text'; div.textContent = text; Object.assign(div.style, { fontSize: f + 'px', maxWidth: v.w * wide / 100 + 'px', left: v.x + v.w * x / 100 + 'px', top: v.y + v.h * y / 100 + 'px', zIndex: 3, fontStyle: quiet ? 'italic' : '' }); page.el.append(div);
  // tighten the box around the wrapped lines, then keep it on the page
  { const r = document.createRange(); r.selectNodeContents(div); const q = Math.max(...[...r.getClientRects()].map(c => c.width)); div.style.width = Math.ceil(q + 1) + 'px'; }
  const bw = div.offsetWidth, bh = div.offsetHeight, rx = cap ? bw / 2 + f * .6 : bw * .56 + f * .9, ry = cap ? bh / 2 + f * .35 : bh * .56 + f * .75, m = f * (loud ? -.9 : .3), cx = Math.max(Math.max(v.x, 0) + rx - m, Math.min(v.x + v.w - rx + m, v.x + v.w * x / 100)), cy = Math.max(v.y + ry - m, Math.min(v.y + v.h - ry + m, v.y + v.h * y / 100)); div.style.left = cx + 'px'; div.style.top = cy + 'px';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'text'); Object.assign(svg.style, { transform: 'none', zIndex: 2 }); page.el.append(svg); const lw = page.h * .0045, shapes = [];
  if (cap) { shapes.push(['rect', { x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2 }]); if (tx !== undefined) { const X = v.x + v.w * tx / 100, Y = v.y + v.h * ty / 100, up = Y < cy ? -1 : 1, bx = Math.max(cx - rx + f * 1.2, Math.min(cx + rx - f * 1.2, X)); const side = Math.abs(X - cx) > rx && Math.abs(Y - cy) < ry * 1.4, sx = X < cx ? -1 : 1; shapes.push(['polygon', { points: side ? `${cx + sx * rx * .9},${cy - f * .6} ${cx + sx * rx * .9},${cy + f * .6} ${X},${Y}` : `${bx - f * .6},${cy + up * ry * .8} ${bx + f * .6},${cy + up * ry * .8} ${X},${Y}` }]); } } // a caption can point at something too
  else {
    let T = null; if (tx !== undefined) T = [v.x + v.w * tx / 100, v.y + v.h * ty / 100]; else if (v.scene?.who?.[who]) { const q = ink.project(v.d.cam, v.w / v.h, 6, v.scene.who[who]); T = [v.x + q[0] * v.w, v.y + q[1] * v.h]; }
    if (loud) { const N = 26, pts = []; for (let k = 0; k < N * 2; k++) { const a = k / N * Math.PI, r = k % 2 ? 1.02 : 1.2 + (k * 7 % 5) * .025; pts.push(`${cx + Math.cos(a) * rx * r},${cy + Math.sin(a) * ry * r}`); } shapes.push(['polygon', { points: pts.join(' ') }]); }
    else { const N = 48, pts = []; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, e = .78, C = Math.cos(a), S = Math.sin(a); pts.push(`${cx + Math.sign(C) * Math.abs(C) ** e * rx},${cy + Math.sign(S) * Math.abs(S) ** e * ry}`); } shapes.push(['polygon', { points: pts.join(' ') }]); }
    if (T) { const dx = T[0] - cx, dy = T[1] - cy, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, edge = 1 / Math.hypot(ux / rx, uy / ry), offp = tx !== undefined, reach = offp ? l : edge + Math.max(f * .9, Math.min(f * 3.2, (l - edge) * .45)), q = f * .5, bx = cx + ux * edge * .7, by = cy + uy * edge * .7; shapes.push(['polygon', { points: `${bx - uy * q},${by + ux * q} ${bx + uy * q},${by - ux * q} ${cx + ux * reach},${cy + uy * reach}` }]); }
  }
  const id = 'c' + Math.random().toString(36).slice(2), g = node('g', { 'clip-path': `url(#${id})` }, svg), cp = node('clipPath', { id }, node('defs', {}, svg)); node('rect', { x: Math.max(0, v.x - f), y: Math.max(0, v.y - f), width: v.w + f * 2, height: v.h + f * 2 }, cp);
  for (const [t, a] of shapes) node(t, { ...a, fill: INK, stroke: INK, 'stroke-width': lw * 2, 'stroke-linejoin': 'round' }, g); for (const [t, a] of shapes) node(t, { ...a, fill: cap ? '#ffe486' : '#fff' }, g);
}

// ---------- reading ----------
function go(i) {
  const s = steps[i], was = steps[at], fwd = page && i === at + 1 && page.p === s.p; at = i; if (!ending) store.set('at', i);
  if (fwd) { if (s.n !== was.n) showPanel(s.n); showBubble(s.n, s.b); return; }
  openPage(s.p); for (let n = 0; n <= s.n; n++) { showPanel(n); if (n < s.n) paintPanel(live, 6); const N = n < s.n ? live.d.say.length - 1 : s.b; for (let b = 0; b <= N; b++) showBubble(n, b); }
}
function next() { if (at + 1 < steps.length) go(at + 1); else finish(); }
const home = () => { location.href = location.pathname; };
function finish() { if (ending) { $('end').querySelector('p').innerHTML = 'Bobi je doma.<br>Ďakujem, že si preňho išla až do Hongkongu.'; $('go').textContent = 'Pozrieť koniec znova'; $('go').onclick = () => read(0); $('back').onclick = home; } else { store.set('done', 1); store.set('at', 0); } mode = 'end'; closePage(); $('book').style.display = 'none'; $('end').style.display = 'flex'; }
function read(i) { mode = 'book'; freeCover(); $('menu').style.display = $('end').style.display = 'none'; $('book').style.display = 'block'; $('skip').style.display = store.get('done') ? 'block' : 'none'; go(i); }

// ---------- menu ----------
let cov = null; const freeCover = () => { if (cov) ink.free(cov.scene); cov = null; };
function menu() {
  mode = 'menu'; closePage(); freeCover(); $('book').style.display = $('end').style.display = 'none'; $('menu').style.display = 'flex'; const done = !!store.get('done'), i = saved();
  $('read').textContent = done && !i ? 'Prečítať príbeh znova' : i ? 'Pokračovať v príbehu' : 'Príbeh'; $('play').disabled = !done; $('play').innerHTML = done ? store.get('quest') ? 'Pokračovať v hre' : 'Hrať' : 'Hrať<small>Najprv zisti, čo sa stalo Bobimu.</small>';
  $('again').style.display = done && store.get('quest') ? '' : 'none'; $('again').textContent = 'Začať hru odznova'; delete $('again').dataset.sure;
  document.querySelector('#menu h2').textContent = won() ? 'zase doma' : 'stratený v\u00a0Hongkongu'; $('last').style.display = won() ? '' : 'none';
  const d = cover(done && !won()); cov = { d, scene: build(d), t0: performance.now() };
}
function saved() { const i = +store.get('at'); return Number.isInteger(i) && i > 0 && i < steps.length ? i : 0; }
const play = () => { location.href = 'game.html'; };
// a new game: forget the progress saved by src/quest.js; asks once more first
$('again').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.innerHTML = 'Naozaj odznova?<small>Peniaze aj mapa sa stratia. Klikni ešte raz.</small>'; return; } try { localStorage.removeItem('bobi.quest'); } catch { } play(); };
addEventListener('pageshow', e => { if (e.persisted && mode === 'menu') menu(); }); // back from the game
$('read').onclick = () => read(saved()); $('play').onclick = play; $('go').onclick = play; $('back').onclick = menu; $('skip').onclick = e => { e.stopPropagation(); e.currentTarget.blur(); finish(); };
$('book').addEventListener('click', next);
addEventListener('keydown', e => {
  if (mode === 'end' && e.code === 'Escape') return ending ? home() : menu(); if (mode !== 'book' || e.repeat) return;
  if (['Space', 'Enter', 'ArrowRight'].includes(e.code)) { e.preventDefault(); next(); } else if (e.code === 'ArrowLeft' && at) go(at - 1); else if (e.code === 'Escape') ending ? home() : menu();
  else if (e.code === 'KeyK' && e.shiftKey) finish(); // for testing: jump to the end without reading
});
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (mode === 'book') go(at); }, 150); });
function frame(now) {
  requestAnimationFrame(frame); if (window.story.hold || (still && (frozen = (frozen + 1) % 20))) return;
  if (mode === 'book' && live) paintPanel(live, (now - live.t0) / 1000);
  if (mode === 'menu' && cov) { const cv = $('cover'), [w, h] = res(innerWidth, innerHeight); if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; } cv.getContext('2d').drawImage(ink.draw(cov.scene, cov.d.cam, w, h, Math.max(0, now - cov.t0) / 1000), 0, 0, cv.width, cv.height); }
}
window.story = { go, read, menu, finish, steps, hold: false, get at() { return at; }, get mode() { return mode; } };
$('last').onclick = () => { location.hash = 'koniec'; location.reload(); };
if (ending) read(0); else menu(); requestAnimationFrame(frame);
