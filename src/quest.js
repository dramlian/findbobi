// The story: what has happened so far, what everybody says about it, the current goal and the money. Saved in the browser as bobi.quest.
// stage: ask (find out where to begin) > shop (find a grocer) > office (taxi service) > work (earn) > buy (the map) > search (ask around with the map; the fifth person knows)
// > duck (go to the lookout) > follow (the duck leads) > monk (hear the prophecy) > tea (buy milk tea) > bring (take it back) > home (Bobi is back: balm, hotel, sleep) > end
import { LINES } from './actors.js';
import { LX, L2, L3, MONK } from './city.js';
const MAP = 30, BALM = 45, TEA = 8, ROOM = 60, SNACK = 5, HATS = 60, CAKE = 12, KNOWS = 5, KEY = 'bobi.quest', FRESH = { stage: 'ask', money: 0, hired: false, map: false, balm: false, asked: 0, tea: false, room: false, hat: false };
const female = p => [1, 2, 5].includes(p.kind) || p.kind === 4 && p.v % 2 === 1;
const HELLO = [['早晨！', 'Dobrý deň! Môžem vám pomôcť?'], ['係？', 'Áno? Prajete si?'], ['你好！', 'Dobrý! Vy ste tu nová, však?'], ['咩事呀？', 'Čo sa deje? Trochu sa ponáhľam.']];
const NO = ['Kačica, čo sa správa ako mačka? To musíte menej ponocovať, slečna.', 'Poznám mačku, ktorá sa správa ako kačica. To vám asi nepomôže.', 'Kačice vidím len vo výklade. A tie sa už nesprávajú nijako.', 'Mňaukala? Nie, takú by si človek pamätal.', 'Moja svokra syčí a hryzie, ale kačica to nie je.', 'Nie, ale ak ju nájdete, dajte vedieť. To chcem vidieť.', 'Kačicu nie. Ale včera mi niekto ukradol rybu z balkóna.'];

