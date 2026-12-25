// Comic renderer for the story: flat colours, halftone shading, hard shadows and ink outlines. Independent of the game's own renderer.
// Vertex extras (mesh.ex): [part number for outlines, 1 = use the picture atlas, 2 = painted face, 3 = skin (clean shading), 1 = smooth part without crease lines]
import { fresh } from './faces.js';
import { program, viewProj, modelMat, freeMesh } from '../gl.js';
const ATTR = ['aPos', 'aNor', 'aUV', 'aLayer', 'aCol', 'aEm', 'aEx'], ID = modelMat(0, 0, 0, 0);
const VS = `in vec3 aPos,aNor,aCol,aEx;in vec2 aUV;in float aEm;uniform mat4 uVP,uM;out vec3 vP,vN,vC;out vec2 vUV;out float vE;flat out vec3 vX;
void main(){vec4 p=uM*vec4(aPos,1.);vP=p.xyz;vN=mat3(uM)*aNor;vC=aCol;vUV=aUV;vE=aEm;vX=aEx;gl_Position=uVP*p;}`;
const FS = `precision highp sampler2DShadow;in vec3 vP,vN,vC;in vec2 vUV;in float vE;flat in vec3 vX;layout(location=0) out vec4 o;layout(location=1) out vec4 g;
uniform vec3 uEye,uKey,uKeyC,uAmb,uFogC;uniform float uFog,uDot;uniform vec4 uLP[4];uniform vec3 uLC[4];uniform mat4 uSM;uniform sampler2D uTex;uniform sampler2DShadow uSh;
float dots(){vec2 q=fract(mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/uDot)-.5;return clamp(length(q)*1.42,0.,1.);}
float band(float x,float d){x=clamp((x-.16)/.42,0.,1.);return x<=0.?0.:x>=1.?1.:smoothstep(-.07,.07,x-d);}
void main(){vec3 a=vC;bool skin=vX.y>1.5;if(vX.y>.5&&vX.y<2.5){vec4 t=texture(uTex,vUV,skin?-1.2:0.);if(t.a<.4)discard;a*=t.rgb;}
 vec3 n=normalize(vN),e=uEye-vP;float dist=length(e);if(dot(n,e)<0.)n=-n;float d=skin?.45:dots();
 vec4 s=uSM*vec4(vP+n*.02,1.);vec3 q=s.xyz*.5+.5;float sh=any(greaterThan(abs(s.xy),vec2(.99)))||q.z>1.?1.:texture(uSh,vec3(q.xy,q.z-.0012));if(skin)sh=1.;
 vec3 l=uAmb+uKeyC*band(max(dot(n,uKey),0.)*sh,d);
 for(int i=0;i<4;i++){if(uLP[i].w<=0.)continue;vec3 v=uLP[i].xyz-vP;float r=length(v);l+=uLC[i]*band(max(0.,1.-r/uLP[i].w)*(.3+.9*max(0.,dot(n,v/r))),d);}
 if(skin){float y=dot(l,vec3(.35,.5,.15));l=mix(l,vec3(y)*vec3(1.05,.99,.96),.75)*.5+.5;}
 vec3 c=mix(a*l,a,clamp(vE,0.,1.));float f=1.-exp(-dist*uFog);f=skin?f*.5:floor(f*7.+1.-dots())/7.;f=clamp(f,0.,1.)*(1.-.6*clamp(vE,0.,1.));
 o=vec4(mix(c,uFogC,f),f);g=vec4(vX.x/255.,n.xy*.5+.5,vX.z);}`;
