// The story itself: pages, panels, texts and camera. Edit the texts here.
// Page: rows of [height, slant, ...panels]. Panel: w = share of the row, cam, build(m) -> set, say = [[who, text, x %, y %, width %], ...]
// who: cap (narrator box), or a name from the returned `who` list, which the bubble points at. Prefix ! = shouted, ~ = quiet.
import { person } from './people.js';
import { cat, duck, part, loft, mul } from './figures.js';
import { estate, livingRoom, forest, village, neonStreet, puffs, picture } from './sets.js';
import { HER, YOU, VEDEC, VEDEC_YOUNG, BOBI, GRADSEY, BLOCK } from './looks.js';
import { nook, SPOT } from './nook.js';
import { kitchen, TABLE } from './kitchen.js';
const E = Math.PI / 2, all = (set, who, extra) => ({ ...set, who: Object.fromEntries(Object.entries(who).map(([k, v]) => [k, v.head])), ...extra });
const torch = (m, h, d) => { part(m); m.limb(h, [h[0] + d[0] * .2, h[1] + d[1] * .2, h[2] + d[2] * .2], .025, .04, [.9, .75, .2], 10); };
// the usual places around the pot: the scientist on the left, the two of you on the right
// unless a panel turns them itself, they stand facing each other with the face turned a little towards the reader and the eyes on the other one
const turned = (p, a, yaw) => { if (p.a !== undefined) return p; const [, n = 0, r = 0] = p.head || []; return { a, ...p, head: [yaw, n, r], face: { look: [-Math.sign(yaw) * .9, 0], ...p.face } }; };
const sci = (m, p = {}) => person(m, VEDEC, { x: -.98, z: 0, ...turned(p, E - .2, -.5) }), her = (m, p = {}) => person(m, HER, { x: 1.0, z: .1, ...turned(p, -E + .2, .45) }), you = (m, p = {}) => person(m, YOU, { x: 1.62, z: -.3, ...turned(p, -E + .25, .4) });
const HIPS = { L: [.2, .95, .02], R: [-.2, .95, .02], eL: [1, .1, -.3], eR: [-1, .1, -.3] };

const LAMP = BLOCK.home, HX = (LAMP[0] - BLOCK.cols / 2) * 2.6 + 1.3, HY = 2.72 + LAMP[1] * 2.8; // where our window is
const bobi = (m, p) => cat(m, BOBI, { x: .06, y: SPOT, z: -.08, a: -.75, style: 'lie', size: .92, ...p });
const HOMEPAGE = [
  [.5, 2, {
    w: .46, cam: { p: [-10, 3.2, 47], at: [-.5, 10.6, -4], fov: .72, move: [0, .5, -3] }, build: m => estate(m),
    say: [['cap', 'Košice. Úplne obyčajný večer.', 34, 9, 62]]
  }, {
    w: .54, cam: { p: [-.1, 1.62, 2.0], at: [.0, 1.27, -.1], fov: .62 }, build(m) { const s = nook(m), b = bobi(m, { head: [.55, 0, .06], face: { eyes: 'half' } }); return all(s, { b }); },
    say: [['cap', 'Toto je Bobi.', 17, 10, 30], ['cap', 'Nikdy nič zlé neurobil.', 28, 91, 44]]
  }],
  [.5, -2, {
    w: .34, cam: { p: [.22, 1.3, 2.75], at: [.34, .57, 0], fov: .74, move: [.02, -.04, -.1] }, build(m) { const s = kitchen(m), b = cat(m, BOBI, { x: .36, y: TABLE, z: -.12, a: -.35, style: 'sit', size: .8, head: [.75, -.08, .05], face: { eyes: 'half', look: [1, .3] } }); return all(s, { b }); },
    say: [['cap', 'Takmer nikdy.', 24, 8, 60], ['off', 'Kávový hrnček z\u00a0Malajzie. Česť jeho pamiatke.', 23, 78, 38, 62, 86]]
  }, {
    w: .22, cam: { p: [-.35, 1.42, 1.25], at: [.0, 1.36, -.2], fov: .66, move: [.05, 0, -.12] }, build(m) { const s = nook(m, { spell: 1 }), b = cat(m, BOBI, { x: .02, y: SPOT, z: -.05, a: -.5, style: 'sit', size: .8, head: [.2, -.05, 0], face: { eyes: 'wide' } }); return all(s, { b }); }, say: []
  }, {
    w: .19, cam: { p: [HX - 5, HY - 4.2, 15], at: [HX, HY + .5, -4], fov: .5 }, build: m => estate(m, { glow: [.45, 1, .5] }), fx: { burst: [.51, .47, '#b8ffb0'], sfx: [['PUF!', .5, .22, .3, -.12, '#7dff6a']] }, say: []
  }, {
    w: .27, cam: { p: [.2, 1.68, 1.95], at: [.31, 1.24, -.1], fov: .66 }, build(m) { return all({ ...nook(m, { letter: true, dim: true }), moving: puffs(5, [-.1, 1.25, -.1], { high: .7, r: .035, speed: .2, wide: .3 }) }, {}); }, say: [['off', '...Bobi?', 24, 11, 34, 0, -5]]
  }]
];

