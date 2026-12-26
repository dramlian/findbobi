// The story: what has happened so far, what everybody says about it, the current goal and the money. Saved in the browser as bobi.quest.
// stage: ask (find out where to begin) > shop (find a grocer) > office (taxi service) > work (earn) > buy (the map) > search (ask around with the map)
import { LINES } from './actors.js';
const MAP = 30, BALM = 45, KEY = 'bobi.quest', FRESH = { stage: 'ask', money: 0, hired: false, map: false, balm: false };
const female = p => [1, 2, 5].includes(p.kind) || p.kind === 4 && p.v % 2 === 1;
const HELLO = [['早晨！', 'Dobrý deň! Môžem vám pomôcť?'], ['係？', 'Áno? Prajete si?'], ['你好！', 'Dobrý! Vy ste tu nová, však?'], ['咩事呀？', 'Čo sa deje? Trochu sa ponáhľam.']];
const NO = ['Kačica, čo sa správa ako mačka? To musíte menej ponocovať, slečna.', 'Poznám mačku, ktorá sa správa ako kačica. To vám asi nepomôže.', 'Kačice vidím len vo výklade. A tie sa už nesprávajú nijako.', 'Mňaukala? Nie, takú by si človek pamätal.', 'Moja svokra syčí a hryzie, ale kačica to nie je.', 'Nie, ale ak ju nájdete, dajte vedieť. To chcem vidieť.', 'Kačicu nie. Ale včera mi niekto ukradol rybu z balkóna.'];