const SH_FS = `in vec2 vUV;flat in vec3 vX;uniform sampler2D uTex;void main(){if(vX.y>.5&&vX.y<1.5&&texture(uTex,vUV).a<.4)discard;}`;
const QVS = `in vec2 aPos;out vec2 v;void main(){v=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}`;
const INK = `in vec2 v;out vec4 o;uniform sampler2D uC,uG,uD;uniform vec2 uPx;uniform float uW,uDot,uStars,uSepia,uNear,uFar;uniform vec3 uTop,uBot;uniform vec4 uMoon;
float lin(vec2 p){float z=texture(uD,p).r*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
void main(){vec4 c=texture(uC,v),g=texture(uG,v);float d=lin(v),ink=0.,near=d,fog=c.a;vec3 col=c.rgb;
 if(texture(uD,v).r>=1.){vec2 q=fract(mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/uDot)-.5;float k=smoothstep(.15,.95,v.y);k=floor(k*4.+1.-clamp(length(q)*1.42,0.,1.))/4.;col=mix(uBot,uTop,k);
  float asp=uPx.y/uPx.x;vec2 p=v*vec2(asp,1.);vec2 sg=p*26.,id=floor(sg);if(uStars>0.&&h(id)>.72&&length(fract(sg)-.2-.6*vec2(h(id+3.),h(id+7.)))<.05+.06*h(id+1.))col=vec3(1.,.97,.85);
  if(uMoon.z>0.){float m=length(p-uMoon.xy*vec2(asp,1.));if(m<uMoon.z)col=vec3(1.,.96,.8);}fog=1.;}
 for(int i=0;i<4;i++){float a=float(i)*.7854;vec2 k=vec2(cos(a),sin(a))*uPx*uW*.5;vec4 A=texture(uG,v+k),B=texture(uG,v-k);float da=lin(v+k),db=lin(v-k);
  float m=min(da,db);if(m<near){near=m;fog=da<db?texture(uC,v+k).a:texture(uC,v-k).a;}
  if(abs(A.r-B.r)>.0015)ink=1.;if(abs(da+db-2.*d)>.05*d)ink=1.;
  if(A.a<.5&&B.a<.5&&distance(A.gb,B.gb)>.22)ink=1.;}
 col=mix(col,mix(vec3(.045,.035,.07),col,clamp(fog*1.05,0.,1.)),ink);
 if(uSepia>0.){float l=dot(col,vec3(.3,.59,.11));col=mix(col,mix(vec3(.2,.1,.05),vec3(1.,.9,.68),smoothstep(0.,.95,l)),uSepia);}
 o=vec4(col,1.);}`;