const LETTER = [
  [.53, 2, {
    w: .5, cam: { p: [0, 1.36, 1.2], at: [0, 1.36, 0], fov: .72, move: [0, 0, -.05] }, build(m) {
      const s = livingRoom(m, { dim: true }); picture(m, 'letter', 0, 1.36, 0, .92, .81); part(m, 0); m.box(-.46, .955, -.006, .46, 1.765, -.002, [.9, .84, .7]); // two thumbs holding it
      for (const d of [-1, 1]) { part(m); m.limb([d * .52, 1.02, -.02], [d * .4, 1.05, .015], .04, .026, HER.skin, 10); m.ball(d * .4, 1.05, .015, .026, .026, .02, HER.skin); m.ball(d * .55, 1.0, -.03, .07, .06, .05, HER.skin, 10, 8); part(m); m.limb([d * .58, .97, -.03], [d * .75, .7, 0], .07, .09, HER.top, 12); }
      return { ...s, key: [.1, .4, 1], keyC: [.32, .3, .26], amb: [.68, .66, .62], lights: [] };
    }, say: []
  }, {
    w: .5, cam: { p: [0, 1.55, 2.4], at: [0, 1.53, 0], fov: .56 }, build(m) {
      const s = livingRoom(m), h = person(m, HER, { x: -.36, z: .1, a: .5, head: [.35, .05, 0], face: { mouth: 'flat', brow: .8, up: .5, look: [1, 0] }, L: [.165, 1.1, .29], R: [-.165, 1.1, .29], eL: [1, -.7, -.1], eR: [-1, -.7, -.1] }), y = person(m, YOU, { x: .38, z: 0, a: -.45, head: [-.3, 0, .05], face: { mouth: 'smirk', brow: .4, up: .6, look: [-1, 0] }, L: [.33, 1.32, .25], R: [-.33, 1.32, .25], eL: [1, -.6, 0], eR: [-1, -.6, 0] }); part(m); { const Q = (u, v) => h.pt([(u - .5) * .25, 1.03 + v * .27, .345 + v * .05]), C = [.97, .91, .76], A = m.n; m.quad(Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1), 0, C, undefined, .85); for (const v of [.34, .67]) m.quad(Q(0, v), Q(1, v), Q(1, v + .012), Q(0, v + .012), 0, mul(C, .86), undefined, .85); for (let k = (A + 4) * 16; k < m.n * 16; k += 16) m.f[k + 2] += .002; } return all({ ...s, focus: [0, 1, 0] }, { h, y });
    }, say: [['h', 'Čo zas vyviedol?', 23, 12, 38], ['y', 'Je to Bobi. Môže to byť čokoľvek.', 75, 13, 44]]
  }],
  [.47, -2, {
    w: .62, cam: { p: [.6, 1.7, 13], at: [0, 2.7, 0], fov: .56, move: [0, 0, -.9] }, build(m) {
      const s = forest(m, { pot: false, poster: false, seed: 6 }), h = person(m, HER, { x: -.35, z: 5, a: Math.PI - .15, R: [-.2, 1.1, .4], fL: [.1, .07, .2], fR: [-.1, .09, -.2] }), y = person(m, YOU, { x: .42, z: 5.2, a: Math.PI + .2, head: [.5, 0, 0], fL: [.1, .09, -.18], fR: [-.1, .07, .18] }); torch(m, h.pt([-.2, 1.1, .42]), [0, 0, -1]);
      return all({ ...s, moon: [.47, .87, .075], focus: [0, 1, 3], reach: 9, lights: [{ p: [-.2, 1.2, 1.6], r: 6, c: [.8, .7, .4] }, { p: [1.5, 1.2, -13], r: 9, c: [.15, .8, .25] }] }, { h, y });
    }, say: [['cap', 'Ťahanovský les. Polnoc.', 81, 10, 32]]
  }, {
    w: .38, cam: { p: [.45, 1.5, 2.9], at: [0, 1.62, 0], fov: .6 }, build: m => forest(m, { pot: false, poster: false, sign: true, seed: 9 }), say: []
  }]
];

