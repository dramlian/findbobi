// Minimal WebGL2 layer: math, mesh builder, shaders.
export const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const S = 16; // floats per vertex: pos3 nor3 uv2 layer1 col3 em1 night3
// Detail tiers: how far away a shape can be left out because it is only about a pixel thick. Tier 0 is always drawn.
export const TIER_FAR = [Infinity, 450, 150];
const tierOf = w => w <= .25 ? 2 : w <= .9 ? 1 : 0, mid = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
class Index { // growable triangle list; push takes three or six indices. k = detail tier per triangle, tier = the one being written
  constructor(n) { this.a = new Uint32Array(n); this.k = new Uint8Array(Math.ceil(n / 3) + 2); this.length = 0; this.tier = 0; }
  push(a, b, c, d, e, f) {
    let n = this.length; if (n + 6 > this.a.length) { const g = new Uint32Array(this.a.length * 2); g.set(this.a); this.a = g; const k = new Uint8Array(Math.ceil(g.length / 3) + 2); k.set(this.k); this.k = k; } const t = this.a, q = n / 3; this.k[q] = this.k[q + 1] = this.tier;
    t[n++] = a; t[n++] = b; t[n++] = c; if (d !== undefined) { t[n++] = d; t[n++] = e; t[n++] = f; } this.length = n;
  }
}
export class Mesh {
  constructor(room = 4096) { this.f = new Float32Array(S * room); this.n = 0; this.ix = new Index(room * 2); this.ex = [0, 0, 0]; this.oy = 0; }
  vert(p, nx, ny, nz, u, v, layer, c, em) {
    if ((this.n + 1) * S > this.f.length) { const g = new Float32Array(this.f.length * 2); g.set(this.f); this.f = g; }
    const f = this.f, o = this.n * S, e = this.ex;
    f[o] = p[0]; f[o + 1] = p[1] + this.oy; f[o + 2] = p[2]; f[o + 3] = nx; f[o + 4] = ny; f[o + 5] = nz; f[o + 6] = u; f[o + 7] = v;
    f[o + 8] = layer; f[o + 9] = c[0]; f[o + 10] = c[1]; f[o + 11] = c[2]; f[o + 12] = em; f[o + 13] = e[0]; f[o + 14] = e[1]; f[o + 15] = e[2];
    return this.n++;
  }
  // a,b,c,d = bottom-left, bottom-right, top-right, top-left seen from outside. uv=[left,top,right,bottom]
  quad(a, b, c, d, layer, col, uv = [0, 0, 1, 1], em = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.vert(a, nx, ny, nz, uv[0], uv[3], layer, col, em);
    this.vert(b, nx, ny, nz, uv[2], uv[3], layer, col, em); this.vert(c, nx, ny, nz, uv[2], uv[1], layer, col, em); this.vert(d, nx, ny, nz, uv[0], uv[1], layer, col, em);
    this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  box(x0, y0, z0, x1, y1, z1, col, layer = 0, em = 0, bottom = true) { const r = [x0, x1, z0, z1]; this.hexa(y0, r, y1, r, col, layer, em, bottom); }
  // tapered box: bottom rect b, top rect t, each [x0,x1,z0,z1]
  hexa(y0, b, y1, t, col, layer = 0, em = 0, bottom = true) {
    this.ix.tier = tierOf(mid(Math.max(b[1] - b[0], t[1] - t[0]), Math.abs(y1 - y0), Math.max(b[3] - b[2], t[3] - t[2])));
    const A = [b[0], y0, b[3]], B = [b[1], y0, b[3]], C = [b[1], y0, b[2]], D = [b[0], y0, b[2]];
    const E = [t[0], y1, t[3]], F = [t[1], y1, t[3]], G = [t[1], y1, t[2]], H = [t[0], y1, t[2]];
    this.quad(A, B, F, E, layer, col, undefined, em); this.quad(B, C, G, F, layer, col, undefined, em);
    this.quad(C, D, H, G, layer, col, undefined, em); this.quad(D, A, E, H, layer, col, undefined, em);
    this.quad(E, F, G, H, layer, col, undefined, em); if (bottom) this.quad(D, C, B, A, layer, col, undefined, em); this.ix.tier = 0;
  }
  // cylinder / cone between two points
  tube(p, q, r0, r1, sides, col, em = 0, caps = true) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l;
    const h = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    let a = [h[1] * d[2] - h[2] * d[1], h[2] * d[0] - h[0] * d[2], h[0] * d[1] - h[1] * d[0]]; const m = Math.hypot(...a); a = a.map(v => v / m);
    const b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
    const P = (c, r, k) => { const t = k / sides * Math.PI * 2, s = Math.sin(t) * r, o = Math.cos(t) * r; return [c[0] + a[0] * o + b[0] * s, c[1] + a[1] * o + b[1] * s, c[2] + a[2] * o + b[2] * s]; };
    this.ix.tier = tierOf(2 * Math.max(r0, r1));
    for (let k = 0; k < sides; k++) {
      const p0 = P(p, r0, k), p1 = P(p, r0, k + 1), q1 = P(q, r1, k + 1), q0 = P(q, r1, k);
      this.quad(p0, p1, q1, q0, 0, col, undefined, em);
      if (caps) { if (r1 > .001) this.quad(q0, q1, q, q, 0, col, undefined, em); if (r0 > .001) this.quad(p1, p0, p, p, 0, col, undefined, em); }
    }
    this.ix.tier = 0;
  }
  blob(x, y, z, rx, ry, rz, col, layer = 0, n = 7, m = 4, em = 0) {
    const P = (i, j) => { const a = i / n * Math.PI * 2, b = (j / m - .5) * Math.PI; return [x + Math.cos(a) * Math.cos(b) * rx, y + Math.sin(b) * ry, z - Math.sin(a) * Math.cos(b) * rz]; };
    this.ix.tier = tierOf(2 * mid(rx, ry, rz));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const k = .78 + .3 * j / m, c = [col[0] * k, col[1] * k, col[2] * k], a = P(i, j), b = P(i + 1, j), e = P(i + 1, j + 1), f = P(i, j + 1);
      j === 0 ? this.quad(a, e, f, f, layer, c, undefined, em) : this.quad(a, b, e, f, layer, c, undefined, em);
    }
    this.ix.tier = 0;
  }
  // smooth-shaded limb between two points; rz squashes the second axis
  limb(p, q, r0, r1, col, sides = 7, flat = 1, layer = 0, uv = [0, 0, 1, 0]) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
    const a0 = Math.abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0], k = a0[0] * d[0] + a0[1] * d[1] + a0[2] * d[2]; let a = [a0[0] - d[0] * k, a0[1] - d[1] * k, a0[2] - d[2] * k]; const m = Math.hypot(...a); a = a.map(v => v / m);
    const b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], base = this.n;
    for (let i = 0; i <= sides; i++) { const t = i / sides * Math.PI * 2, c = Math.cos(t), s = Math.sin(t) * flat, n = [a[0] * c + b[0] * s / flat, a[1] * c + b[1] * s / flat, a[2] * c + b[2] * s / flat]; for (const [o, r] of [[p, r0], [q, r1]]) this.vert([o[0] + (a[0] * c + b[0] * s) * r, o[1] + (a[1] * c + b[1] * s) * r, o[2] + (a[2] * c + b[2] * s) * r], n[0], n[1], n[2], uv[0] + (uv[2] - uv[0]) * i / sides, o === p ? uv[3] : uv[1], layer, col, 0); }
    this.ix.tier = tierOf(2 * Math.max(r0, r1)); for (let i = 0; i < sides; i++) { const j = base + i * 2; this.ix.push(j, j + 2, j + 3, j, j + 3, j + 1); } this.ix.tier = 0;
  }
  // smooth-shaded ellipsoid
  ball(x, y, z, rx, ry, rz, col, n = 8, m = 6, em = 0, layer = 0, uv = [0, 0, 0, 0]) {
    const base = this.n;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, b = (j / m - .5) * Math.PI, X = Math.cos(a) * Math.cos(b), Y = Math.sin(b), Z = -Math.sin(a) * Math.cos(b), l = Math.hypot(X / rx, Y / ry, Z / rz); this.vert([x + X * rx, y + Y * ry, z + Z * rz], X / rx / l, Y / ry / l, Z / rz / l, uv[0] + (uv[2] - uv[0]) * i / n, uv[3] + (uv[1] - uv[3]) * j / m, layer, col, em); }
    this.ix.tier = tierOf(2 * mid(rx, ry, rz)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i; this.ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } this.ix.tier = 0;
  }
  // Sort the triangles by detail tier and map chunk, so that drawChunks() can skip what is out of view. cell(x, z) numbers the chunk of a point, below 2^32.
  // The vertices stay where they are. Upload afterwards and hand the returned list to drawChunks().
  chunk(cell) {
    const { f } = this, { a, k, length } = this.ix, byKey = new Map(), list = [], of = new Int32Array(length / 3).fill(-1); let last = NaN, c;
    const same = (p, q) => f[p] === f[q] && f[p + 1] === f[q + 1] && f[p + 2] === f[q + 2];
    const grow = (c, v) => { const { lo, hi } = c, x = f[v], y = f[v + 1], z = f[v + 2]; if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x; if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y; if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z; };
    for (let t = 0; t < of.length; t++) {
      const i = a[t * 3] * S, j = a[t * 3 + 1] * S, l = a[t * 3 + 2] * S;
      if (same(i, j) || same(j, l) || same(i, l)) continue; // tube caps and ball poles leave triangles without area
      const key = k[t] * 2 ** 32 + cell((f[i] + f[j] + f[l]) / 3, (f[i + 2] + f[j + 2] + f[l + 2]) / 3); if (key !== last) c = byKey.get(last = key); // neighbours mostly share a chunk
      if (!c) { byKey.set(key, c = { id: list.length, tier: k[t], start: 0, count: 0, lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity] }); list.push(c); }
      of[t] = c.id; c.count += 3; grow(c, i); grow(c, j); grow(c, l);
    }
    const order = [...list].sort((p, q) => p.tier - q.tier || p.lo[0] - q.lo[0] || p.lo[2] - q.lo[2]), at = new Uint32Array(list.length); let n = 0;
    for (const c of order) { c.start = at[c.id] = n; n += c.count; }
    const out = new Uint32Array(n); for (let t = 0; t < of.length; t++) if (of[t] >= 0) { const o = at[of[t]]; out[o] = a[t * 3]; out[o + 1] = a[t * 3 + 1]; out[o + 2] = a[t * 3 + 2]; at[of[t]] += 3; }
    this.ix.a = out; this.ix.length = n; return order;
  }
  upload(gl) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, this.f.subarray(0, this.n * S), gl.STATIC_DRAW);
    let o = 0; [3, 3, 2, 1, 3, 1, 3].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, S * 4, o * 4); o += n; });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.ix.a.subarray(0, this.ix.length), gl.STATIC_DRAW);
    gl.bindVertexArray(null); const out = { vao, vb, ib, count: this.ix.length }; this.f = null; this.ix = null; return out;
  }
}
export const freeMesh = (gl, o) => { gl.deleteVertexArray(o.vao); gl.deleteBuffer(o.vb); gl.deleteBuffer(o.ib); };