export function createInk(atlas) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
  const geo = program(gl, VS, FS, ATTR), shp = program(gl, VS, SH_FS, ATTR), ink = program(gl, QVS, INK, ['aPos']);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const par = (min, mag) => { for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); };
  const tex = (f, w, h, at) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); par(gl.NEAREST, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, at, gl.TEXTURE_2D, t, 0); return t; };
  const pic = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas); par(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
  const SM = 2048, sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sf); const st = tex(gl.DEPTH_COMPONENT24, SM, SM, gl.DEPTH_ATTACHMENT); par(gl.LINEAR, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  let T = null, W = 0, H = 0;
  function size(w, h) {
    if (w === W && h === H) return; if (T) { for (const t of [T.c, T.g, T.d]) gl.deleteTexture(t); gl.deleteFramebuffer(T.f); } canvas.width = W = w; canvas.height = H = h;
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); T = { f, c: tex(gl.RGBA8, w, h, gl.COLOR_ATTACHMENT0), g: tex(gl.RGBA8, w, h, gl.COLOR_ATTACHMENT1), d: tex(gl.DEPTH_COMPONENT24, w, h, gl.DEPTH_ATTACHMENT) }; gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
  // where the camera is after t seconds: it slowly drifts by cam.move
  const view = (cam, asp, t) => { const k = 1 - Math.exp(-t / 5), p = cam.p.map((v, i) => v + (cam.move ? cam.move[i] : (cam.at[i] - v) * .07) * k), b = p.map((v, i) => v - cam.at[i]), l = Math.hypot(...b); return { eye: p, V: viewProj(p, Math.atan2(b[0], b[2]), Math.asin(-b[1] / l), cam.fov || .7, asp, .05, 400) }; };
  function lightMat(key, c, r) { // orthographic view along the key light
    const l = Math.hypot(...key), f = key.map(v => v / l), h = Math.abs(f[1]) > .95 ? [1, 0, 0] : [0, 1, 0]; let a = [h[1] * f[2] - h[2] * f[1], h[2] * f[0] - h[0] * f[2], h[0] * f[1] - h[1] * f[0]]; const m = Math.hypot(...a); a = a.map(v => v / m); const b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]], D = v => v[0] * c[0] + v[1] * c[1] + v[2] * c[2], z = r * 3;
    return { f, m: new Float32Array([a[0] / r, b[0] / r, -f[0] / z, 0, a[1] / r, b[1] / r, -f[1] / z, 0, a[2] / r, b[2] / r, -f[2] / z, 0, -D(a) / r, -D(b) / r, D(f) / z, 1]) };
  }
  return {
    canvas,
    // scene = { mesh, moving: [{ mesh, at(t) -> matrix }], key, keyC, amb, lights, fog, fogC, sky: [top, bottom], stars, moon, sepia, focus, reach }
    load(s) { if (fresh.length) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pic); for (const [cv, x, y] of fresh.splice(0)) gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); } s.gpu = s.mesh.upload(gl); const up = new Map(); for (const o of s.moving || []) { if (!up.has(o.mesh)) up.set(o.mesh, o.mesh.upload(gl)); o.mesh = up.get(o.mesh); } return s; },
    free(s) { if (s?.gpu) { freeMesh(gl, s.gpu); for (const m of new Set((s.moving || []).map(o => o.mesh))) freeMesh(gl, m); s.gpu = null; } },
    // a world point on the picture, 0..1 from the top left
    project(cam, asp, t, p) { const m = view(cam, asp, t).V.m, [x, y, , w] = [0, 1, 2, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]); return [x / w * .5 + .5, .5 - y / w * .5]; },
    draw(s, cam, w, h, t) {
      size(w, h); const { eye, V } = view(cam, w / h, t), L = lightMat(s.key || [.4, 1, .6], s.focus || cam.at, s.reach || 6), dot = Math.max(5, h / 62), sky = s.sky || [[.05, .06, .16], [.1, .12, .25]];
      const all = u => { gl.uniformMatrix4fv(u.uM, false, ID); gl.bindVertexArray(s.gpu.vao); gl.drawElements(gl.TRIANGLES, s.gpu.count, gl.UNSIGNED_INT, 0); for (const o of s.moving || []) { gl.uniformMatrix4fv(u.uM, false, o.at(t)); gl.bindVertexArray(o.mesh.vao); gl.drawElements(gl.TRIANGLES, o.mesh.count, gl.UNSIGNED_INT, 0); } };
      for (let i = 0; i < 4; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } gl.enable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shp.p); gl.uniformMatrix4fv(shp.u.uVP, false, L.m); bind(0, pic, shp.u.uTex); all(shp.u);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, w, h); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); gl.clearBufferfv(gl.COLOR, 1, [0, .5, .5, 1]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(geo.p); const u = geo.u;
      gl.uniformMatrix4fv(u.uVP, false, V.m); gl.uniformMatrix4fv(u.uSM, false, L.m); gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uKey, L.f); gl.uniform3fv(u.uKeyC, s.keyC || [.6, .6, .6]); gl.uniform3fv(u.uAmb, s.amb || [.4, .4, .45]); gl.uniform3fv(u.uFogC, s.fogC || sky[1]); gl.uniform1f(u.uFog, s.fog || 0); gl.uniform1f(u.uDot, dot);
      const lp = new Float32Array(16), lc = new Float32Array(12); (s.lights || []).forEach((l, i) => { const f = l.flicker ? 1 + Math.sin(t * 7 + i) * .05 + Math.sin(t * 13.7) * .04 : 1; lp.set([...l.p, l.r * f], i * 4); lc.set(l.c, i * 3); }); gl.uniform4fv(u['uLP[0]'], lp); gl.uniform3fv(u['uLC[0]'], lc);
      bind(0, pic, u.uTex); bind(1, st, u.uSh); all(u);
      gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(ink.p); const k = ink.u; bind(0, T.c, k.uC); bind(2, T.g, k.uG); bind(3, T.d, k.uD);
      gl.uniform2f(k.uPx, 1 / w, 1 / h); gl.uniform1f(k.uW, Math.max(1.6, h / 210) * (cam.line || 1)); gl.uniform1f(k.uDot, dot); gl.uniform1f(k.uStars, s.stars ? 1 : 0); gl.uniform1f(k.uSepia, s.sepia || 0); gl.uniform1f(k.uNear, .05); gl.uniform1f(k.uFar, 400); gl.uniform3fv(k.uTop, sky[0]); gl.uniform3fv(k.uBot, sky[1]); gl.uniform4fv(k.uMoon, [...(s.moon || [0, 0, 0]), 0]);
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); return canvas;
    }
  };
}