const CONFESSION = [
  [.52, 2, {
    w: .62, cam: { p: [.9, 1.8, 4.5], at: [.25, 1.25, -.2], fov: .62 }, build(m) {
      const s = forest(m), v = sci(m, { x: -.92, z: -.35, a: Math.PI * .72, head: [.5, 0, 0], L: [.12, 1.22, .5], R: [-.1, 1.12, .5], face: { mouth: 'flat', brow: -.8, look: [.5, 0] } }), h = her(m, { x: 1.75, z: .5, face: { brow: .5, eyes: 'wide', mouth: 'o' }, head: [.25, 0, 0] }), y = you(m, { x: 2.45, z: .2, face: { brow: .8, mouth: 'wobble' }, head: [.3, 0, 0] });
      part(m); m.limb(v.pt([.02, 1.28, .5]), [-.12, .78, .05], .022, .022, [.6, .43, .3], 8); return all(s, { v, h, y });
    }, say: [['v', 'Meškáte. Je 00:04.', 20, 11, 33]]
  }, {
    w: .38, cam: { p: [.05, 1.5, 1.85], at: [-.02, 1.45, 0], fov: .56 }, build(m) { const s = forest(m, { pot: false }), v = person(m, VEDEC, { x: -.12, z: 0, a: .1, bare: 1, scar: [.1, .15, 1], L: [-.06, 1.19, .4], R: [.13, 1.0, .33], eL: [1, -.35, .2], head: [.05, .12, 0], face: { mouth: 'frown', brow: -.7, look: [.2, -.3] } }); return all({ ...s, lights: [{ p: [.8, 1, 1.2], r: 3, c: [.1, .34, .15] }] }, { v }); },
    say: [['v', 'Uhryzol ma. V\u00a0Kazimíre.', 27, 11, 46], ['v', 'Raz.', 82, 28, 22]]
  }],
  [.48, -2, {
    w: .5, cam: { p: [.12, 1.35, 2.9], at: [.08, 1.27, 0], fov: .6 }, build(m) {
      const s = village(m), v = person(m, VEDEC_YOUNG, { x: -.42, z: 0, a: .75, lean: -.12, bare: 1, L: [.12, 1.16, .56], R: [-.52, 1.6, .05], eR: [-1, .2, 0], head: [.1, -.12, .12], face: { mouth: 'shout', brow: 1.2, up: 1, eyes: 'wide', look: [.6, -.6] } }), p = v.pt([.12, 1.16, .56]), b = cat(m, BOBI, { x: p[0] + .4, y: p[1] - .33, z: p[2] + .02, a: -E, pitch: -.1, style: 'leap', size: 1.05, face: { angry: 1, mouth: 'open' } }); return all(s, { v, b });
    }, fx: { burst: [.56, .5, '#fff0c0'], sfx: [['CHRUM!', .74, .84, .2, -.08, '#ffb347']] }, say: [['cap', 'Kazimír, pred piatimi rokmi…', 74, 9, 50]]
  }, {
    w: .5, cam: { p: [.25, 1.6, 3.15], at: [.05, 1.4, 0], fov: .6 }, build(m) { const s = forest(m), v = sci(m, { head: [.25, 0, 0], L: [.1, 1.1, .35], face: { mouth: 'flat', brow: -.3, up: .3 }, R: [-.25, 1.0, .1] }), h = her(m, { lean: .12, L: [.35, 1.35, .35], R: [-.32, 1.4, .35], head: [.25, 0, 0], face: { mouth: 'shout', brow: -1.2, eyes: 'wide' } }); return all(s, { v, h }); },
    say: [['!h', 'Päť rokov ste varili kliatbu kvôli jednému uhryznutiu?!', 58, 17, 58], ['v', 'Je to pomalý recept.', 40, 89, 40]]
  }]
];

