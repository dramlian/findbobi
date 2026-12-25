// How everybody and everything personal looks. PLACEHOLDERS: change these once there are photos.
// Colours are [red, green, blue] from 0 to 1. hair: 'wavy' | 'short' | 'tufts'; iris = eye colour; female = body and face shape; stubble: true for a light beard shadow
export const HER = { female: true, skin: [1, .83, .73], hair: 'wavy', hairC: [.44, .26, .16], iris: [.45, .32, .16], lip: [.85, .42, .42], top: [.8, .18, .22], legs: [.2, .26, .44], shoes: [.95, .93, .9], scarf: [.96, .78, .38], size: .96 };
export const YOU = { skin: [.97, .79, .67], hair: 'short', hairC: [.24, .16, .12], iris: [.36, .25, .15], stubble: true, top: [.24, .4, .66], legs: [.25, .26, .32], shoes: [.32, .24, .21], crew: true, size: 1.05 };
export const VEDEC = { skin: [.95, .8, .71], hair: 'tufts', hairC: [.9, .9, .93], iris: [.35, .5, .62], browT: 5.2, top: [.95, .95, .93], legs: [.32, .28, .3], shoes: [.15, .13, .14], coat: true, tie: [.5, .18, .46], glasses: true, moustache: true, nose: 1.3, size: 1.02 };
export const VEDEC_YOUNG = { ...VEDEC, hairC: [.4, .26, .16], coat: false, top: [.8, .72, .5] };
export const BOBI = { fur: [.56, .58, .63], light: [.8, .81, .85], dark: [.4, .42, .48], eyes: [.62, .8, .22], eyes2: [.93, .9, .25], nose: [.9, .55, .58], stripes: true, size: 1.3 };
export const GRADSEY = { fur: BOBI.fur, light: BOBI.light, dark: BOBI.dark, eyes: BOBI.eyes, bill: [1, .6, .12], size: 1 };
export const HOME = { sofa: [.2, .62, .3], sofaDark: [.15, .5, .24], wall: [.72, .72, .74], floor: [.55, .47, .42], rug: [.62, .6, .62], wood: [.5, .42, .37] };
export const NOOK = { wall: [.84, .82, .78], blanket: [.68, .5, .45], board: [.5, .28, .16], runner: [.78, .08, .14], gnomeRed: [.76, .07, .15], terracotta: [.76, .38, .24] };
// the block: 8 floors, 18 windows wide, three entrances. home = [window from the left, floor from the bottom], both counted from 0
export const BLOCK = { wall: [.62, .64, .68], white: [.95, .95, .95], lime: [.66, .88, .16], seam: [.46, .48, .53], glass: [.13, .15, .24], lit: [1, .86, .45], floors: 8, cols: 18, home: [7, 4] };
export const KITCHEN = { wall: [.82, .79, .72], cabinet: [.93, .91, .84], tiles: [.42, .29, .25], floor: [.72, .59, .47], table: [.5, .28, .2], chair: [.82, .5, .18], metal: [.42, .46, .52], tulip: [.84, .1, .16], cup: [.12, .38, .24] };