export function program(gl, vs, fs, attribs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, '#version 300 es\nprecision highp float;precision highp sampler2DArray;\n' + s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh);
  }
  attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}

export function viewProj(pos, yaw, pitch, fov, aspect, near, far) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const r = [cy, 0, -sy], u = [sy * sp, cp, cy * sp], b = [sy * cp, -sp, cy * cp]; // b = backwards
  const t = 1 / Math.tan(fov / 2), A = t / aspect, C = (far + near) / (near - far), D = 2 * far * near / (near - far);
  const dot = v => v[0] * pos[0] + v[1] * pos[1] + v[2] * pos[2], tx = -dot(r), ty = -dot(u), tz = -dot(b);
  const m = new Float32Array([A * r[0], t * u[0], C * b[0], -b[0], A * r[1], t * u[1], C * b[1], -b[1], A * r[2], t * u[2], C * b[2], -b[2], A * tx, t * ty, C * tz + D, -tz]);
  return { m, r, u, b, tan: Math.tan(fov / 2) };
}
// What the camera can see: box(lo, hi) and ball(x, y, z, r) are false only when the shape is certainly out of view.
export function frustum(m) {
  const P = []; for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const p = [0, 1, 2, 3].map(c => m[c * 4 + 3] + s * m[c * 4 + i]), l = Math.hypot(p[0], p[1], p[2]); P.push(p.map(v => v / l)); }
  return {
    box(lo, hi) { for (const p of P) if (p[0] * (p[0] > 0 ? hi[0] : lo[0]) + p[1] * (p[1] > 0 ? hi[1] : lo[1]) + p[2] * (p[2] > 0 ? hi[2] : lo[2]) + p[3] < 0) return false; return true; },
    ball(x, y, z, r) { for (const p of P) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; }
  };
}
// Draw the chunks in view, neighbours in the index buffer together. zoom > 1 keeps small detail visible from further away.
export function drawChunks(gl, mesh, chunks, F, eye, zoom = 1) {
  gl.bindVertexArray(mesh.vao); let from = 0, to = 0, drawn = 0, calls = 0; const flush = () => { if (to > from) { gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4); drawn += to - from; calls++; } };
  for (const c of chunks) {
    const { lo, hi } = c; if (c.tier && Math.hypot(Math.max(lo[0] - eye[0], 0, eye[0] - hi[0]), Math.max(lo[1] - eye[1], 0, eye[1] - hi[1]), Math.max(lo[2] - eye[2], 0, eye[2] - hi[2])) > TIER_FAR[c.tier] * zoom) continue;
    if (!F.box(lo, hi)) continue; if (c.start !== to) { flush(); from = c.start; } to = c.start + c.count;
  }
  flush(); return { drawn, calls };
}
export const modelMat = (x, y, z, a, s = 1, roll = 0) => {
  const c = Math.cos(a), n = Math.sin(a), cr = Math.cos(roll), sr = Math.sin(roll);
  return new Float32Array([c * cr * s, sr * s, -n * cr * s, 0, -c * sr * s, cr * s, n * sr * s, 0, n * s, 0, c * s, 0, x, y, z, 1]);
};