const ELSEWHERE = [
  [.56, 2, {
    w: .37, cam: { p: [.1, 1.75, 3.9], at: [.03, 1.35, 0], fov: .62 }, build(m) { const s = forest(m), v = sci(m, { head: [.35, -.15, 0], L: [.4, 1.8, .25], R: [-.2, 1.2, .42], face: { mouth: 'smirk', brow: -.7, look: [.3, .8] } }), h = her(m, { head: [.35, 0, .08], face: { mouth: 'flat', brow: .6, up: .4 } }); return all(s, { v, h }); },
    say: [['v', 'Jeho duša je inde.', 36, 9, 56], ['h', 'Ako to myslíte, inde?', 62, 89, 60]]
  }, {
    w: .63, cam: { p: [.32, .34, 1.75], at: [.02, .62, -1.2], fov: .78, move: [-.05, .02, -.25] }, build(m) { const s = neonStreet(m), g = duck(m, GRADSEY, { x: 0, z: 0, a: .12, size: 1.15, head: [.05, 0, .05] }); return all(s, { g }); }, fx: { rain: 1 },
    say: [['cap', 'Hongkong. Osemdesiate roky.', 21, 10, 34], ['cap', 'Volajú ho Gradsey.', 82, 90, 28]]
  }],
  [.44, -2, {
    w: .5, cam: { p: [-.05, 1.6, 3.1], at: [0, 1.46, 0], fov: .58 }, build(m) { const s = forest(m), v = sci(m, { head: [.2, 0, 0], face: { mouth: 'frown', brow: -1 }, L: [.12, 1.2, .25], R: [-.05, 1.12, .28] }), h = her(m, { lean: .1, L: [.12, 1.3, .38], R: [-.12, 1.3, .38], head: [.25, 0, 0], face: { mouth: 'shout', brow: 1.1, up: .4 } }); return all(s, { v, h }); },
    say: [['!h', 'Vráťte nám ho! Bolo to nedorozumenie!', 60, 17, 48], ['v', 'Pozrel sa mi do očí. A uhryzol.', 40, 86, 42]]
  }, {
    w: .5, cam: { p: [.98, 1.55, 2.75], at: [1.18, 1.5, 0], fov: .58 }, build(m) { const s = forest(m), h = her(m, { x: .85, z: .1, a: -.7, head: [-.25, 0, .06], L: [.12, 1.22, .2], R: [-.1, 1.18, .24], face: { mouth: 'smile', brow: .9, up: .3, look: [-.6, 0] } }), y = you(m, { x: 1.6, z: 0, a: -.3, scratched: 1, L: [.26, 1.4, .36], R: [-.2, 1.36, .38], head: [-.15, 0, -.06], face: { mouth: 'smile', brow: .4, up: .6, look: [-.5, 0] } }); return all({ ...s, focus: [1.2, 1, 0], lights: [{ p: [0, 1.4, 1.4], r: 3.6, c: [.1, .3, .14] }] }, { h, y }); },
    say: [['h', 'Hryzie každého, koho má rád. Nemyslel to zle.', 24, 15, 44], ['y', 'Pozrite. Mňa priam zbožňuje.', 77, 15, 40]]
  }]
];