export function createQuest({ player, city, actors, shops, ride, taxi, guide, dialog, say }) {
  let q = { ...FRESH }; try { q = { ...FRESH, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
  const Q = { get state() { return q; } }, answers = new WeakMap(); let asked = 0, greeted = q.stage !== 'ask', door = null; // door: the shop she was in a moment ago
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch { } };
  const to = stage => { q.stage = stage; save(); }, need = () => (q.map ? 0 : MAP) + (q.balm ? 0 : BALM);
  Q.reset = () => { try { localStorage.removeItem(KEY); } catch { } };
  Q.paid = n => { q.money += n; if (q.stage === 'work' && q.money >= need()) { to('buy'); say(`+ $${n}\nMám dosť na mapu! Kúpim ju v hocijakých potravinách.`, 6); } else save(); };

  // ---------- conversations ----------
  const BYE = { t: 'Dovidenia.', go: () => null }, DUCK = 'Hľadám kačicu, ktorá sa správa ako mačka. Nevideli ste ju?';
  function person(p) { // anybody without a part in the story
    const name = p.role === 'keeper' ? female(p) ? 'Predavačka' : 'Predavač' : p.role === 'porter' ? 'Nosič' : shops.room ? female(p) ? 'Zákazníčka' : 'Zákazník' : female(p) ? 'Okoloidúca' : 'Okoloidúci', hi = HELLO[p.line % HELLO.length], back = () => ({ name, text: 'Ešte niečo?', options });
    const duck = () => {
      if (q.stage === 'ask') { answers.set(p, 1); to('shop'); return { name, text: ['Kačica, ktorá sa správa ako mačka? Netuším.', 'Ale ak v tomto meste niečo hľadáte, kúpte si mapu. Predávajú ju v potravinách. Nejaké sú tu nablízku, len sa pozerajte po okolí. Hľadajte nápis 士多.'], options: [{ t: 'Ďakujem, pozriem sa!', go: () => null }, { t: 'A kde sú tie najbližšie?', go: () => ({ name, text: where('grocery') }) }] }; }
      if (answers.has(p)) return { name, text: 'Ako vravím, o kačici nič neviem.', options }; answers.set(p, 1); return { name, text: NO[asked++ % NO.length], options };
    };
    const chat = () => { const l = (p.lines || LINES), [zh, text] = l[p.line++ % l.length]; return { name, zh, text, options }; };
    const options = [{ t: DUCK, go: duck }, { t: 'Čo je nové?', go: chat }];
    if (!shops.room) { // directions in words, the way people give them
      if (['shop', 'buy'].includes(q.stage)) options.push({ t: 'Kde sú tu potraviny?', go: () => ({ name, text: where('grocery'), options }) }); if (q.map && !q.balm) options.push({ t: 'Kde je tu lekáreň?', go: () => ({ name, text: where('pharmacy'), options }) });
      if (q.stage === 'work') options.push({ t: 'Kde nájdem taxík?', go: () => ({ name, text: 'Pred hotelmi vždy nejaký stojí. Alebo dole na pobreží, pri móle.', options }) });
    }
    if (p.role === 'keeper' && shops.room.type === 'pharmacy') options.unshift(balm(name, back)); else if (p.role === 'keeper' && !q.map) options.push({ t: 'Predávate mapy mesta?', go: () => ({ name, text: 'Mapy nie. Skúste potraviny, nápis 士多.', options }) });
    options.push(BYE); return { name, zh: hi[0], text: hi[1], options };
  }
  const balm = (name, back) => q.balm ? { t: 'Ten balzam naozaj funguje?', go: () => ({ name, text: 'Zlatá kačica? Na uhryznutie najlepší. A na zlú náladu tiež.', options: [{ t: 'Uvidíme.', go: back }, BYE] }) } : { t: 'Máte balzam Zlatá kačica?', go: () => ({ name, text: `Máte šťastie, zostal mi posledný. Stojí ${BALM} dolárov.`, options: [q.money >= BALM ? { t: `Beriem ho. ($${BALM})`, go: () => { q.money -= BALM; q.balm = true; if (q.stage === 'buy' && q.money < MAP) q.stage = 'work'; save(); return { name, text: 'Nech sa páči. Natierať dvakrát denne a nedráždiť mačky.' }; } } : { t: 'Teraz nemám dosť peňazí.', go: () => ({ name, text: 'Nevadí, odložím vám ho pod pult.' }) }, { t: 'Ešte si to rozmyslím.', go: () => null }] }) };
  function grocer(p) {
    const name = female(p) ? 'Predavačka v potravinách' : 'Predavač v potravinách', [zh, text] = p.lines[p.line++ % p.lines.length], options = [];
    const why = { name, text: 'Nech sa páči, celé mesto na jednom papieri. A načo vám je mapa, ak sa smiem spýtať?', options: [{ t: 'Hľadám kačicu, ktorá sa správa ako mačka.', go: () => ({ name, text: ['Kačicu. Ako mačka. Aha.', 'Tak choďte von a pýtajte sa ľudí. Teraz, keď máte mapu, vám aspoň majú kde ukázať, kam ísť.'], options: [{ t: 'Ďakujem vám!', go: () => null }] }) }] };
    const job = { name, text: ['Tak si nájdite prácu! Taxislužba práve naberá vodičov.', 'Je dole na pobreží, ale sama by ste tam blúdili do večera. Môj syn Ming vás tam zavedie. Počká na vás vonku pred dverami.'], options: [{ t: 'Taxikárka v Hongkongu. Prečo nie.', go: () => { if (['ask', 'shop'].includes(q.stage)) to('office'); return null; } }] };
    if (!q.map) options.push({ t: 'Chcela by som mapu mesta.', go: () => ({ name, text: `Mapa stojí ${MAP} dolárov.`, options: q.money >= MAP ? [{ t: `Beriem ju. ($${MAP})`, go: () => { q.money -= MAP; q.map = true; to('search'); say('Mám mapu!  M: otvoriť', 5); return why; } }, { t: 'Ešte si to rozmyslím.', go: () => null }] : [{ t: q.hired ? 'Ešte nemám dosť peňazí.' : 'Nemám pri sebe žiadne peniaze.', go: () => q.hired ? { name, text: 'Mapa vám neutečie. Ešte pár zákazníkov a je vaša.' } : job }] }) });
    if (!q.balm) options.push({ t: 'Nemáte balzam Zlatá kačica?', go: () => ({ name, text: `To musíte do lekárne, hľadajte nápis 藥. Lacný nie je, pýtajú zaň ${BALM} dolárov.`, options }) });
    options.push({ t: DUCK, go: () => ({ name, text: q.map ? 'Pýtajte sa ľudí vonku. Niekto ju určite videl.' : 'V tomto meste bez mapy nenájdete ani vlastné topánky. Kúpte si ju u mňa.', options }) }, BYE);
    return { name, zh, text, options };
  }
  function boss() {
    const name = 'Dispečer Wong', rules = ['Vezmite si taxík pred kanceláriou. Jazdite po uliciach a dívajte sa na chodníky. Kto chce odviezť, zamáva a pribehne k vám. Vy len spomaľte a zastavte.', 'Mesto nepoznáte? To nič. Zákazník vám povie, kde doľava a kde doprava. Na mieste uvidíte na ceste žltý kruh. Zastavte v ňom a dostanete zaplatené.'];
    if (q.hired) return { name, text: 'Tak čo, ako ide práca?', options: [{ t: 'Ako to vlastne funguje?', go: () => ({ name, text: rules }) }, { t: DUCK, go: () => ({ name, text: 'V taxíku som už viezol všeličo, ale mňaukajúcu kačicu ešte nie.' }) }, BYE] };
    return { name, zh: '金龍的士，咩事？', text: 'Taxislužba Zlatý drak. Potrebujete odviezť?', options: [{ t: 'Počula som, že hľadáte vodičov.', go: () => ({ name, text: 'Hľadám ako blázon! Traja mi dali výpoveď. Viete šoférovať?', options: [{ t: 'Viem. Aspoň v Košiciach som vedela.', go: () => { q.hired = true; to(q.map ? 'search' : q.money >= need() ? 'buy' : 'work'); return { name, text: ['Neviem, kde to je, ale beriem vás!', ...rules] }; } }, { t: 'Radšej si to rozmyslím.', go: () => null }] }) }, BYE] };
  }
  function boy() {
    const name = 'Ming', options = [{ t: 'Koľko máš rokov?', go: () => ({ name, text: 'Osem. Ale na budúci mesiac už deväť!', options }) }, { t: 'Nevidel si kačicu, ktorá sa správa ako mačka?', go: () => ({ name, text: 'Kačica ako mačka? Ha! Ocko hovorí, že slečny z Európy majú zvláštne nápady.', options }) }, { t: 'Je to ešte ďaleko?', go: () => ({ name, text: guide.there ? 'Veď sme tu! Pán Wong je tam za pultom.' : 'Ani nie. Stále dole, až k vode.' }) }, { t: 'Veď ma ďalej.', go: () => null }];
    return { name, text: 'Áno, slečna?', options };
  }
  Q.talk = p => dialog.open(p, p.son && p === guide.boy ? boy() : p.boss ? boss() : p.role === 'keeper' && shops.room?.type === 'grocery' ? grocer(p) : person(p));

  // ---------- goal ----------
  // she stands at the shop door while she is inside
  const me = () => shops.room ? shops.door : player, off = o => Math.hypot(o.x - me().x, o.z - me().z);
  function where(type) { // the nearest shop of a kind, described in words
    const d = city.doors.filter(d => d.type === type).sort((a, b) => off(a) - off(b))[0], dx = d.x - me().x, dz = d.z - me().z, way = Math.abs(dz) > Math.abs(dx) ? dz > 0 ? 'dole smerom k moru' : 'hore smerom ku kopcu' : dx > 0 ? 'smerom na východ' : 'smerom na západ';
    return off(d) < 25 ? `Veď ste skoro pred nimi! ${d.name[0]}, ${d.name[1]}. Pár krokov odtiaľto.` : `Skúste ${d.name[0]}, ulica ${d.street[0]}. Je to ${way}, asi ${Math.max(1, Math.round(off(d) / 50)) * 50} metrov.`;
  }
  // { text, at: { x, z } to mark on the paper map once she has it }
  Q.goal = () => {
    const f = taxi.fare;
    if (f) return { text: f.phase === 'board' ? 'Zastav, zákazník beží k taxíku' : ride.car === f.car ? 'Počúvaj zákazníka a odvez ho, kam potrebuje' : 'Vráť sa k zákazníkovi do taxíka' };
    if (q.stage === 'ask') return { text: 'Opýtaj sa niekoho na kačicu, ktorá sa správa ako mačka' };
    if (q.stage === 'shop') return { text: 'Nájdi potraviny (士多) a kúp mapu' };
    if (q.stage === 'office') return { text: guide.there ? 'Porozprávaj sa s pánom Wongom v taxislužbe' : guide.waiting ? 'Ming ťa čaká. Stlač E a choď za ním' : 'Choď za Mingom k taxislužbe' };
    if (q.stage === 'work') return { text: (taxi.inTaxi() ? 'Jazdi pomaly pri ľuďoch, zákazník dobehne sám' : 'Nasadni do taxíka a zarob si') + `  ($${q.money} z $${need()})` };
    if (q.stage === 'buy') return { text: 'Nájdi hocijaké potraviny (士多) a kúp mapu!' };
    return { text: 'Pýtaj sa ľudí na kačicu' + (q.balm ? '' : '. V lekárni (藥) kúp balzam') };
  };
  Q.update = (dt, ready) => { if (!ready) return; if (q.stage === 'office' && !shops.room && !shops.busy && !guide.boy) guide.start(door); else if (q.stage !== 'office' && guide.boy) guide.stop(); door = shops.door ? { x: shops.door.sx, z: shops.door.sz, nx: shops.door.nx, nz: shops.door.nz } : null; if (!greeted) { greeted = true; say('Bobi je niekde v tomto meste. V kačacom tele.\nNiekto ho predsa musel vidieť. Spýtam sa ľudí.', 8); } };
  return Q;
}