const SKYFN = `uniform vec3 uZen,uHor,uSun;uniform float uNight,uTime;
vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(h,.45));float s=max(dot(d,normalize(uSun)),0.);
 c+=vec3(1.,.55,.2)*pow(s,14.)*.45*(1.-uNight);return c;}
`;
export const WORLD_VS = `in vec3 aPos,aNor;in vec2 aUV;in float aLayer;in vec3 aCol;in float aEm;in vec3 aNight;
uniform mat4 uVP,uM;uniform float uDyn,uSwing,uGloss,uSteer,uBrake;out float vG;uniform vec3 uTint1,uTint2,uLocal;
out vec3 vP,vN,vC,vL;out vec2 vUV;flat out float vLay;out float vE;
void main(){vec3 p=aPos,n=aNor;vC=aCol;vL=aNight;vG=0.;
 if(uDyn>.5){float k=aNight.z;
  if(k>4.5&&k<5.5){float c=cos(uSwing),s=sin(uSwing);p.yz-=aNight.yx;p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);
   if(aNight.x>0.){float q=cos(uSteer),r=sin(uSteer),h=sign(p.x)*.75;p.x-=h;p.xz=vec2(q*p.x+r*p.z,q*p.z-r*p.x);p.x+=h;n.xz=vec2(q*n.x+r*n.z,q*n.z-r*n.x);}
   p.yz+=aNight.yx;}
  else{float a=aNight.x*uSwing,c=cos(a),s=sin(a);
   if(aEm<0.){bool arm=aNight.y>1.2;float y=arm?1.13:.5,q=-aEm*(arm?min(a,0.)*1.2:max(0.,-aNight.x*uSteer)*.95),g=cos(q),h=sin(q);p.y-=y;p.yz=vec2(g*p.y-h*p.z,h*p.y+g*p.z);p.y+=y;} // elbow, knee
   p.y-=aNight.y;p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z);p.y+=aNight.y;}
  if(k>.5&&k<1.5)vC*=uTint1;else if(k>1.5&&k<2.5)vC*=uTint2;else if(k>5.5&&k<6.5)vC*=.5+uBrake;
  vG=uGloss*(k<.5?0.:k<1.5?.32:k<2.5?0.:k<3.5?.9:k<4.5?.95:k>6.5?.32:0.);vL=uLocal;p=(uM*vec4(p,1.)).xyz;n=mat3(uM)*n;}
 vP=p;vN=n;vUV=aUV;vLay=aLayer;vE=aEm;gl_Position=uVP*vec4(p,1.);}`;