const DOUBT = [
  [.5, 2, {
    w: .4, cam: { p: [.03, 1.62, 1.05], at: [0, 1.56, 0], fov: .56 }, build(m) { const s = forest(m, { pot: false }), v = person(m, VEDEC, { x: 0, z: 0, a: .12, head: [0, .05, .1], face: { mouth: 'wobble', brow: 1.3, up: .7, look: [.3, .3] } }); return all({ ...s, lights: [{ p: [.7, 1.2, 1], r: 2.6, c: [.1, .34, .15] }] }, { v }); },
    say: [['~v', '...On ma mal rád?', 28, 12, 46]]
  }, {
    w: .6, cam: { p: [.55, 1.6, 2.9], at: [-.05, 1.3, 0], fov: .56 }, build(m) { const s = forest(m), v = sci(m, { x: -.95, z: .1, a: .35, lean: -.05, bare: 1, L: [.02, 1.3, .3], R: [-.0, 1.24, .34], head: [.1, -.1, -.1], face: { mouth: 'shout', brow: -1.3, eyes: 'wide' } }), h = her(m, { head: [.2, 0, 0], face: { mouth: 'o', brow: .8, up: .8, eyes: 'wide' } }); return all(s, { v, h }); }, fx: { sfx: [['škrab', .11, .5, .085, -.25, '#fff'], ['škrab', .37, .56, .075, .15, '#fff']] },
    say: [['!v', 'Nie! Päť rokov to svrbí! Nič nepomáha!', 55, 13, 44]]
  }],
  [.5, -2, {
    w: .45, cam: { p: [.75, 1.55, .75], at: [1.2, 1.55, -1.7], fov: .62 }, build(m) { const s = forest(m, { pot: false }), h = person(m, HER, { x: .82, z: -1.15, a: 2.0, R: [-.12, 1.72, .55], point: -1, head: [-.55, 0, 0], face: { mouth: 'o', up: .7, look: [-1, 0] }, eR: [-.6, -.6, .3] }); return all({ ...s, focus: [1.2, 1, -1.5], amb: [.46, .48, .56], lights: [{ p: [.9, 1.8, -.2], r: 3, c: [.45, .45, .28] }] }, { h }); },
    say: [['h', 'A toto?', 17, 12, 24], ['off', 'Balzam Zlatá kačica. Len v Hongkongu. V roku 1989 ho prestali vyrábať.', 34, 86, 60, -6, 80]]
  }, {
    w: .33, cam: { p: [-.12, 1.6, 1.4], at: [0, 1.55, 0], fov: .56 }, build(m) { const s = forest(m, { pot: false }), h = person(m, HER, { x: 0, z: 0, a: -.35, L: [.05, 1.29, .17], eL: [.5, -1, .3], R: [-.13, 1.08, .2], head: [.0, 0, -.06], face: { mouth: 'flat', brow: -.4, up: .5, eyes: 'half', look: [-.8, 0] } }); return all({ ...s, lights: [{ p: [-.8, 1.1, 1], r: 2.6, c: [.1, .32, .14] }] }, { h }); },
    say: [['h', 'A nášho kocúra ste poslali... do Hongkongu.', 40, 13, 72], ['h', 'Do osemdesiatych rokov.', 62, 89, 66]]
  }, {
    w: .22, cam: { p: [0, 1.56, 1.02], at: [0, 1.53, 0], fov: .6 }, build(m) { const s = forest(m, { pot: false }), v = person(m, VEDEC, { x: 0, z: 0, a: 0, face: { mouth: 'flat', brow: .3, up: .6, eyes: 'shut' } }); return all({ ...s, lights: [{ p: [.5, .8, 1], r: 2.4, c: [.1, .34, .15] }] }, { v }); }, fx: { sfx: [['blup', .72, .88, .11, -.1, '#7dff6a']] }, say: []
  }]
];

