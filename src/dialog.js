// The conversation box: who speaks, what they say, and a list of answers to choose from. No story here, see quest.js.
// A node is { name, zh, text: 'line' or ['page', 'page'], options: [{ t: 'answer', go: () => next node or null }] }. A node without options closes after its last page.
export function createDialog(box) {
  const D = { person: null }; let node = null, page = 0, at = 0, age = 0, wheel = 0;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const pages = () => [].concat(node.text), choosing = () => page === pages().length - 1 && node.options?.length > 0;
  Object.defineProperty(D, 'active', { get: () => !!node });
  function draw() {
    box.style.display = node ? 'block' : 'none'; box.textContent = ''; if (!node) return;
    box.append(el('b', '', node.name)); if (node.zh && !page) box.append(el('small', '', `「${node.zh}」`)); box.append(el('p', '', pages()[page]));
    if (choosing()) node.options.forEach((o, i) => { const e = el('div', i === at ? 'on' : '', o.t); e.onmousedown = v => { v.stopPropagation(); at = i; D.next(); }; box.append(e); });
    box.append(el('i', '', choosing() ? (node.options.length > 1 ? 'W / S alebo koliesko: vybrať     ' : '') + 'E alebo klik: povedať' : 'E alebo klik: ďalej'));
  }
  const show = n => { node = n || null; page = at = age = 0; if (!node) D.person = null; draw(); };
  D.open = (person, n) => { D.person = person; show(n); };
  D.close = () => show(null);
  D.move = d => { if (choosing()) { const n = node.options.length; at = (at + d + n) % n; draw(); } };
  D.next = () => { if (!node || age < .25) return; if (choosing()) show(node.options[at].go?.()); else if (page < pages().length - 1) { page++; age = 0; draw(); } else D.close(); };
  D.key = code => {
    if (code === 'KeyW' || code === 'ArrowUp') D.move(-1); else if (code === 'KeyS' || code === 'ArrowDown') D.move(1);
    else if (['KeyE', 'Enter', 'Space', 'NumpadEnter'].includes(code)) D.next(); else if (/^Digit[1-9]$/.test(code) && choosing() && +code[5] <= node.options.length) { at = code[5] - 1; D.next(); }
  };
  D.wheel = dy => { wheel += dy; if (Math.abs(wheel) > 40) { D.move(Math.sign(wheel)); wheel = 0; } };
  D.update = dt => { age += dt; if (D.person) D.person.talk = Math.max(D.person.talk, .5); }; // whoever is talking stands still and looks at the player
  return D;
}