export const WORLD_FS = `in vec3 vP,vN,vC,vL;in vec2 vUV;flat in float vLay;in float vE;out vec4 o;
uniform sampler2DArray uTex;in float vG;uniform vec3 uEye,uSunC,uAmb,uHeadP,uHeadD;uniform float uDyn2,uFog,uHead;
${SKYFN}
void main(){vec4 t=texture(uTex,vec3(vUV,vLay),-.6);vec3 b=t.rgb*vC,n=normalize(vN);
 float base=vP.z<-9.&&vP.z>-121.&&abs(vP.x-192.)<40.?floor((-9.-vP.z)/14.)*3.:0.;float hy=vP.y-base;
 float ao=uDyn2>.5||abs(n.y)>.5?1.:mix(.74,1.,smoothstep(0.,12.,hy));
 float top=mix(30.,1.,smoothstep(.2,.97,uSun.y));float open=max(max(smoothstep(256.,276.,vP.z),1.-smoothstep(-130.,-119.,vP.z)),smoothstep(410.,430.,abs(vP.x-192.)+212.));
 float vis=max(smoothstep(top-6.,top+8.,hy),open);
 vec3 l=uAmb*(.78+.3*n.y)*ao+vec3(.27,.2,.12)*(1.-uNight)*(1.-vis)+uSunC*max(dot(n,normalize(uSun)),0.)*(.1+.9*vis)+vL*max(uNight,.22*(1.-vis));
 if(uHead>0.){vec3 h=vP-uHeadP;float hd=length(h);h/=hd;l+=vec3(1.,.9,.66)*uHead*uNight*smoothstep(.8,.97,dot(h,uHeadD))*mix(.7,2.2,smoothstep(2.,14.,hd))/(1.+hd*hd*.0045)*(.25+.75*max(0.,-dot(n,h)));}
 vec3 c=b*l+(t.rgb*.5+vec3(.74,.47,.15)*(uDyn2>.5?.35:hy<4.4?.22:1.))*(1.+1.5*smoothstep(150.,800.,distance(vP,uEye)))*t.a*max(uNight,uDyn2>.5?0.:.3*(1.-vis)*step(vP.y-base,4.4));
 if(vG>0.){vec3 r=normalize(vP-uEye);float fr=pow(1.-min(abs(dot(r,n)),1.),4.);vec3 q=reflect(r,dot(r,n)>0.?-n:n);float az=atan(q.x,q.z)*5.+vP.x*.05+vP.z*.05;
  float line=.16+.12*sin(floor(az)*2.4)+.08*sin(floor(az*2.3)*1.7);vec3 wallC=mix(vec3(.30,.27,.22),vec3(.05,.045,.06)+vL*.4,uNight);vec3 env=mix(vec3(.13,.12,.11)*(1.-.7*uNight)+vL*.12,mix(wallC,skyCol(vec3(q.x,max(q.y,0.),q.z))*1.05,smoothstep(line-.03,line+.03,q.y)),smoothstep(-.06,.02,q.y));
  c=mix(c,env,clamp(vG*(.32+.68*fr),0.,.92))+uSunC*pow(max(dot(q,normalize(uSun)),0.),90.)*vG*1.6*max(vis,.25);}
 float e=vE;if(e>1.5){e=step(.18,fract(uTime*.45+floor(vP.x*.02+vP.z*.03)*.37));}
 c=mix(c,b*(.75+.6*uNight),clamp(e,0.,1.)*mix(.45,1.,uNight));
 vec3 v=vP-uEye;float d=length(v);float f=1.-exp(-pow(d*uFog,1.25));
 vec3 fc=skyCol(normalize(vec3(v.x,max(v.y,0.)*.4,v.z)));
 o=vec4(mix(c,fc,f*.93),1.);}`;