const DEAL = [
  [.52, 2, {
    w: .54, cam: { p: [.2, 1.62, 3.3], at: [.22, 1.4, 0], fov: .58 }, build(m) { const s = forest(m), v = sci(m, { head: [.2, 0, 0], L: [.07, 1.29, .18], eL: [.5, -1, .3], R: [-.05, 1.08, .24], face: { mouth: 'flat', brow: .3, up: .4 } }), h = her(m, { x: .95, lean: .08, L: [.25, 1.15, .45], R: [-.2, 1.15, .45], head: [.25, 0, 0], face: { mouth: 'smile', brow: .6 } }), y = you(m, { x: 1.55, head: [.25, 0, 0], ...HIPS, face: { mouth: 'flat', brow: -.4 } }); return all(s, { v, h, y }); },
    say: [['h', 'Pošlite nás tam. My vám prinesieme liek a vy nás necháte zachrániť Bobiho.', 50, 14, 62]]
  }, {
    w: .46, cam: { p: [-.95, 1.72, 1.75], at: [.75, 1.3, -.05], fov: .72 }, build(m) { const s = forest(m), h = her(m, { x: .98, z: .32, a: -E + .5, head: [-.75, 0, 0], ...HIPS, face: { mouth: 'flat', brow: .7, look: [-.8, 0] } }), y = you(m, { x: 1.12, z: -.42, a: -E + .5, head: [.65, 0, 0], face: { mouth: 'flat', brow: .7, look: [.8, 0] } }); return all(s, { h, y }); },
    say: [['off', 'Kotol je len pre jedného.', 30, 12, 44, 3, 33]]
  }],
  [.48, -2, {
    w: .33, cam: { p: [.02, 1.6, 2.15], at: [.02, 1.56, 0], fov: .58 }, build(m) { const s = forest(m, { pot: false }), y = person(m, YOU, { x: -.3, z: -.05, a: .75, L: [.02, 1.32, .5], R: [-.22, .85, .1], head: [.1, .05, 0], face: { mouth: 'smile', brow: .9, look: [.6, 0] } }), h = person(m, HER, { x: .34, z: .02, a: -.75, head: [-.15, -.05, -.05], face: { mouth: 'wobble', brow: 1, up: .3, look: [-.6, .3] } }); return all({ ...s, lights: [{ p: [0, 1, 1.4], r: 3, c: [.1, .32, .14] }] }, { h, y }); },
    say: [['y', 'Musíš ísť ty. Ty poznáš Bobiho najlepšie.', 38, 14, 70]]
  }, {
    w: .27, cam: { p: [-.12, 1.56, 1.02], at: [0, 1.52, 0], fov: .58 }, build(m) { const s = forest(m, { pot: false }), h = person(m, HER, { x: 0, z: 0, a: -.2, head: [0, -.02, 0], face: { mouth: 'smirk', brow: -.8, look: [-.3, .1] } }); return all({ ...s, lights: [{ p: [-.6, 1.0, 1], r: 2.6, c: [.1, .36, .15] }] }, { h }); },
    say: [['h', 'Spoznám ho aj ako káčera.', 45, 12, 72]]
  }, {
    w: .4, cam: { p: [0, 1.5, 2.6], at: [0, 1.32, 0], fov: .62 }, build(m) { const s = forest(m), v = sci(m, { x: -.69, lean: .24, a: E, R: [-.06, 1.12, .72], L: [.3, .85, .0], eR: [-.6, -1, 0], head: [-.6, 0, 0], face: { mouth: 'smile', brow: -.2, look: [.9, 0] } }), h = her(m, { x: .66, z: .1, lean: .24, a: -E, R: [-.04, 1.18, .72], L: [.3, .9, .0], eR: [-.6, -1, 0], head: [.55, 0, 0], face: { mouth: 'smile', brow: -.5, look: [-.9, 0] } }); return all(s, { v, h }); },
    say: [['v', 'Jeden balzam. Jeden káčer.', 45, 12, 58]]
  }]
];