const LIES = ['Zajtra? Dobre. Máte poctivé oči.', 'No dobre, zajtra. Zapíšem si vás na papierik.', 'Zajtra je tiež deň. Verím vám.'];
const HAT = ['Slečna... vy máte na pleci mačku.', 'Pekný papagáj. Počkať... on zamňaukal?', 'Tá mačka sa na mňa díva, ako keby som jej niečo dlhoval peniaze.', 'V tomto meste som už videl všeličo. Ale mačku na pleci ešte nie.'];
// what Bobi does with a treat, and with her tea and cake
const YUM = ['Chrum, chrum. (Zjedol rybku aj s chvostom a už pozerá na ďalšiu.)', 'Mňau! (Zjedol ju tak rýchlo, že si to ani nevšimol. Tvrdí, že žiadnu nedostal.)', 'Prrrrr. (Pradie ti rovno do ucha. Dychom od rybičiek.)', '(Oňuchal ju, urazene sa odvrátil... a zjedol ju, keď si myslel, že sa nepozeráš.)'];
const SIP = ['Hladký, silný a sladký. Bobi strčil do pohára labku a potom ju dlho a zamyslene olizoval.', 'Presne taký, aký zachránil mníchove čakry. Aj tvoje sú hneď vyššie.', 'Bobi sa tvári, že čaj ho nezaujíma. Fúzy má od mlieka.'];
const BITE = ['Ešte teplý. Odhryzla si si raz. Zvyšok záhadne zmizol a Bobi má na fúzoch omrvinky.', 'Chrumkavý okraj, sladký žĺtkový krém. Bobi dostal okraj. Žiadal si aj krém.', 'Výborný! Bobi ťa celý čas pozoroval bez jediného žmurknutia. Nakoniec si sa rozdelila.'];
export function createQuest({ body, player, city, actors, shops, ride, taxi, guide, bobi, audio, dialog, say }) {
  let q = { ...FRESH }; try { q = { ...FRESH, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
  const Q = { get state() { return q; } }, answers = new WeakMap(); let asked = 0, greeted = q.stage !== 'ask', door = null; // door: the shop she was in a moment ago
  bobi.hat = q.hat; let treats = 0; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch { } };
  const to = stage => { q.stage = stage; save(); }, need = () => (q.map ? 0 : MAP) + (q.balm ? 0 : BALM);
  Q.reset = () => { try { localStorage.removeItem(KEY); } catch { } };
  Q.paid = n => { q.money += n; if (q.stage === 'work' && q.money >= need()) { to('buy'); say(`+ $${n}\nMám dosť na mapu! Kúpim ju v hocijakých potravinách.`, 6); } else save(); };

  // Something to pay for. Short of money after the taxi days she may promise to pay tomorrow. She will not be here tomorrow.
  const buy = (price, take, done) => q.money >= price ? { t: `Beriem. ($${price})`, go: () => { q.money -= price; take(); save(); return done; } } : q.map ? { t: 'Zaplatím vám zajtra. Čestné slovo! (klamať)', go: () => { take(); save(); return { ...done, text: [LIES[lies++ % LIES.length], ...[].concat(done.text)] }; } } : { t: 'Teraz nemám dosť peňazí.', go: () => null }; let lies = 0;
  // Small pleasures once Bobi is back, for the taxi money. No paying tomorrow here; then() makes the next node, meal = first watch her eat it or give it to Bobi (eat.js).
  const extra = (t, price, name, options, then, meal) => ({ t: `${t} ($${price})`, go: () => { if (q.money < price) return { name, text: `Stojí to ${price} dolárov a vy máte ${q.money}. Taxikárom vraj v tomto meste platia celkom slušne.`, options }; q.money -= price; const n = then(); save(); if (!meal) return n; const p = dialog.person; body.consume(meal, () => dialog.open(p, n)); return null; } });
  const snacks = (name, options) => [extra('Sušené rybky pre Bobiho, prosím.', SNACK, name, options, () => ({ name: 'Bobi', text: YUM[treats++ % YUM.length], options }), 'fish'),
    ...(q.hat ? [] : [extra('Ten smiešny klobúčik. Majú ho aj pre mačky?', HATS, name, options, () => { q.hat = bobi.hat = true; options.splice(1, 1); audio.meow(); return { name, text: ['Pre mačky? Je to detský, na narodeniny. Ale pozrite... sadol mu ako uliaty!', '(Bobi sa tvári dôstojne. Nikdy ti to neodpustí. Ale dole si ho nedal.)'], options }; })])];
  const cafe = (name, options) => [extra('Jeden čaj s mliekom, prosím.', TEA, name, options, () => ({ name, text: `(${SIP[treats++ % SIP.length]})`, options }), 'tea'), extra('A kúsok vaječného koláča.', CAKE, name, options, () => ({ name, text: `(${BITE[treats++ % BITE.length]})`, options }), 'tart')];
  const looking = () => ['ask', 'shop', 'office', 'work', 'buy', 'search'].includes(q.stage), bobiHome = () => ['home', 'end'].includes(q.stage);

  // ---------- conversations ----------
  const BYE = { t: 'Dovidenia.', go: () => null }, DUCK = 'Hľadám kačicu, ktorá sa správa ako mačka. Nevideli ste ju?';
  function person(p) { // anybody without a part in the story
    const name = p.role === 'keeper' && shops.room?.type === 'lobby' ? 'Recepcia' : p.role === 'keeper' ? female(p) ? 'Predavačka' : 'Predavač' : p.role === 'porter' ? 'Nosič' : shops.room ? female(p) ? 'Zákazníčka' : 'Zákazník' : female(p) ? 'Okoloidúca' : 'Okoloidúci', hi = HELLO[p.line % HELLO.length], back = () => ({ name, text: 'Ešte niečo?', options });
    const duck = () => {
      if (q.stage === 'ask') { answers.set(p, 1); to('shop'); return { name, text: ['Kačica, ktorá sa správa ako mačka? Netuším.', 'Ale ak v tomto meste niečo hľadáte, kúpte si mapu. Predávajú ju v potravinách. Nejaké sú tu nablízku, len sa pozerajte po okolí. Hľadajte nápis 士多.'], options: [{ t: 'Ďakujem, pozriem sa!', go: () => null }, { t: 'A kde sú tie najbližšie?', go: () => ({ name, text: where('grocery') }) }] }; }
      if (answers.has(p)) return { name, text: 'Ako vravím, o kačici nič neviem.', options }; answers.set(p, 1); if (q.stage === 'search' && ++q.asked >= KNOWS) return tip(name); save(); return { name, text: NO[asked++ % NO.length], options };
    };
    const chat = () => { const l = (p.lines || LINES), [zh, text] = l[p.line++ % l.length]; return { name, zh, text, options }; };
    const options = [...(looking() ? [{ t: DUCK, go: duck }] : []), { t: 'Čo je nové?', go: chat }];
    if (!shops.room) { // directions in words, the way people give them
      if (['shop', 'buy'].includes(q.stage)) options.push({ t: 'Kde sú tu potraviny?', go: () => ({ name, text: where('grocery'), options }) }); if (q.map && !q.balm) options.push({ t: 'Kde je tu lekáreň?', go: () => ({ name, text: where('pharmacy'), options }) });
      if (q.stage === 'duck') options.push({ t: 'Ako sa dostanem na vyhliadku?', go: () => ({ name, text: WAYUP, options }) }); if (q.stage === 'tea') options.push({ t: 'Kde dostanem čaj s mliekom?', go: () => ({ name, text: where('cafe'), options }) }); if (q.stage === 'home') options.push({ t: 'Kde je tu nejaký hotel?', go: () => ({ name, text: where('hotel'), options }) });
      if (q.stage === 'work') options.push({ t: 'Kde nájdem taxík?', go: () => ({ name, text: 'Pred hotelmi vždy nejaký stojí. Alebo dole na pobreží, pri móle.', options }) });
    }
    if (p.role === 'keeper' && shops.room.type === 'pharmacy') options.unshift(balm(name, back)); else if (p.role === 'keeper' && shops.room.type === 'cafe' && q.stage === 'tea') options.unshift(tea(name)); else if (p.role === 'keeper' && shops.room.type === 'cafe' && bobiHome()) options.unshift(...cafe(name, options)); else if (p.role === 'keeper' && shops.room.type === 'lobby' && q.stage === 'home') options.unshift(room(name)); else if (p.role === 'keeper' && !q.map) options.push({ t: 'Predávate mapy mesta?', go: () => ({ name, text: 'Mapy nie. Skúste potraviny, nápis 士多.', options }) });
    options.push(BYE); return bobiHome() && !answers.has(p) ? (answers.set(p, 1), { name, text: HAT[asked++ % HAT.length], options }) : { name, zh: hi[0], text: hi[1], options };
  }
  const WAYUP = 'Buď po schodoch cez trh, sú to stovky schodov. Alebo lanovkou, stanica je na Lantern Street hneď vedľa trhu.';
  const tip = name => { to('duck'); return { name, text: ['Počkajte. Kačica, čo sa správa ako mačka? Ukážte tú mapu!', 'Včera večer som bol hore na vyhliadke nad mestom. Sedela tam kačica, syčala na holuby a potom si umyla labku. Prisahám.', 'Tu, na najvyššom mieste. Zakreslím vám to do mapy.'], options: [{ t: 'To je on! Ďakujem vám!', go: () => null }, { t: 'A ako sa tam dostanem?', go: () => ({ name, text: WAYUP }) }] }; };
  const tea = name => ({ t: 'Jeden čaj s mliekom so sebou, prosím.', go: () => ({ name, zh: '奶茶一杯！', text: `Jeden čaj s mliekom! Bude to ${TEA} dolárov.`, options: [buy(TEA, () => { q.tea = true; q.stage = 'bring'; }, { name, text: 'Nech sa páči. Prelievaný osemkrát, hladký ako hodváb. Nevylejte ho cestou!' }), { t: 'Ešte si to rozmyslím.', go: () => null }] }) });
  const room = name => q.room ? { t: 'Ktorá je moja izba?', go: () => ({ name, text: `Izba ${shops.room.no}. Výťahom hore. A nech tá mačka nepoškriabe záclony.` }) } : { t: 'Chcela by som izbu na jednu noc.', go: () => ({ name, text: `Pre vás a... pre mačku na vašom pleci? ${ROOM} dolárov.`, options: [buy(ROOM, () => { q.room = true; }, { name, text: `Izba ${shops.room.no}, výťahom hore. Dobrú noc vám obom.` }), { t: 'Ešte si to rozmyslím.', go: () => null }] }) };

  function gradsey() { // the duck: she does not understand a word
    const name = 'Gradsey', nothing = text => () => ({ name, text, options }), options = q.stage === 'duck' ? [{ t: 'Bobi? Si to ty?', go: nothing('Kvak! Kvak kvak. Kvaaak! (Nerozumieš mu ani slovo. Ale oči má Bobiho.)') }, { t: 'Poď ku mne, odnesiem ťa domov.', go: nothing('Kvak! (Zasyčal, ustúpil a pozrel sa hore na kopec. Asi chce, aby si išla za ním.)') }, { t: 'Dobre, idem za tebou.', go: () => { to('follow'); bobi.go(); audio.quack(); return null; } }] : [{ t: 'Dobrý káčer.', go: () => ({ name, text: q.stage === 'follow' ? 'Kvak! (Ukazuje krídlom hore po schodoch.)' : 'Kvak. (Sadol si. Počká tu.)' }) }, { t: 'Nehryz, dobre?', go: () => ({ name, text: '... (To ti sľúbiť nemôže.)' }) }];
    audio.quack(); return { name, text: q.stage === 'duck' ? ['Kvak!', 'Kvak kvak, kvak. (Umyl si labku. Potom sa zatváril urazene. Presne ako Bobi.)'] : 'Kvak?', options };
  }
  function monk() {
    const name = 'Mních', bye = [{ t: 'Ďakujem, majster.', go: () => null }];
    if (q.stage === 'monk') { const ask = { t: 'Viete ho premeniť späť?', go: () => ({ name, text: ['Viem. A urobím to rád, lebo vidím, ako veľmi toho kocúra milujete.', 'Je tu však jedna prekážka. Moje čakry sú dnes veľmi, veľmi nízko.', 'Od rána som nemal čaj s mliekom.'], options: [{ t: 'Čaj... s mliekom?', go: () => ({ name, text: ['Starobylý liek. Dostanete ho dole v meste, v každej čajovni. Hľadajte nápis 冰室.', 'Prineste mi jeden. Káčer zatiaľ počká tu so mnou.'], options: [{ t: 'Hneď som späť!', go: () => { to('tea'); return null; } }] }) }] }) };
      return { name, zh: '我等咗你好耐喇。', text: ['Vitajte. Dlho som na vás čakal.', 'Stará veštba hovorí: „Z ďalekého mesta príde žena a povedie ju káčer, ktorý sa správa ako mačka.“'], options: [{ t: 'Vy viete, kto som?', go: () => ({ name, text: ['Viem, že ste kvôli kocúrovi skočili do kotla. To by neurobil hocikto.', 'Taká láska sa vo veštbách vyskytuje raz za tristo rokov.'], options: [ask] }) }, ask] }; }
    if (q.stage === 'tea') return { name, text: 'Cítite to ticho? To sú moje čakry. Čaj s mliekom, prosím. Čajovňa má nápis 冰室.', options: [{ t: 'Už bežím.', go: () => null }] };
    if (q.stage === 'bring') return { name, text: 'Cítim... cejlónsky čaj. A kondenzované mlieko.', options: [{ t: 'Nech sa páči, majster. Čaj s mliekom.', go: () => ({ name, text: ['Áááách. Čakra za čakrou.', 'Ustúpte, prosím. A ty, káčer, neboj sa. Bude to len trochu štekliť.'], options: [{ t: 'Bobi, drž sa!', go: () => { q.tea = false; bobi.magic(() => { to('home'); dialog.open(holy, after()); }); return null; } }] }) }] };
    if (bobiHome()) return after();
    return { name, text: 'Ešte nie je čas. Veštba hovorí aj o káčerovi. Nájdite najprv jeho.', options: bye };
  }
  const after = () => ({ name: 'Mních', text: ['Hľa. Veštba sa naplnila. A vaše plece je odteraz jeho.', 'Teraz choďte do ktoréhokoľvek hotela v meste a dobre sa vyspite.', 'Keď sa zobudíte, budete vo svojom svete. Obaja.'], options: [{ t: 'Ďakujem vám za všetko!', go: () => null }] });
  const balm = (name, back) => q.balm ? { t: 'Ten balzam naozaj funguje?', go: () => ({ name, text: 'Zlatá kačica? Na uhryznutie najlepší. A na zlú náladu tiež.', options: [{ t: 'Uvidíme.', go: back }, BYE] }) } : { t: 'Máte balzam Zlatá kačica?', go: () => ({ name, text: `Máte šťastie, zostal mi posledný. Stojí ${BALM} dolárov.`, options: [buy(BALM, () => { q.balm = true; if (q.stage === 'buy' && q.money < MAP) q.stage = 'work'; }, { name, text: 'Nech sa páči. Natierať dvakrát denne a nedráždiť mačky.' }), { t: 'Ešte si to rozmyslím.', go: () => null }] }) };
  function grocer(p) {
    const name = female(p) ? 'Predavačka v potravinách' : 'Predavač v potravinách', [zh, text] = p.lines[p.line++ % p.lines.length], options = [];
    const why = { name, text: 'Nech sa páči, celé mesto na jednom papieri. A načo vám je mapa, ak sa smiem spýtať?', options: [{ t: 'Hľadám kačicu, ktorá sa správa ako mačka.', go: () => ({ name, text: ['Kačicu. Ako mačka. Aha.', 'Tak choďte von a pýtajte sa ľudí. Teraz, keď máte mapu, vám aspoň majú kde ukázať, kam ísť.'], options: [{ t: 'Ďakujem vám!', go: () => null }] }) }] };
    const job = { name, text: ['Tak si nájdite prácu! Taxislužba práve naberá vodičov.', 'Je dole na pobreží, ale sama by ste tam blúdili do večera. Môj syn Ming vás tam zavedie. Počká na vás vonku pred dverami.'], options: [{ t: 'Taxikárka v Hongkongu. Prečo nie.', go: () => { if (['ask', 'shop'].includes(q.stage)) to('office'); return null; } }] };
    if (bobiHome()) options.push(...snacks(name, options)); if (!q.map) options.push({ t: 'Chcela by som mapu mesta.', go: () => ({ name, text: `Mapa stojí ${MAP} dolárov.`, options: q.money >= MAP ? [{ t: `Beriem ju. ($${MAP})`, go: () => { q.money -= MAP; q.map = true; to('search'); say('Mám mapu!  M: otvoriť', 5); return why; } }, { t: 'Ešte si to rozmyslím.', go: () => null }] : [{ t: q.hired ? 'Ešte nemám dosť peňazí.' : 'Nemám pri sebe žiadne peniaze.', go: () => q.hired ? { name, text: 'Mapa vám neutečie. Ešte pár zákazníkov a je vaša.' } : job }] }) });
    if (!q.balm) options.push({ t: 'Nemáte balzam Zlatá kačica?', go: () => ({ name, text: `To musíte do lekárne, hľadajte nápis 藥. Lacný nie je, pýtajú zaň ${BALM} dolárov.`, options }) });
    if (looking()) options.push({ t: DUCK, go: () => ({ name, text: q.map ? 'Pýtajte sa ľudí vonku. Niekto ju určite videl.' : 'V tomto meste bez mapy nenájdete ani vlastné topánky. Kúpte si ju u mňa.', options }) }); options.push(BYE);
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
  Q.talk = p => dialog.open(p, p.duck ? gradsey() : p.monk ? monk() : p.son && p === guide.boy ? boy() : p.boss ? boss() : p.role === 'keeper' && shops.room?.type === 'grocery' ? grocer(p) : person(p));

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
    if (q.stage === 'search') return { text: 'Pýtaj sa ľudí na kačicu' + (q.balm ? '' : '. V lekárni (藥) kúp balzam') };
    if (q.stage === 'duck') return { text: 'Choď na vyhliadku nad mestom. Máš ju v mape (M)', at: { x: LX, z: (L2 + L3) / 2 } };
    if (q.stage === 'follow') return { text: 'Choď za kačicou hore po schodoch' };
    if (q.stage === 'monk') return { text: 'Porozprávaj sa s mníchom' };
    if (q.stage === 'tea') return { text: 'Kúp mníchovi čaj s mliekom v čajovni (冰室)', at: { x: LX, z: (L2 + L3) / 2 } };
    if (q.stage === 'bring') return { text: 'Odnes čaj mníchovi do chrámu nad vyhliadkou', at: { x: LX, z: (L2 + L3) / 2 } };
    if (q.stage === 'home') return { text: (q.balm ? '' : 'Kúp balzam pre vedca v lekárni (藥). ') + (q.room ? 'Choď výťahom do izby a vyspi sa' : 'Nájdi hocijaký hotel (酒店) a vypýtaj si izbu') };
    return { text: taxi.inTaxi() ? 'Jazdi pomaly pri ľuďoch, zákazník dobehne sám' : 'Bobi je doma. Túlaj sa po meste, alebo si zarob taxíkom na dobroty z potravín (士多) a čajovne (冰室)' };
  };
  const holy = actors.spawn({ k: 0, v: 0, x: MONK.x, z: MONK.z, x0: MONK.x, z0: MONK.z, a: 0, a0: 0, idle: true, mesh: 'monk', monk: true, size: 1, t1: [.93, .55, .14], t2: [.8, .4, .1] });
  Q.arrived = () => { to('monk'); say('Kvak!\n(Tak sem ťa viedol. Mních sa na teba usmieva.)', 5); };
  // the bed: only the night after the temple is special
  shops.maySleep = () => { if (q.stage !== 'home') return true; if (!q.balm) { say('Ešte nie. Sľúbila som vedcovi balzam Zlatá kačica.\nMajú ho v lekárni, nápis 藥.', 5); return false; } if (!q.room) { say('Izbu ešte nemám dohodnutú.\nOpýtam sa dole na recepcii.', 4); return false; } return true; };
  Q.slept = () => { if (q.stage !== 'home') return false; to('end'); setTimeout(() => { location.href = 'index.html#koniec'; }, 250); return true; };
  Q.update = (dt, ready) => { if (!ready) return; if (q.stage === 'office' && !shops.room && !shops.busy && !guide.boy) guide.start(door); else if (q.stage !== 'office' && guide.boy) guide.stop(); door = shops.door ? { x: shops.door.sx, z: shops.door.sz, nx: shops.door.nx, nz: shops.door.nz } : null; if (!greeted) { greeted = true; say('Bobi je niekde v tomto meste. V kačacom tele.\nNiekto ho predsa musel vidieť. Spýtam sa ľudí.', 8); } };
  return Q;
}