// Shop interiors: closed rooms lit only by their own baked lamp light, the same at any hour
export const ROOM_FS = `in vec3 vP,vN,vC,vL;in vec2 vUV;flat in float vLay;in float vE;in float vG;out vec4 o;
uniform sampler2DArray uTex;uniform vec3 uAmb;uniform float uDyn2;
void main(){vec4 t=texture(uTex,vec3(vUV,vLay),-.6);vec3 b=t.rgb*vC,n=normalize(vN);
 vec3 L=vL*(uDyn2>.5?.8+.32*n.y+.1*n.x:1.);
 vec3 l=uAmb*(.8+.25*n.y)+L;
 vec3 c=b*l+t.rgb*vec3(1.,.93,.8)*t.a*.35;
 o=vec4(mix(c,b*1.2,clamp(vE,0.,1.)),1.);}`;
export const SKY_VS = `in vec2 aPos;out vec2 v;void main(){v=aPos;gl_Position=vec4(aPos,.99999,1.);}`;
export const SKY_FS = `in vec2 v;out vec4 o;uniform vec3 uR,uU,uB;uniform vec2 uTan;
${SKYFN}
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(uR*v.x*uTan.x+uU*v.y*uTan.y-uB);vec3 c=skyCol(d);
 float s=dot(d,normalize(uSun));c+=vec3(1.,.8,.5)*smoothstep(.9988,.9993,s);
 float m=dot(d,normalize(vec3(.35,.6,.72)));c+=vec3(.8,.82,.75)*smoothstep(.9994,.9996,m)*uNight;
 if(d.y>.02){vec2 q=d.xz/(d.y+.12);float k=n(q*1.3+uTime*.004)*.6+n(q*3.1-uTime*.006)*.4;
  c=mix(c,uHor*1.12+vec3(.02),smoothstep(.5,.85,k)*.55*smoothstep(.02,.25,d.y));
  vec2 g=floor(d.xz/(d.y+.3)*190.);c+=step(.9975,h(g))*uNight*.45*smoothstep(.15,.5,d.y);}
 o=vec4(c,1.);}`;
