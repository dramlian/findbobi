// Everything is synthesised: traffic hum, crowd murmur, sea, jet roar, horns, footsteps, a plucked tune near the market and temple.
export function createAudio() {
  let A = null, on = true, next = 0, note = 7; const g = {};
  function init() {
    if (A) { A.resume(); return; }
    A = new AudioContext(); g.main = A.createGain(); g.main.gain.value = on ? .7 : 0; g.main.connect(A.destination);
    const b = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .96 + (Math.random() * 2 - 1) * .12; d[i] = l; }
    g.noise = b;
    const loop = (type, f, q, v) => { const s = A.createBufferSource(), k = A.createBiquadFilter(), v0 = A.createGain(); s.buffer = b; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; v0.gain.value = v; s.connect(k).connect(v0).connect(g.main); s.start(0, Math.random() * 2); v0.gain.f = k.frequency; return v0.gain; };
    g.city = loop('lowpass', 170, .5, .5); g.crowd = loop('bandpass', 620, 1.4, .1); g.sea = loop('lowpass', 480, .3, 0); g.jet = loop('lowpass', 900, .4, 0);
  }
  function tone(f, t, dur, v, type = 'triangle') { const o = A.createOscillator(), a = A.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(a).connect(g.main); o.start(t); o.stop(t + dur); }
  return {
    init, toggle() { on = !on; if (A) g.main.gain.value = on ? .7 : 0; return on; },
    pause() { A?.suspend(); },
    horn() { if (!A) return; for (const f of [392, 494]) { const t = A.currentTime, o = A.createOscillator(), a = A.createGain(); o.type = 'sawtooth'; o.frequency.value = f; a.gain.setValueAtTime(.05, t); a.gain.setValueAtTime(.05, t + .28); a.gain.linearRampToValueAtTime(0, t + .34); o.connect(a).connect(g.main); o.start(t); o.stop(t + .35); } },
    engine(on, kind) { if (!A) return; if (!g.eng) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; g.engF = f; g.eng = A.createGain(); g.eng.gain.value = 0; g.o1 = A.createOscillator(); g.o1.type = 'sawtooth'; g.o2 = A.createOscillator(); g.o2.type = 'square'; g.o1.connect(f); g.o2.connect(f); f.connect(g.eng).connect(g.main); g.o1.start(); g.o2.start(); const s = A.createBufferSource(), k = A.createBiquadFilter(); s.buffer = g.noise; s.loop = true; k.type = 'bandpass'; k.frequency.value = 1900; k.Q.value = 3; g.skid = A.createGain(); g.skid.gain.value = 0; s.connect(k).connect(g.skid).connect(g.main); s.start(); } g.low = { bus: .55, truck: .62, mini: .8, van: .85, coupe: 1.2 }[kind] || 1; g.eng.gain.setTargetAtTime(on ? .06 : 0, A.currentTime, .12); if (!on) g.skid.gain.setTargetAtTime(0, A.currentTime, .05); },
    drive(v, vmax, thr, skid) { if (!A || !g.eng) return; const G = [0, .16, .34, .58, 1.05], t = A.currentTime, q = v / vmax; let k = 0; while (k < 3 && q > G[k + 1]) k++; const r = Math.min(1, (q - G[k] * .55) / (G[k + 1] - G[k] * .55)), f = (34 + r * 82) * g.low; g.o1.frequency.setTargetAtTime(f, t, .06); g.o2.frequency.setTargetAtTime(f / 2, t, .06); g.engF.frequency.setTargetAtTime(260 + r * 700 + thr * 420, t, .08); g.eng.gain.setTargetAtTime(.05 + thr * .045 + r * .02, t, .1); g.skid.gain.setTargetAtTime(skid * .9, t, .05); },
    door() { if (!A) return; tone(95, A.currentTime, .16, .35); tone(60, A.currentTime + .03, .2, .3, 'square'); },
    crash(p) { if (!A) return; const t = A.currentTime; if (t < (g.lastHit || 0) + .18) return; g.lastHit = t; const s = A.createBufferSource(), k = A.createBiquadFilter(), a = A.createGain(); s.buffer = g.noise; k.type = 'lowpass'; k.frequency.value = 900 + p * 2600; a.gain.setValueAtTime(.5 + p * 1.8, t); a.gain.exponentialRampToValueAtTime(.001, t + .25 + p * .35); s.connect(k).connect(a).connect(g.main); s.start(t, Math.random(), .7); tone(70 + p * 30, t, .22, .3 * p + .1, 'square'); },
    step() { if (!A) return; const s = A.createBufferSource(), k = A.createBiquadFilter(), a = A.createGain(), t = A.currentTime; s.buffer = g.noise; k.type = 'bandpass'; k.frequency.value = 700 + Math.random() * 500; a.gain.setValueAtTime(.3, t); a.gain.exponentialRampToValueAtTime(.001, t + .07); s.connect(k).connect(a).connect(g.main); s.start(t, Math.random() * 2, .08); },
    bell() { if (!A) return; const t = A.currentTime; tone(1568, t + .05, .7, .07, 'sine'); tone(2093, t + .17, .9, .06, 'sine'); },
    // indoors, by room type: the street comes through the wall, plus fridge hum or cafe chatter, crockery and a quiet radio
    indoors(kind) {
      if (!A) return; const t = A.currentTime, cafe = kind === 'cafe', inn = kind === 'lobby' ? 1 : kind === 'bedroom' ? 2 : 0; if (!g.hum) { const o = A.createOscillator(), k = A.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 50; k.type = 'lowpass'; k.frequency.value = 160; g.hum = A.createGain(); g.hum.gain.value = 0; o.connect(k).connect(g.hum).connect(g.main); o.start(); }
      g.city.f.setTargetAtTime(85, t, .1); g.city.setTargetAtTime(inn === 2 ? .16 : inn ? .24 : .34, t, .15); g.sea.setTargetAtTime(0, t, .15); g.jet.setTargetAtTime(0, t, .15); g.crowd.f.setTargetAtTime(cafe ? 520 : 330, t, .1); g.crowd.setTargetAtTime(cafe ? .2 : inn === 2 ? .008 : inn ? .055 : .035, t, .2); g.hum.gain.setTargetAtTime(cafe ? .008 : inn ? .005 : .02, t, .2);
      if (inn) { if (t > next) { next = Math.max(next, t) + (inn === 2 ? 1 : .42); if (inn === 2) tone(1900, t + .02, .03, .012, 'square'); else if (Math.random() < .7) { note = Math.max(0, Math.min(12, note + (Math.random() * 5 | 0) - 2)); const P = [0, 2, 4, 7, 9]; tone(262 * 2 ** ((P[note % 5] + 12 * (note / 5 | 0)) / 12), t + .02, 1.1, .018, 'sine'); } } g.in = true; return; } // lobby: a slow soft tune; bedroom: a ticking clock
      if (t > next) { next = Math.max(next, t) + (Math.random() < .3 ? .6 : .3); if (cafe && Math.random() < .14) { const f = 2400 + Math.random() * 1800; tone(f, t, .09, .03, 'sine'); tone(f * 1.51, t + .015, .07, .018, 'sine'); } if (Math.random() < .6) { note = Math.max(0, Math.min(14, note + (Math.random() * 5 | 0) - 2)); const P = [0, 2, 4, 7, 9]; tone(330 * 2 ** ((P[note % 5] + 12 * (note / 5 | 0)) / 12), t + .02, .5, .012, 'square'); } }
      g.in = true;
    },
    update(sea, jet, music) { // each 0..1
      if (!A) return; const t = A.currentTime; if (g.in) { g.in = false; g.city.f.setTargetAtTime(170, t, .1); g.crowd.f.setTargetAtTime(620, t, .1); g.hum.gain.setTargetAtTime(0, t, .1); } g.sea.setTargetAtTime(sea * .5, t, .4); g.city.setTargetAtTime(.5 * (1 - sea * .6), t, .4); g.crowd.setTargetAtTime(.06 + music * .22, t, .4); g.jet.setTargetAtTime(jet * 1.6, t, .15);
      if (music > .02 && t > next) { next = Math.max(next, t) + (Math.random() < .3 ? .5 : .25); if (Math.random() < .8) { note = Math.max(0, Math.min(14, note + (Math.random() * 5 | 0) - 2)); const P = [0, 2, 4, 7, 9]; tone(196 * 2 ** ((P[note % 5] + 12 * (note / 5 | 0)) / 12), t + .02, .9, .09 * music); } }
    }
  };
}