const JUMP = [
  [.5, 2, {
    w: .46, cam: { p: [.45, 1.6, 2.5], at: [-.3, 1.32, 0], fov: .58 }, build(m) { const s = forest(m), v = sci(m, { a: E - .45, head: [-.25, 0, 0], L: [.18, 1.5, .38], point: 1, R: [-.22, 1.0, .1], face: { mouth: 'flat', brow: -.2, up: .4 } }); return all(s, { v }); },
    say: [['v', 'Nájdite ho a pohladkajte. To kliatbu zlomí.', 69, 14, 52], ['~v', 'A povedzte mu, že sa nehnevám. Veľmi.', 72, 84, 48]]
  }, {
    w: .54, cam: { p: [.1, 1.66, 2.5], at: [.12, 1.43, 0], fov: .56 }, build(m) { const s = forest(m, { smoke: 0 }), h = her(m, { x: .5, z: -.72, a: -.85, L: [.08, 1.16, .46], R: [-.1, 1.2, .48], head: [-.1, -.05, 0], face: { mouth: 'smile', brow: .9, look: [-.5, .2] } }), y = you(m, { x: -.24, z: -.72, a: .85, R: [.0, 1.16, .44], L: [.1, 1.12, .44], head: [.1, .06, 0], face: { mouth: 'smile', brow: 1, look: [.5, -.1] } }); return all({ ...s, focus: [.1, 1, -.4] }, { h, y }); },
    say: [['y', 'Prines ho domov.', 21, 13, 36], ['h', 'Prinesiem.', 80, 20, 27]]
  }],
  [.5, -2, {
    w: .3, cam: { p: [.4, .95, 3.7], at: [.05, 1.72, 0], fov: .7 }, build(m) {
      const s = forest(m, { smoke: 0 }), h = her(m, { x: .02, y: 1.02, z: 0, a: -.35, L: [.5, 1.75, .1], R: [-.5, 1.75, .1], eL: [1, .2, 0], eR: [-1, .2, 0], fL: [.2, .32, .12], fR: [-.14, .16, -.2], head: [.1, .05, 0], face: { mouth: 'shout', brow: .9, up: .6, eyes: 'shut' } }); part(m); for (let i = 0; i < 16; i++) { const a = i * .393, r = .5 + (i % 3) * .16, y = 1.0 + (i % 4) * .16; m.limb([Math.cos(a) * .38, .85, Math.sin(a) * .38], [Math.cos(a) * r, y, Math.sin(a) * r], .05, .012, [.45, 1, .45], 7); m.ball(Math.cos(a) * r * 1.12, y + .1, Math.sin(a) * r * 1.12, .035, .045, .035, [.5, 1, .5]); } return all(s, { h });
    }, fx: { burst: [.52, .55, '#b8ffb0'], sfx: [['ČĽUP!', .5, .87, .2, -.08, '#7dff6a']] }, say: []
  }, {
    w: .44, cam: { p: [0, 1.6, 3.3], at: [0, 1.22, 0], fov: .56 }, build(m) { const s = forest(m), v = sci(m, { a: .75, head: [-.1, 0, 0], L: [.2, 1.1, .34], face: { mouth: 'flat', brow: .7, up: .5, look: [.7, 0] } }), y = you(m, { x: 1.0, z: .05, a: -.6, head: [.05, .15, 0], face: { mouth: 'flat', brow: .8, look: [-.6, -.6] } }); return all(s, { v, y }); },
    say: [['~v', '...Dáte si čaj?', 26, 13, 38]]
  }, { w: .26, black: true, fx: { eyes: 1, sfx: [['KVAK!', .5, .7, .24, -.1, '#ffd23f']] }, say: [] }]
];
// ---------- the ending, opened by the game after the night in the hotel ----------
const day = s => ({ ...s, stars: false, sky: [[.98, .74, .5], [.5, .7, .92]], keyC: [.95, .85, .68], amb: [.62, .62, .66], fog: .004 });
const onShoulder = (m, h, a, side, p) => { const [x, y, z] = h.head; return cat(m, BOBI, { x: x + Math.cos(a) * .155 * side, y: y - .25, z: z - Math.sin(a) * .155 * side, a, style: 'perch', size: .6, ...p }); }; // side: 1 her left, -1 her right
const MORNING = [
  [.5, 2, {
    w: .36, black: true, fx: { sfx: [['vrrrr', .34, .36, .13, -.1, '#8fd3ff'], ['vrrrr', .64, .62, .1, .08, '#8fd3ff']] }, say: [['cap', 'Hotel v Hongkongu. Tma. A na vankúši niekto pradie.', 50, 12, 76]]
  }, {
    w: .64, cam: { p: [-10, 3.2, 47], at: [-.5, 10.6, -4], fov: .72, move: [0, .5, -3] }, build: m => day(estate(m)),
    say: [['cap', 'Ráno. Žiadny neón. Žiadne taxíky. Košice.', 32, 9, 58]]
  }],
  [.5, -2, {
    w: .5, cam: { p: [.1, 1.72, 2.2], at: [0, 1.55, 0], fov: .56 }, build(m) { const s = livingRoom(m), h = person(m, HER, { x: 0, z: .1, a: .15, head: [0, -.04, 0], L: [.2, 1.12, .3], R: [-.2, 1.12, .3], face: { mouth: 'o', brow: 1, up: .8, eyes: 'wide', look: [0, .9] } }), b = onShoulder(m, h, .15, 1, { face: { eyes: 'half' } }); return all(s, { h, b }); },
    say: [['h', 'Bobi? Si to ty?', 22, 15, 34], ['b', 'Mňau.', 79, 13, 24]]
  }, {
    w: .5, cam: { p: [0, 1.62, 2.7], at: [.02, 1.46, 0], fov: .58 }, build(m) { const s = livingRoom(m), h = person(m, HER, { x: -.36, z: .1, a: .5, head: [.3, 0, 0], L: [.3, 1.15, .3], R: [-.2, 1.1, .25], face: { mouth: 'smile', brow: .9, up: .4, look: [.7, 0] } }), b = onShoulder(m, h, .5, -1, { face: { eyes: 'half' } }), y = person(m, YOU, { x: .44, z: 0, a: -.5, head: [-.25, 0, .05], L: [.34, 1.35, .3], R: [-.3, 1.3, .32], face: { mouth: 'smile', brow: 1.1, up: .8, eyes: 'wide', look: [-.6, .3] } }); return all(s, { h, b, y }); },
    say: [['y', 'Ty si ho naozaj priniesla!', 77, 13, 42], ['h', 'Najprv ma viedol on.', 24, 88, 40]]
  }]
];
const HAPPY = [
  [.48, 2, {
    w: .56, cam: { p: [.12, 1.6, 3.1], at: [.05, 1.42, 0], fov: .6 }, build(m) { const s = forest(m), v = sci(m, { bare: 1, L: [.06, 1.2, .36], R: [.0, 1.12, .34], head: [.15, .05, 0], face: { mouth: 'smile', brow: 1.1, up: .6, eyes: 'wide' } }), h = her(m, { head: [.25, 0, 0], L: [.12, 1.2, .3], R: [-.12, 1.2, .3], face: { mouth: 'smile', brow: .7, up: .3 } }), b = onShoulder(m, h, -E, 1, { x: h.head[0] + .15, a: -E + .5, face: { eyes: 'half' } }); return all(s, { v, h, b }); },
    say: [['v', 'Nesvrbí to! Po piatich rokoch to nesvrbí!', 32, 13, 48], ['h', 'Tak už žiadne kliatby.', 76, 88, 40]]
  }, {
    w: .44, cam: { p: [.03, 1.6, 1.15], at: [0, 1.54, 0], fov: .58 }, build(m) { const s = forest(m, { pot: false }), v = person(m, VEDEC, { x: 0, z: 0, a: .1, head: [0, .03, .06], face: { mouth: 'wobble', brow: 1.1, up: .6, look: [.3, .2] } }); return all({ ...s, lights: [{ p: [.7, 1.2, 1], r: 2.6, c: [.2, .34, .2] }] }, { v }); },
    say: [['~v', 'Môžem si ho... pohladkať?', 30, 11, 52], ['off', 'CHRUM!', 80, 88, 30, 104, 70]]
  }],
  [.52, -2, {
    w: .62, cam: { p: [-.1, 1.62, 2.0], at: [.0, 1.27, -.1], fov: .62, move: [0, 0, .18] }, build(m) { const s = nook(m), b = bobi(m, { head: [.55, 0, .06], face: { eyes: 'shut' } }); return all(s, { b }); },
    say: [['cap', 'Toto je Bobi. Je doma.', 24, 10, 42], ['cap', 'A nikdy nič zlé neurobil.', 72, 91, 46]]
  }, {
    w: .38, cam: { p: [0, 1.6, 2.35], at: [0, 1.5, 0], fov: .56 }, build(m) { const s = livingRoom(m), h = person(m, HER, { x: -.25, z: .1, a: .3, head: [.1, 0, -.12], L: [.12, 1.1, .28], R: [-.15, 1.05, .25], face: { mouth: 'smile', brow: .8, eyes: 'half' } }), y = person(m, YOU, { x: .27, z: 0, a: -.25, head: [-.1, 0, .1], L: [.2, 1.05, .25], R: [-.15, 1.1, .3], face: { mouth: 'smile', brow: .7, up: .2 } }); return all(s, { h, y }); },
    say: [['cap', 'Koniec.', 50, 91, 40]]
  }]
];
export const ENDING = [MORNING, HAPPY];
export const PAGES = [HOMEPAGE, LETTER, CONFESSION, ELSEWHERE, DOUBT, DEAL, JUMP];
// behind the start menu: Bobi in his corner, and once the story has been read only the letter is left
export const cover = done => ({ cam: { p: [-.3, 1.66, 2.25], at: [-.17, 1.26, -.1], fov: .66, move: [0, 0, 0] }, build(m) { const s = nook(m, { letter: done, dim: done }); if (!done) bobi(m, { head: [.5, 0, .06], face: { eyes: 'half' } }); return s; } });