export const WATER_FS = `in vec3 vP,vN,vC,vL;in vec2 vUV;flat in float vLay;in float vE;out vec4 o;uniform vec3 uEye;uniform float uFog;
${SKYFN}
float h(float p){return fract(sin(p*127.1)*43758.5);}
void main(){vec3 v=vP-uEye;float d=length(v);vec3 r=v/d;vec2 p=vP.xz;float k=1./(1.+d*.012);
 vec2 w=vec2(sin(p.x*.31+p.y*.17+uTime*.9)+sin(p.x*.9-p.y*.5+uTime*1.7)*.6,sin(p.y*.42-p.x*.12+uTime*1.1)+sin(p.y*1.3+p.x*.6-uTime*2.)*.6);
 vec3 n=normalize(vec3(w.x*.07*k,1.,w.y*.10*k));vec3 q=reflect(r,n);q.y=abs(q.y);
 float fr=.12+.75*pow(1.-max(dot(-r,n),0.),4.);
 vec3 c=mix(mix(vec3(.05,.17,.17),vec3(.01,.02,.04),uNight),skyCol(q),fr);
 float a=atan(r.x,r.z)*70.+w.x*.35;float i=floor(a),s=smoothstep(.5,.1,abs(fract(a)-.5));
 vec3 hue=h(i+3.)<.14?vec3(1.,.25,.2):h(i+9.)<.82?vec3(1.,.62,.24):vec3(.3,.65,1.);
 c+=hue*s*step(.35,h(i))*uNight*.5*(.55+.45*sin(p.y*.8+w.y*2.))*smoothstep(-.35,-.02,r.y)*step(0.,r.z);
 o=vec4(mix(c,skyCol(vec3(r.x,0.,r.z)),(1.-exp(-pow(d*uFog,1.25)))*.85),1.);}`;
