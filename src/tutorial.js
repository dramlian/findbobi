// The first minute of the game: one control at a time, each card stays until the player has really done it. Enter skips the whole thing.
// main.js reports what the player does with did(what, amount).
const K = k => `<kbd>${k}</kbd>`;
const STEPS = [ // [what must be done, how much of it, text]
  ['look', 500, `Klikni do hry a pohybom ${K('myši')} sa rozhliadni`],
  ['walk', 5, `${K('W')} ${K('A')} ${K('S')} ${K('D')} chôdza`],
  ['run', 10, `Drž ${K('Shift')} a ${K('W')}: beh`],
  ['jump', 1, `${K('Medzerník')} skok`],
  ['view', 2, `${K('C')} pohľad vlastnými očami, ešte raz ${K('C')} a si späť`],
  ['read', 12, `${K('F')} vojsť dnu alebo nastúpiť do auta<br>${K('E')} rozprávať sa &nbsp; ${K('M')} mapa<br>${K('Esc')} pauza a všetky ovládacie klávesy`] // read: seconds on screen
];
export function createTutorial(el) {
  let i = 0, done = 0, rest = 0;
  const show = () => { const s = STEPS[i]; el.innerHTML = s ? `<small>${i + 1} / ${STEPS.length}</small><div>${s[2]}</div><i><b></b></i><small>Enter: preskočiť</small>` : ''; el.classList.remove('ok'); };
  show();
  return {
    get active() { return i < STEPS.length; },
    did(what, n = 1) { if (rest || STEPS[i]?.[0] !== what) return; done += n; const k = Math.min(1, done / STEPS[i][1]); el.querySelector('b').style.width = k * 100 + '%'; if (k === 1) { rest = .7; el.classList.add('ok'); } },
    skip() { i = STEPS.length; show(); },
    update(dt, visible) { el.style.display = visible && i < STEPS.length ? 'block' : 'none'; if (!visible) return; if (rest) { if ((rest -= dt) <= 0) { rest = done = 0; i++; show(); } } else this.did('read', dt); }
  };
}