export const HALO_VS = `in vec3 aPos;in vec2 aCor;in vec4 aCol;uniform mat4 uVP;uniform vec3 uR,uU,uEye;out vec2 v;out vec4 vC;out float vK;
void main(){v=aCor;vK=1.+smoothstep(250.,900.,distance(uEye,aPos))*3.;vC=aCol;vec3 e=normalize(uEye-aPos);vec3 p=aPos+e*.5+(uR*aCor.x+uU*aCor.y)*aCol.a;gl_Position=uVP*vec4(p,1.);vC.a=1.-smoothstep(60.*aCol.a+60.,220.*aCol.a+150.,distance(uEye,aPos));}`;
export const HALO_FS = `in vec2 v;in vec4 vC;in float vK;out vec4 o;uniform float uNight;void main(){float a=max(0.,1.-length(v));o=vec4(vC.rgb*a*a*.26*uNight*vC.a*vK,1.);}`;
export const BLOB_VS = `in vec2 aPos;uniform mat4 uVP,uM;out vec2 v;void main(){v=aPos;gl_Position=uVP*uM*vec4(aPos.x,0.,aPos.y,1.);}`;
export const BLOB_FS = `in vec2 v;out vec4 o;uniform vec4 uCol;void main(){float a=max(0.,1.-dot(v,v));o=vec4(uCol.rgb,a*uCol.a);}`;
// a circle of light standing on the road: aPos = [angle, height 0..1]
export const RING_VS = `in vec2 aPos;uniform mat4 uVP;uniform vec3 uAt;uniform float uR;out float h;void main(){h=aPos.y;gl_Position=uVP*vec4(uAt+vec3(cos(aPos.x)*uR,aPos.y*1.5,sin(aPos.x)*uR),1.);}`;
export const RING_FS = `in float h;out vec4 o;uniform vec3 uC;void main(){o=vec4(uC,h<.05?.95:.6*(1.-h)*(1.-h));}`;

// ---------- post: bloom + film grade ----------
const POST_VS = `in vec2 aPos;out vec2 v;void main(){v=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}`;
const BLUR_FS = `in vec2 v;out vec4 o;uniform sampler2D uA;uniform vec2 uDir;uniform float uCut;
void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);vec3 s=texture(uA,v+uDir*float(i)).rgb;if(uCut>0.)s*=smoothstep(uCut,1.,max(s.r,max(s.g,s.b)));c+=s*k;w+=k;}o=vec4(c/w,1.);}`;
const GRADE_FS = `in vec2 v;out vec4 o;uniform sampler2D uA,uB;uniform float uNight,uTime;
void main(){vec3 c=texture(uA,v).rgb;c+=texture(uB,v).rgb*mix(.3,.62,uNight);
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(.92,1.12,uNight));
 c*=mix(vec3(1.06,.99,.87),vec3(1.,.985,1.03),uNight);
 c+=mix(vec3(.012,.012,.03),vec3(.0,.006,.03),uNight)*(1.-l);
 c=mix(c,c*c*(3.-2.*c),.42*step(c.x,1.));
 vec2 q=v-.5;c*=1.-dot(q,q)*.75;
 c+=(fract(sin(dot(gl_FragCoord.xy+uTime*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.028;
 o=vec4(c,1.);}`;
export function createPost(gl) {
  const blur = program(gl, POST_VS, BLUR_FS, ['aPos']), grade = program(gl, POST_VS, GRADE_FS, ['aPos']); let W = 0, H = 0, T = null;
  const target = (w, h, depth) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let r = null; if (depth) { r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); } return { t, f, r, w, h }; };
  return {
    begin(w, h) { if (w !== W || h !== H) { for (const x of T || []) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); if (x.r) gl.deleteRenderbuffer(x.r); } W = w; H = h; const a = Math.max(1, w >> 2), b = Math.max(1, h >> 2); T = [target(w, h, true), target(a, b), target(a, b)]; } gl.bindFramebuffer(gl.FRAMEBUFFER, T[0].f); },
    end(quad, night, time) {
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(quad); const [s, a, b] = T;
      gl.useProgram(blur.p); gl.activeTexture(gl.TEXTURE1); gl.uniform1i(blur.u.uA, 1); gl.viewport(0, 0, a.w, a.h);
      const pass = (src, dst, x, y, cut) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(blur.u.uDir, x, y); gl.uniform1f(blur.u.uCut, cut); gl.drawArrays(gl.TRIANGLES, 0, 6); };
      pass(s, a, 1 / a.w, 0, .62); pass(a, b, 0, 1 / a.h, 0); pass(b, a, 2.2 / a.w, 0, 0); pass(a, b, 0, 2.2 / a.h, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(grade.p); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform1i(grade.u.uA, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(grade.u.uB, 2); gl.uniform1f(grade.u.uNight, night); gl.uniform1f(grade.u.uTime, time % 10); gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    }
  };
}
