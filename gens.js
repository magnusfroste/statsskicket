'use strict';
// Statsskicket – the task generators. Each returns a task for the round engine in app.js:
// { kind: 'choice' | 'sort' | 'order' | 'num' | 'chips', prompt, …, hints: [three steps], why, solution }.
// In a 'choice' the first option is the right one; a wrong option may carry `miss`, the explanation of
// just that mistake. Every number shown is computed here, so the answer and the explanation agree.
// No DOM in this file: the tests run it in Node.

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sample = (a, n) => shuffle(a).slice(0, n);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const lc1 = (s) => (/^[A-ZÅÄÖ]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));   // keeps EU, USA, KU
const pct = (x) => fmt(x, 1);
const MAJ = 175;   // more than half of the Riksdag's 349 members
const mc = (item) => ({ kind: 'choice', prompt: item.q, options: item.o, hints: item.h, why: item.why, solution: '' });
const fromBank = (bank, lv) => { const at = bank.filter((x) => x.lv === lv); return mc(pick(at.length ? at : bank.filter((x) => x.lv <= lv))); };

// ---------- seats: the adjusted odd-number method (first divisor 1.2) over the whole country ----------
// A simplification of the real system (310 seats in constituencies + 39 adjustment seats): the result is
// close to proportional over the whole country, which is what the real adjustment seats aim for.
function seatsFor(votes, total = 349) {
  const s = votes.map(() => 0);
  for (let i = 0; i < total; i++) {
    let best = -1, bq = -1;
    votes.forEach((v, j) => { if (v <= 0) return; const q = v / (s[j] === 0 ? 1.2 : 2 * s[j] + 1); if (q > bq) { bq = q; best = j; } });
    if (best < 0) break; s[best]++;
  }
  return s;
}
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
// seven parties' results in % (one decimal) summing to 100,0, with some small ones near the 4 % threshold
function partyResults() {
  const small = sample([2.6, 3.1, 3.4, 3.7, 3.8, 3.9, 4.0, 4.1, 4.3, 4.6, 5.2, 5.8, 6.4], 4);
  const rest = 1000 - small.reduce((a, b) => a + Math.round(b * 10), 0);
  const w = [ri(28, 36), ri(18, 26), ri(12, 18)]; const ws = w.reduce((a, b) => a + b, 0);
  const big = w.map((x) => Math.round((rest * x) / ws)); big[0] += rest - big.reduce((a, b) => a + b, 0);
  return LETTERS.map((L, i) => ({ L, p: (i < 3 ? big[i] : Math.round(small[i - 3] * 10)) / 10 }));
}

// =========================================================================================
// Station 1: Demokrati eller diktatur
// =========================================================================================
const SCEN_HINT = { val: 'hur rösterna räknas och om valet är på riktigt', partier: 'vilka som får ställa upp i valet', rostratt: 'vilka som får rösta och hur mycket rösterna väger',
  press: 'tidningar, radio och tv', yttrande: 'vad en enskild person får säga', mote: 'att samlas och demonstrera', domstol: 'domarna' };
function gFeatSort(lv) {
  let items;
  if (lv <= 1) items = [...sample(SORT_DEM.filter((x) => x.s === 'd'), 2), ...sample(SORT_DEM.filter((x) => x.s === 'k'), 2)];
  else if (lv === 2) items = sample(SORT_DEM, 5);
  else items = [...sample(SORT_DEM_HARD, lv >= 4 ? 5 : 3), ...sample(SORT_DEM, lv >= 4 ? 0 : 2)];
  if (items.every((x) => x.s === items[0].s)) items[0] = pick(SORT_DEM.filter((x) => x.s !== items[0].s));
  const ex = pick(items);
  return { kind: 'sort', prompt: 'Sortera: hör det här till en <b>demokrati</b> eller en <b>diktatur</b>?',
    bins: [{ k: 'd', label: '🗳️ Demokrati' }, { k: 'k', label: '🔒 Diktatur' }], items: items.map((x) => ({ t: x.t, k: x.s, why: x.why })),
    hints: ['Fråga dig: kan folket välja bort dem som styr – och får man säga emot?', 'Det som skyddar dig mot makthavarna hör till demokratin. Det som skyddar makthavarna mot dig hör till diktaturen.', `Ett kort löst: ”${ex.t}” hör till ${ex.s === 'd' ? 'demokratin' : 'diktaturen'}.`],
    why: 'I en demokrati kan folket välja bort dem som styr, och friheter och domstolar skyddar den som säger emot.', solution: 'Korten står nu på rätt plats.' };
}
function gScenario(lv) {
  const s = pick(SCEN), f = featBy(s.k);
  const near = { press: 'yttrande', yttrande: 'press', val: 'partier', partier: 'val', rostratt: 'val', mote: 'yttrande', domstol: 'yttrande' }[s.k];
  const others = shuffle(FEAT.filter((x) => x.k !== s.k && x.k !== near));
  const wrong = (lv >= 2 ? [featBy(near), ...others.slice(0, 2)] : others.slice(0, 3));
  return { kind: 'choice', prompt: `<span class="scene">${s.t}</span><br>Vilken frihet saknas här?`,
    options: [`${f.icon} ${f.name}`, ...wrong.map((o) => ({ t: `${o.icon} ${o.name}`, miss: `${o.name} betyder: ${lc1(o.on)} Läs igen – vad är det som stoppas i exemplet?` }))],
    hints: ['Vem drabbas i exemplet – väljare, partier, journalister, domare eller de som demonstrerar?', 'Vad får man inte längre göra?', `Det handlar om ${SCEN_HINT[s.k]}.`],
    why: `${f.name} saknas. I en demokrati: ${lc1(f.on)}`, solution: '' };
}
function gBoth() {
  const b = pick(BOTH), d = sample(DEM_ONLY, 3);
  return { kind: 'choice', prompt: 'Vilket av det här kan finnas både i en <b>demokrati</b> och i en <b>diktatur</b>?',
    options: [b, ...d.map((x) => ({ t: x, miss: `${x} finns inte i en diktatur – där stoppar makthavarna sådant. Leta efter något som även en diktator kan ha kvar.` }))],
    hints: ['Tre av svaren skyddar folket mot makthavarna. Ett gör det inte.', 'Även diktaturer vill gärna se demokratiska ut.', 'Många diktaturer håller val och har en grundlag och ett parlament.'],
    why: `${b} kan finnas i båda. Även diktaturer har ofta val, grundlagar och parlament – men där är valen inte fria och parlamentet bestämmer inget på riktigt.`, solution: '' };
}
const DEM_MC = [
  { lv: 2, q: 'I Sverige väljer vi politiker som fattar besluten åt oss. Vad kallas det?', o: ['Representativ demokrati', { t: 'Direkt demokrati', miss: 'Direkt demokrati är när folket själv röstar om besluten, t.ex. i en folkomröstning.' }, { t: 'Diktatur', miss: 'I en diktatur kan folket inte välja vem som styr.' }, { t: 'Monarki', miss: 'Monarki säger bara att statschefen är en kung eller drottning – inte hur besluten fattas.' }],
    h: ['Vi väljer någon som ”representerar” oss.', 'Motsatsen är att folket röstar om varje fråga själv.', 'Representera = företräda.'], why: 'Representativ demokrati: vi väljer politiker som företräder oss. Ibland hålls folkomröstningar – det är inslag av direkt demokrati.' },
  { lv: 2, q: 'År 2003 röstade svenska folket om Sverige skulle byta till euron. Vad kallas en sådan omröstning?', o: ['Folkomröstning', { t: 'Riksdagsval', miss: 'I riksdagsvalet väljer man partier, inte en enskild fråga.' }, { t: 'Misstroendeomröstning', miss: 'En misstroendeomröstning hålls i riksdagen, om en minister.' }, { t: 'Primärval', miss: 'Primärval finns t.ex. i USA, där partierna väljer kandidater.' }],
    h: ['Hela folket röstade om en enda fråga.', 'Det är ett inslag av direkt demokrati.', 'Folk + omröstning.'], why: 'Det var en folkomröstning, och en majoritet röstade nej. I Sverige är folkomröstningar oftast rådgivande: riksdagen fattar det slutliga beslutet.' },
  { lv: 3, q: 'Varför räcker det inte med val för att ett land ska vara en demokrati?', o: ['Väljarna måste också fritt kunna få veta, säga och välja – annars är valet inte på riktigt', { t: 'Det räcker – val är det enda som behövs', miss: 'Många diktaturer håller val. Utan fri press, yttrandefrihet och flera partier är valen inte fria.' }, { t: 'För att val bara hålls vart fjärde år', miss: 'Hur ofta valen hålls är inte det viktiga – utan om de är fria.' }, { t: 'För att kungen också måste godkänna resultatet', miss: 'I Sverige har kungen ingen roll i valet.' }],
    h: ['Tänk på modellen: vad hände med valen när pressen stängdes av?', 'Hur ska väljarna veta vad makthavarna gör?', 'Fria val behöver fri press och yttrandefrihet.'], why: 'Val är bara fria om väljarna kan få information, säga vad de tycker och välja mellan riktiga alternativ.' },
  { lv: 3, q: 'Vad betyder maktdelning?', o: ['Att makten delas mellan flera, så att ingen ensam bestämmer allt', { t: 'Att alla partier får lika många platser', miss: 'Platserna fördelas efter hur många röster partierna får.' }, { t: 'Att landet delas i kommuner', miss: 'Kommuner finns, men maktdelning handlar om att ingen ensam ska ha all makt.' }, { t: 'Att kungen och statsministern turas om att styra', miss: 'Kungen styr inte alls i Sverige.' }],
    h: ['Vem stiftar lagarna, vem styr och vem dömer?', 'Tänk på oberoende domstolar.', 'Ingen ska ha all makt.'], why: 'Maktdelning: den som stiftar lagar, den som styr och den som dömer ska inte vara samma. Då kan de granska och begränsa varandra.' },
  { lv: 4, q: 'En majoritet i ett land vill förbjuda ett parti som kritiserar regeringen. Varför strider det mot demokratins idé?', o: ['Demokrati är mer än majoritetens vilja: oppositionen måste få finnas och kunna vinna nästa val', { t: 'Det strider inte – majoriteten bestämmer alltid', miss: 'Om majoriteten kan förbjuda oppositionen kan den aldrig väljas bort. Då är det slut på demokratin.' }, { t: 'För att alla partier måste få lika många röster', miss: 'Partierna får olika många röster – men alla måste få ställa upp.' }, { t: 'För att det bara får finnas två partier', miss: 'Det finns ingen sådan regel.' }],
    h: ['Vad händer i nästa val om partiet är förbjudet?', 'Kan de som styr då väljas bort?', 'Demokrati skyddar också minoritetens rätt att säga emot.'], why: 'I en demokrati bestämmer majoriteten, men den får inte ta bort minoritetens rätt att kritisera och att försöka vinna nästa val.' },
  { lv: 4, q: 'Ett land har val, men domarna lyder regeringen. Vad är den största risken?', o: ['Regeringen kan bryta mot lagen och straffa kritiker utan att någon kan stoppa den', { t: 'Att det blir för många rättegångar', miss: 'Problemet är inte antalet rättegångar, utan att ingen kan döma makthavarna.' }, { t: 'Att valen blir dyrare', miss: 'Kostnaden är inte problemet.' }, { t: 'Ingen risk, så länge det är val', miss: 'Utan oberoende domstolar kan regeringen fängsla kandidater och journalister – då är valen inte fria.' }],
    h: ['Vem kan döma en minister som bryter mot lagen?', 'Vad händer med en journalist som kritiserar regeringen?', 'Oberoende domstolar skyddar mot makthavarna.'], why: 'Oberoende domstolar gör att lagen gäller alla, även de som styr. Utan dem kan makten använda domstolarna mot sina kritiker.' },
];

// =========================================================================================
// Station 2: Monarki eller republik – parlamentarism eller presidentstyre
// =========================================================================================
const GOV_OPT = { parl: 'Parlamentarism: regeringen behöver parlamentets stöd', pres: 'Presidentstyre: presidenten leder regeringen och kan inte avsättas med misstroende',
  semi: 'Blandform: en folkvald president utser premiärministern, men parlamentet kan avsätta regeringen', abs: 'Statschefen styr själv, utan ett folkvalt parlament' };
const govName = (g) => ({ parl: 'parlamentarism', pres: 'presidentstyre', semi: 'en blandform av parlamentarism och presidentstyre' }[g]);
const describeC = (c) => `${c.head === 'm' ? 'monarki' : 'republik'} med ${govName(c.gov)}`;
function gHead(lv) {
  const c = pick(lv <= 1 ? COUNTRIES.filter((x) => x.n !== 'Japan') : COUNTRIES);
  const talman = { t: 'Parlamentets talman', miss: 'Talmannen leder parlamentets arbete – statschef är någon annan.' };
  let options;
  if (c.head === 'm') options = [`${cap(c.monarch)} som ärver ämbetet`, { t: 'En president som väljs', miss: `${c.n} är en monarki – statschefen ärver ämbetet.` }, { t: cap(c.pm), miss: `${cap(c.pm)} leder regeringen, men statschef är ${c.monarch}.` }, talman];
  else if (c.gov === 'pres') options = ['Presidenten, som också leder regeringen', { t: 'En kung eller drottning', miss: 'USA är en republik – där finns ingen kung.' }, { t: 'En premiärminister', miss: 'USA har ingen premiärminister – presidenten leder regeringen.' }, talman];
  else options = ['En president', { t: 'En kung eller drottning', miss: `${c.n} är en republik – där finns ingen kung.` }, { t: cap(c.pm), miss: `${cap(c.pm)} leder regeringen, men statschef är presidenten.` }, talman];
  return { kind: 'choice', prompt: `Vem är <b>statschef</b> i ${c.n}?`, options,
    hints: ['Monarki eller republik?', `Ärver statschefen ämbetet i ${c.n}, eller väljs hen?`, c.head === 'm' ? `${c.n} är en monarki.` : `${c.n} är en republik.`],
    why: `${c.n} är en ${describeC(c)}. ${c.note}`, solution: '' };
}
function gMonRep() {
  const c = pick(COUNTRIES);
  const m = 'Monarki – statschefen ärver ämbetet', r = 'Republik – statschefen är en president';
  const options = c.head === 'm' ? [m, { t: r, miss: `${c.n} har ${c.monarch} som statschef. Det är en monarki, även om statschefen inte styr landet.` }]
    : [r, { t: m, miss: `${c.n} har ingen kung – statschefen är en president. Det är en republik.` }];
  return { kind: 'choice', prompt: `Är ${c.n} en <b>monarki</b> eller en <b>republik</b>?`, options,
    hints: ['Det handlar bara om statschefen – inte om vem som styr.', 'Har landet en kung, drottning eller kejsare?', c.head === 'm' ? `${c.n} har ${c.monarch}.` : `${c.n} har en president.`],
    why: `${c.n} är en ${c.head === 'm' ? 'monarki' : 'republik'}. ${c.note}`, solution: '' };
}
function gGov() {
  const c = pick(COUNTRIES);
  const ks = ['parl', 'pres', 'semi', 'abs'].filter((k) => k !== c.gov);
  return { kind: 'choice', prompt: `Hur bildas och avsätts regeringen i <b>${c.n}</b>?`,
    options: [GOV_OPT[c.gov], ...ks.map((k) => ({ t: GOV_OPT[k], miss: `Inte i ${c.n}. ${c.note}` }))],
    hints: ['Vem leder regeringen – en statsminister/premiärminister eller presidenten?', 'Kan parlamentet avsätta regeringen?', `I ${c.n} leds regeringen av ${c.pm}.`],
    why: `${c.n}: ${GOVTXT[c.gov]} ${c.note}`, solution: '' };
}
function gRemove() {
  const c = pick(COUNTRIES);
  const can = c.gov !== 'pres';
  const yes = 'Ja', no = 'Nej';
  const options = can ? [yes, { t: no, miss: `Jo. ${c.note}` }] : [no, { t: yes, miss: `Nej. ${c.note}` }];
  return { kind: 'choice', prompt: `Kan ${c.parl} i ${c.n} avsätta ${c.pm} genom en <b>misstroendeomröstning</b>?`, options,
    hints: ['Parlamentarism eller presidentstyre?', 'Under parlamentarism behöver regeringen parlamentets stöd.', `${c.n} har ${govName(c.gov)}.`],
    why: c.note, solution: '' };
}
const COMBOS = [
  { k: 'mparl', t: 'en monarki med parlamentarism', f: (c) => c.head === 'm' && c.gov === 'parl' },
  { k: 'pparl', t: 'en republik med parlamentarism', f: (c) => c.head === 'p' && c.gov === 'parl' },
  { k: 'ppres', t: 'en republik med presidentstyre', f: (c) => c.gov === 'pres' },
  { k: 'psemi', t: 'en republik med en blandform (folkvald president och premiärminister)', f: (c) => c.gov === 'semi' },
];
function gWhich() {
  const co = pick(COMBOS); const right = pick(COUNTRIES.filter(co.f)); const wrong = sample(COUNTRIES.filter((c) => !co.f(c)), 3);
  return { kind: 'choice', prompt: `Vilket av länderna är <b>${co.t}</b>?`,
    options: [right.n, ...wrong.map((d) => ({ t: d.n, miss: `${d.n} är en ${describeC(d)}.` }))],
    hints: ['Ta det i två steg: först statschefen, sedan regeringen.', 'Monarkier här: Sverige, Norge, Danmark, Storbritannien, Spanien och Japan.', `${right.n} har ${right.head === 'm' ? right.monarch : 'en president'} som statschef.`],
    why: `${right.n} är ${co.t}. ${right.note}`, solution: '' };
}
const SYS = [
  { k: 'mp', n: 'Parlamentarisk monarki', d: 'Statschefen ärver ämbetet men har ingen politisk makt. Regeringen behöver parlamentets stöd och kan avsättas av det.', miss: 'I en parlamentarisk monarki ärver statschefen ämbetet, och parlamentet kan avsätta regeringen.' },
  { k: 'rp', n: 'Parlamentarisk republik', d: 'Statschefen är en president med små politiska uppgifter. Regeringschefen behöver parlamentets stöd och kan avsättas av det.', miss: 'I en parlamentarisk republik är presidenten statschef, men regeringschefen behöver parlamentets stöd.' },
  { k: 'pr', n: 'Republik med presidentstyre', d: 'Presidenten väljs i ett eget val och är både statschef och regeringschef. Parlamentet kan inte avsätta presidenten med en misstroendeomröstning.', miss: 'Under presidentstyre leder presidenten själv regeringen och kan inte avsättas med misstroende.' },
  { k: 'sp', n: 'Republik med blandform', d: 'Folket väljer en president, som utser premiärministern. Parlamentet kan avsätta regeringen men inte presidenten.', miss: 'I en blandform finns både en folkvald president och en premiärminister som parlamentet kan avsätta.' },
];
function gDescribe() {
  const s = pick(SYS);
  return { kind: 'choice', prompt: `<span class="scene">${s.d}</span><br>Vilket statsskick beskrivs?`,
    options: [s.n, ...SYS.filter((x) => x !== s).map((x) => ({ t: x.n, miss: `Nej: ${x.miss}` }))],
    hints: ['Läs första meningen: ärver statschefen ämbetet, eller väljs hen?', 'Läs sedan: kan parlamentet avsätta regeringen?', s.k === 'mp' ? 'Statschefen ärver – alltså en monarki.' : s.k === 'pr' ? 'Presidenten leder själv regeringen.' : s.k === 'sp' ? 'Det finns både en president och en premiärminister.' : 'En president som statschef, och parlamentarism.'],
    why: `${s.n}. ${s.d}`, solution: '' };
}
const STYRE_MC = [
  { lv: 1, q: 'Sverige är en monarki. Betyder det att kungen styr landet?', o: ['Nej – kungen är statschef men har bara ceremoniella uppgifter', { t: 'Ja – kungen bestämmer över regeringen', miss: 'Sedan regeringsformen från 1974 har kungen inga politiska uppgifter.' }, { t: 'Ja – kungen leder riksdagen', miss: 'Riksdagen leds av talmannen.' }, { t: 'Nej – Sverige har ingen kung', miss: 'Sverige har en kung, men han styr inte.' }],
    h: ['Vem leder regeringen i Sverige?', 'Statschef och regeringschef är olika saker.', 'Kungen representerar Sverige, t.ex. vid statsbesök.'], why: 'Sverige är en parlamentarisk monarki: kungen är statschef och representerar landet, men regeringen och riksdagen styr.' },
  { lv: 2, q: 'Vad är skillnaden mellan statschef och regeringschef?', o: ['Statschefen representerar landet – regeringschefen leder regeringen och politiken', { t: 'Det är samma sak', miss: 'I USA är det samma person, men i Sverige är det kungen och statsministern.' }, { t: 'Statschefen leder alltid regeringen', miss: 'I Sverige är kungen statschef men leder inte regeringen.' }, { t: 'Regeringschefen ärver alltid ämbetet', miss: 'Regeringschefen ärver aldrig ämbetet i en demokrati – hen väljs eller godkänns.' }],
    h: ['Vem är statschef i Sverige?', 'Vem leder regeringen i Sverige?', 'Kungen och statsministern.'], why: 'Statschefen är landets främsta företrädare. Regeringschefen leder regeringen. I USA är presidenten båda.' },
  { lv: 3, q: 'Är en republik alltid en demokrati?', o: ['Nej – en republik har ingen kung, men kan ändå vara en diktatur', { t: 'Ja – republik betyder demokrati', miss: 'Republik säger bara att statschefen inte är en monark. Flera diktaturer kallar sig republiker.' }, { t: 'Ja, om presidenten är ung', miss: 'Det har inget med presidentens ålder att göra.' }, { t: 'Nej – republiker är alltid diktaturer', miss: 'Tyskland, Finland och Frankrike är republiker och demokratier.' }],
    h: ['Republik handlar om statschefen.', 'Demokrati handlar om vem som har makten.', 'Det är två olika frågor.'], why: 'Monarki/republik handlar om statschefen. Demokrati/diktatur handlar om vem som har makten. En monarki kan vara demokratisk (Sverige) och en republik en diktatur.' },
  { lv: 4, q: 'I Tyskland kan förbundsdagen bara avsätta förbundskanslern genom att samtidigt välja en ny. Vad är poängen?', o: ['Landet blir aldrig utan regering', { t: 'Kanslern kan aldrig avsättas', miss: 'Det kan hen – men bara om det finns en majoritet för en ny kansler.' }, { t: 'Presidenten får mer makt', miss: 'Regeln handlar om förbundsdagen och kanslern, inte presidenten.' }, { t: 'Det blir fler val', miss: 'Tvärtom kan regeln göra att det behövs färre extra val.' }],
    h: ['Vad händer i Sverige om regeringen får misstroende men ingen ny är klar?', 'Det kallas konstruktivt misstroende.', 'En majoritet måste vara överens om något nytt, inte bara om att den gamla ska bort.'], why: 'Konstruktivt misstroende: den som vill avsätta kanslern måste ha en majoritet för en ny. Då står landet aldrig utan regeringschef.' },
  { lv: 4, q: 'I USA vill kongressen stoppa presidentens politik. Vad kan kongressen göra?', o: ['Rösta nej till lagar och budget som presidenten vill ha', { t: 'Avsätta presidenten genom en misstroendeomröstning', miss: 'Det finns inte under presidentstyre. Riksrätt är bara för allvarliga brott.' }, { t: 'Utlysa ett extra presidentval', miss: 'I USA är valdagarna fasta.' }, { t: 'Ingenting alls', miss: 'Kongressen stiftar lagarna och beslutar om budgeten – det är en stor makt.' }],
    h: ['Vem stiftar lagarna i USA?', 'Presidenten behöver pengar för sin politik.', 'Makten är delad: kongressen har lagar och budget.'], why: 'Under presidentstyre delas makten: presidenten leder regeringen, men kongressen stiftar lagar och beslutar om budgeten.' },
];

// =========================================================================================
// Station 3: Vem bestämmer vad?
// =========================================================================================
const LV4 = ['kommun', 'region', 'stat', 'eu'];
function levelOptions(item, right) {
  const keys = item.k === 'same' ? ['same', ...sample(LV4, 3)] : [item.k, ...LV4.filter((k) => k !== item.k)];
  return keys.map((k, i) => { const L = levelBy(k); return i === 0 ? `${L.icon} ${L.name}`.trim() : { t: `${L.icon} ${L.name}`.trim(), miss: `Inte här: ${L.short}.${right ? ' ' + right : ''}` }; });
}
function gLevel(lv) {
  const pool = lv <= 1 ? DECISIONS.filter((d) => d.k !== 'same') : DECISIONS;
  const d = pick(pool), L = levelBy(d.k);
  const prompt = lv >= 2 && Math.random() < 0.5 ? `Du vill påverka: <b>${lc1(d.t)}</b>. Vilka politiker ska du vända dig till?` : `Vem bestämmer: <b>${lc1(d.t)}</b>?`;
  return { kind: 'choice', prompt, options: levelOptions(d),
    hints: ['Är det något nära dig i vardagen, något för hela Sverige eller något för hela EU?', 'Kommunen: skola, äldreomsorg, sopor. Regionen: vård och bussar. Staten: lagar, polis, försvar. EU: tullar och gemensamma regler.', `${cap(L.short)}.`],
    why: d.why, solution: '' };
}
function gLevelSort(lv) {
  const keys = lv >= 3 ? LV4 : sample(LV4, 3);
  const items = keys.map((k) => pick(DECISIONS.filter((d) => d.k === k)));
  if (lv >= 4) items.push(pick(LAW_VS_RUN));
  return { kind: 'sort', prompt: 'Vem bestämmer? Lägg varje beslut hos rätt nivå.',
    bins: LV4.map((k) => ({ k, label: `${levelBy(k).icon} ${levelBy(k).name}` })), items: items.map((d) => ({ t: d.t, k: d.k, why: d.why })),
    hints: ['Börja med det du är säkrast på.', 'Kommunen: skola, äldreomsorg, sopor. Regionen: vård och bussar. Staten: lagar, polis. EU: tullar och gemensamma regler.', `Ett kort löst: ”${items[0].t}” hör till: ${levelBy(items[0].k).name}.`],
    why: 'Varje nivå har sina uppgifter: kommunen det som finns nära dig, regionen vården och kollektivtrafiken, staten lagarna och EU de gemensamma reglerna.', solution: 'Korten står nu på rätt plats.' };
}
const COUNTS = [
  { q: 'Hur många <b>kommuner</b> finns det i Sverige?', a: 290, near: { 21: 'Det är antalet regioner. Kommunerna är många fler.', 27: 'Det är antalet länder i EU.' } },
  { q: 'Hur många <b>regioner</b> finns det i Sverige?', a: 21, near: { 290: 'Det är antalet kommuner. Regionerna är färre och större.', 27: 'Det är antalet länder i EU.' } },
  { q: 'Hur många <b>länder</b> är med i EU?', a: 27, near: { 28: 'Så många var de innan Storbritannien lämnade EU 2020.', 21: 'Det är antalet regioner i Sverige.' } },
];
function gCountLv() {
  const c = pick(COUNTS);
  return { kind: 'num', min: 1, maxLen: 3, answer: c.a, prompt: c.q,
    check: (v) => v === c.a || c.near[v] || (Math.abs(v - c.a) <= Math.max(2, c.a * 0.1) ? 'Nära! Men inte exakt.' : v > c.a ? 'För många.' : 'För få.'),
    hints: ['Kommunerna är flest, regionerna färre.', 'Regionerna motsvarar ungefär de gamla landstingen/länen.', c.a === 290 ? 'Knappt 300.' : c.a === 21 ? 'Drygt 20.' : 'Strax under 30.'],
    solution: `${c.a}.`, why: 'Sverige har 290 kommuner och 21 regioner, och EU har 27 medlemsländer (sedan Storbritannien lämnade 2020).' };
}
const YOUNG_GOALS = ['busslinjen till skolan ska gå oftare', 'det ska byggas en skatepark', 'skolan ska servera mer vegetarisk mat', 'fritidsgården ska ha öppet på helgerna'];
const INFLUENCE_NO2 = [...INFLUENCE_NO, { t: 'Rösta i riksdagsvalet', miss: 'Rösträtt i riksdagsvalet får man när man fyllt 18 år.' }, { t: 'Rösta i valet till Europaparlamentet', miss: 'Även i EU-valet är rösträttsåldern 18 år i Sverige.' }];
function gInfluence() {
  const g = pick(YOUNG_GOALS), r = pick(INFLUENCE_OK);
  return { kind: 'choice', prompt: `Du är 14 år och vill att ${g}. Vad av det här kan du göra <b>redan nu</b>?`,
    options: [r, ...sample(INFLUENCE_NO2, 3)],
    hints: ['Vad får man göra först när man har fyllt 18?', 'Rösta och bli vald kräver rösträtt.', 'Man kan påverka utan att rösta – t.ex. genom att höras.'],
    why: `${r} – det kan alla göra, oavsett ålder. Att höras, skriva och gå samman med andra är sätt att påverka mellan valen.`, solution: '' };
}
function gLawVsRun() {
  const d = pick(LAW_VS_RUN);
  return { kind: 'choice', prompt: `Vem har bestämt: <b>${lc1(d.t)}</b>?`,
    options: [`${levelBy('stat').icon} ${levelBy('stat').name}`, ...['kommun', 'region', 'eu'].map((k) => ({ t: `${levelBy(k).icon} ${levelBy(k).name}`,
      miss: k === 'eu' ? 'Det här är en svensk regel, inte en EU-regel.' : `${cap(levelBy(k).long)} ordnar det i praktiken – men regeln om att det ska vara så står i en lag som riksdagen har beslutat.` }))],
    hints: ['Läs noga: frågan gäller regeln – inte vem som ordnar det i vardagen.', 'Regler som gäller i hela landet står i lagar.', 'Vem stiftar lagarna?'],
    why: d.why, solution: '' };
}
const EU_MC = [
  { lv: 3, q: 'Vem lägger fram förslag till nya EU-lagar?', o: ['Europeiska kommissionen', { t: 'Europaparlamentet', miss: 'Parlamentet beslutar om lagarna tillsammans med ministerrådet, men förslagen kommer från kommissionen.' }, { t: 'Sveriges riksdag', miss: 'Riksdagen stiftar svenska lagar, men lägger inte fram EU-förslag.' }, { t: 'Europarådet', miss: 'Europarådet är en annan organisation, utanför EU, som arbetar med mänskliga rättigheter.' }],
    h: ['Det är EU:s ”regering”, med en ledamot från varje land.', 'Den sitter i Bryssel.', 'Kommissionen …'], why: 'Kommissionen lägger fram förslagen. Europaparlamentet och ministerrådet beslutar tillsammans.' },
  { lv: 3, q: 'Vilka val hålls samma dag i september vart fjärde år?', o: ['Valen till riksdag, region och kommun', { t: 'Riksdagsvalet och valet till Europaparlamentet', miss: 'Europaparlamentet väljs vart femte år, vid en annan tidpunkt.' }, { t: 'Bara riksdagsvalet', miss: 'Samma dag väljs också regionfullmäktige och kommunfullmäktige.' }, { t: 'Riksdagsvalet och valet till Sametinget', miss: 'Sametinget väljs vid en annan tidpunkt.' }],
    h: ['Man får tre valsedlar i olika färger.', 'Det är tre nivåer i Sverige.', 'Riksdag, region och …'], why: 'Andra söndagen i september vart fjärde år väljs riksdagen, regionfullmäktige och kommunfullmäktige.' },
  { lv: 4, q: 'Vad är skillnaden mellan en EU-förordning och ett EU-direktiv?', o: ['En förordning gäller direkt i alla länder – ett direktiv ska göras om till nationell lag', { t: 'En förordning är bara ett råd', miss: 'En förordning är tvingande och gäller direkt i alla medlemsländer.' }, { t: 'Ett direktiv gäller bara Sverige', miss: 'Ett direktiv gäller alla länder, men varje land skriver själv in det i sina lagar.' }, { t: 'Det är samma sak', miss: 'Förordningar gäller direkt, direktiv måste genomföras i varje land.' }],
    h: ['Båda är EU-lagar.', 'Den ena behöver riksdagen göra om till svensk lag.', 'Direktivet ”riktar” sig till länderna.'], why: 'En förordning gäller direkt som lag i alla EU-länder. Ett direktiv anger ett mål, och varje land – i Sverige riksdagen – skriver in det i sina egna lagar.' },
  { lv: 4, q: 'Sedan vilket år är Sverige med i EU?', o: ['1995', { t: '1973', miss: 'Då gick Danmark med. Sverige gick med 1995.' }, { t: '2003', miss: '2003 var folkomröstningen om euron.' }, { t: '1957', miss: '1957 grundades det som blev EU, av sex länder – Sverige var inte med.' }],
    h: ['Det föregicks av en folkomröstning 1994.', 'Samma år gick Finland och Österrike med.', 'Mitten av 1990-talet.'], why: 'Sverige gick med i EU 1995, efter en folkomröstning 1994 – samtidigt som Finland och Österrike.' },
];

// =========================================================================================
// Station 4: Riksdag och regering
// =========================================================================================
function gMajority() {
  const v = pick(['maj', 'size', 'spärr']);
  if (v === 'maj') return { kind: 'num', min: 1, maxLen: 3, answer: MAJ, prompt: 'Riksdagen har 349 ledamöter. Hur många behövs för <b>egen majoritet</b> – mer än hälften?',
    check: (x) => x === MAJ || (x === 174 ? '174 är mindre än hälften av 349 (174,5).' : x === 350 || x === 349 ? 'Det är hela riksdagen. Mer än hälften räcker.' : x > MAJ ? 'Det är mer än som behövs – vilket är det minsta antalet?' : 'Det är inte mer än hälften av 349.'),
    hints: ['Hälften av 349 är 174,5.', 'Mer än hälften – och det måste vara ett helt antal ledamöter.', 'Det första heltalet över 174,5.'], solution: '175.', why: '349 / 2 = 174,5. Mer än hälften är 175 – det är egen majoritet.' };
  if (v === 'size') return { kind: 'num', min: 1, maxLen: 3, answer: 349, prompt: 'Hur många <b>ledamöter</b> har riksdagen?',
    check: (x) => x === 349 || (x === 350 ? 'Nästan – ett udda antal gör att det inte kan bli lika.' : x === 175 ? '175 är det som behövs för egen majoritet.' : 'Inte riktigt.'),
    hints: ['Det är ett udda tal, så det kan inte bli lika vid en omröstning med alla.', 'Mellan 300 och 400.', 'Ett mindre än 350.'], solution: '349.', why: 'Riksdagen har 349 ledamöter. Ett udda antal gör att alla ledamöter inte kan dela sig lika.' };
  return { kind: 'num', min: 1, maxLen: 2, answer: 4, prompt: 'Hur många <b>procent</b> av rösterna i hela landet behöver ett parti för att komma in i riksdagen?',
    check: (x) => x === 4 || (x === 12 ? '12 % gäller i en enskild valkrets. I hela landet är spärren lägre.' : x === 5 ? 'Det är spärren i t.ex. Tyskland. I Sverige är den lägre.' : 'Inte riktigt.'),
    hints: ['Det kallas spärren.', 'Ett litet tal – under 5.', 'Fyra eller tolv … tolv gäller i en valkrets.'], solution: '4.', why: 'Ett parti behöver minst 4 % av rösterna i hela landet (eller 12 % i en valkrets) för att få platser i riksdagen.' };
}
function gThreshold() {
  const r = partyResults(); const inn = r.filter((x) => x.p >= 4).map((x) => x.L);
  const items = r.map((x) => `Parti ${x.L}: ${pct(x.p)} %`);
  const lab = (L) => items[LETTERS.indexOf(L)];
  return { kind: 'chips', prompt: 'Valresultatet (påhittade partier). Markera de partier som <b>kommer in i riksdagen</b>.',
    items, right: inn.map(lab), answer: inn,
    check(sel) {
      const pk = sel.map((s) => s.match(/Parti (\w)/)[1]);
      const extra = pk.filter((L) => !inn.includes(L)), miss = inn.filter((L) => !pk.includes(L));
      if (!extra.length && !miss.length) return true;
      if (extra.length) { const x = r.find((y) => y.L === extra[0]); return `Parti ${x.L} fick ${pct(x.p)} % – under 4 % kommer partiet inte in.`; }
      const x = r.find((y) => y.L === miss[0]); return `Parti ${x.L} fick ${pct(x.p)} % – minst 4 % räcker för att komma in.`;
    },
    hints: ['Spärren är 4 % i hela landet.', 'Exakt 4,0 % räcker – det är minst 4 %.', `${inn.length} av partierna klarar spärren.`],
    solution: `${inn.join(', ')}.`, why: `${inn.map((L) => `Parti ${L}`).join(', ')} har minst 4 % och kommer in. (Ett parti med 12 % i en valkrets får också platser där – det är ovanligt.)` };
}
// seats of six parties summing to 349 where two of them are close to a majority together
function coalitionSeats() {
  for (;;) {
    const s = [ri(95, 120), ri(60, 80), ri(40, 70), ri(20, 40), ri(16, 30)]; const last = 349 - s.reduce((a, b) => a + b, 0);
    if (last < 16 || last > 40) continue; s.push(last);
    const pairs = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) for (let k = j; k < 6; k++) { const sum = s[i] + s[j] + (k > j ? s[k] : 0); if (sum >= 165 && sum <= 185) pairs.push(k > j ? [i, j, k] : [i, j]); }
    if (pairs.length) return { s, g: pick(pairs) };
  }
}
function gCoalition() {
  const { s, g } = coalitionSeats(); const sum = g.reduce((a, i) => a + s[i], 0); const ok = sum >= MAJ;
  const names = g.map((i) => `Parti ${LETTERS[i]}`); const list = s.map((x, i) => `${LETTERS[i]} ${x}`).join(' · ');
  const yes = 'Ja – de har minst 175 mandat', no = 'Nej – de har färre än 175 mandat';
  const opts = ok ? [yes, { t: no, miss: `Räkna igen: ${g.map((i) => s[i]).join(' + ')} = ${sum}.` }] : [no, { t: yes, miss: `Räkna igen: ${g.map((i) => s[i]).join(' + ')} = ${sum}. Det är färre än 175.` }];
  opts.push({ t: 'Det avgör talmannen', miss: 'Talmannen föreslår statsminister, men majoriteten räknas i mandat: minst 175 av 349.' });
  return { kind: 'choice', prompt: `Mandat i riksdagen: <span class="nums">${list}</span>.<br>${names.join(names.length > 2 ? ', ' : ' och ').replace(/, ([^,]*)$/, ' och $1')} vill bilda regering. Har de <b>egen majoritet</b>?`,
    options: opts, data: { s, g },
    hints: ['Lägg ihop deras mandat.', 'Egen majoritet = minst 175 av 349.', `${g.map((i) => s[i]).join(' + ')} = ?`],
    why: `${g.map((i) => s[i]).join(' + ')} = ${sum} mandat. ${ok ? 'Det är minst 175 – egen majoritet.' : 'Det är färre än 175. De kan ändå bilda regering om inte 175 ledamöter röstar nej till statsministern.'}`, solution: '' };
}
function voteSplit(main, lo, hi, absent) {
  const a = absent ? ri(3, 20) : 0; const x = ri(lo, hi); const left = 349 - a - x;
  const y = ri(Math.max(0, left - 60), left); return { x, y, z: left - y, a };
}
function gPMVote(lv) {
  // nej-votes near 175; often more no than yes, so the rule matters
  const v = voteSplit('nej', 150, 190, lv >= 4); const nej = v.x, ja = v.y, av = v.z;
  const ok = nej < MAJ;
  const yes = 'Ja, personen blir statsminister', no = 'Nej, förslaget faller';
  const options = ok ? [yes, { t: no, miss: `Det spelar ingen roll ${ja < nej ? 'att fler röstade nej än ja' : 'hur många som röstade ja'}. Förslaget faller bara om mer än hälften av alla ledamöter – minst 175 – röstar nej. Här röstade ${nej} nej.` }]
    : [no, { t: yes, miss: `${nej} röstade nej. Det är minst 175 – mer än hälften av riksdagen – och då faller förslaget.` }];
  return { kind: 'choice', prompt: `Talmannen föreslår en ny statsminister. Riksdagen röstar: <span class="nums">${ja} ja · ${nej} nej · ${av} avstår${v.a ? ` · ${v.a} frånvarande` : ''}</span>. Blir personen statsminister?`,
    options, data: { ja, nej, av, fr: v.a },
    hints: ['I Sverige räknas inte ja-rösterna här.', 'Förslaget faller bara om mer än hälften av alla 349 ledamöter röstar nej.', `Är ${nej} minst 175?`],
    why: `${nej} nej-röster ${ok ? 'är färre än 175, så förslaget godkänns' : 'är minst 175, så förslaget faller'}. Det kallas negativ parlamentarism: en statsminister behöver inte en majoritet för sig, bara inte en majoritet emot sig.`, solution: '' };
}
function gNoConf(lv) {
  const v = voteSplit('ja', 160, 190, lv >= 4); const ja = v.x, nej = Math.min(v.y, 349 - ja - v.a), av = 349 - ja - nej - v.a;
  const out = ja >= MAJ;
  const yes = 'Ja, ministern måste avgå', no = 'Nej, ministern sitter kvar';
  const options = out ? [yes, { t: no, miss: `${ja} röstade för misstroende. Det är minst 175 – mer än hälften av riksdagen – så ministern måste avgå.` }]
    : [no, { t: yes, miss: `Det räcker inte med ${ja > nej ? 'fler ja än nej' : 'många ja'}. Mer än hälften av alla ledamöter, minst 175, måste rösta för misstroende. Här var det ${ja}.` }];
  return { kind: 'choice', prompt: `Riksdagen röstar om <b>misstroende</b> mot en minister: <span class="nums">${ja} för misstroende · ${nej} emot · ${av} avstår${v.a ? ` · ${v.a} frånvarande` : ''}</span>. Måste ministern avgå?`,
    options, data: { ja, nej, av, fr: v.a },
    hints: ['Det räknas inte bland dem som röstar – utan bland alla 349.', 'Mer än hälften av riksdagen måste vara för.', `Är ${ja} minst 175?`],
    why: `${ja} röster för misstroende ${out ? 'är minst 175 – ministern måste avgå' : 'är färre än 175 – ministern sitter kvar'}. En misstroendeförklaring kräver att mer än hälften av alla ledamöter röstar för den.`, solution: '' };
}
function gLawOrder(lv) {
  let steps = LAW_PATH.filter((s) => lv >= 4 || !s.hard);
  if (lv <= 2) { const drop = pick([1, 2, 3]); steps = steps.filter((_, i) => i !== drop).slice(0, 5); }
  return { kind: 'order', prompt: 'Hur blir ett förslag en lag? Lägg stegen i <b>rätt ordning</b>.', steps: steps.map((s) => ({ t: s.t, why: s.why })),
    hints: ['Först tas fakta fram, sist publiceras lagen.', 'Regeringen föreslår – riksdagen beslutar.', `Det första steget: ”${steps[0].t}”.`],
    why: 'Regeringen tar fram och föreslår, riksdagen granskar och beslutar, och sedan utfärdas lagen.', solution: 'Stegen står nu i rätt ordning.' };
}

// =========================================================================================
// Station 5: Grundlagarna
// =========================================================================================
function gLawCase() {
  const c = pick(LAW_CASES), L = lawBy(c.k);
  return { kind: 'choice', prompt: `Vilken grundlag gäller: <b>${lc1(c.t)}</b>?`,
    options: [L.n, ...LAWS.filter((x) => x !== L).map((x) => ({ t: x.n, miss: `${x.n} handlar om: ${lc1(x.short)}.` }))],
    hints: ['Fyra grundlagar: om styret, om tronen, om tryckt text och om radio, tv och webb.', c.k === 'tf' || c.k === 'ygl' ? 'Det handlar om medier – tryckt eller sänt?' : c.k === 'so' ? 'Det handlar om kungahuset.' : 'Det handlar om hur Sverige styrs eller dina fri- och rättigheter.', `${L.n}: ${lc1(L.short)}.`],
    why: `${L.n}: ${lc1(L.short)}.`, solution: '' };
}
function gLawCount() {
  return { kind: 'num', min: 1, maxLen: 2, answer: 4, prompt: 'Hur många <b>grundlagar</b> har Sverige?',
    check: (x) => x === 4 || (x === 5 ? 'Tänkte du på riksdagsordningen? Den har en särställning men är ingen grundlag.' : x === 1 ? 'Många länder har en enda grundlag (konstitution) – Sverige har flera.' : 'Inte riktigt.'),
    hints: ['En om hur landet styrs, en om tronen …', '… och två om medier: tryckt text och radio/tv.', 'RF, SO, TF och YGL.'], solution: '4.',
    why: 'Fyra: regeringsformen, successionsordningen, tryckfrihetsförordningen och yttrandefrihetsgrundlagen.' };
}
function gLawAge() {
  const by = [...LAWS].sort((a, b) => a.y - b.y);
  return { kind: 'order', prompt: 'Lägg grundlagarna i ordning efter ålder – den <b>äldsta först</b>.', steps: by.map((l) => ({ t: l.n, why: `${l.n} är från ${l.y}.` })),
    hints: ['Den äldsta handlar om kungahuset.', 'Den yngsta handlar om radio, tv och webb.', `Successionsordningen kom ${lawBy('so').y}.`],
    why: by.map((l) => `${l.n} ${l.y}`).join(', ') + '.', solution: 'Grundlagarna står nu i rätt ordning.' };
}
function gChangeScen() {
  const between = Math.random() < 0.6, d1 = Math.random() < 0.85, d2 = Math.random() < 0.6;
  const law = pick(['regeringsformen', 'tryckfrihetsförordningen', 'yttrandefrihetsgrundlagen']);
  const ok = d1 && between && d2;
  const text = `Riksdagen röstar <b>${d1 ? 'ja' : 'nej'}</b> till en ändring i ${law}. ${between ? 'Sedan hålls ett riksdagsval, och den nya riksdagen' : 'Två månader senare, utan något val emellan, '} röstar <b>${d2 ? 'ja' : 'nej'}</b> till samma ändring.`;
  const why = !d1 ? 'Redan det första beslutet blev nej – då blir ingen ändring.' : !between ? 'Det måste hållas ett riksdagsval mellan besluten. Utan val emellan gäller inte ändringen, hur många som än röstar ja.' : !d2 ? 'Den nya riksdagen röstade nej. Väljarna fick säga sitt i valet, och ändringen stoppades.' : 'Två likadana beslut med ett val emellan – nu gäller ändringen.';
  const yes = 'Ja, ändringen gäller', no = 'Nej, ändringen gäller inte';
  return { kind: 'choice', prompt: `<span class="scene">${text}</span><br>Blir grundlagen ändrad?`,
    options: ok ? [yes, { t: no, miss: why }] : [no, { t: yes, miss: why }], data: { d1, between, d2 },
    hints: ['Hur många beslut krävs?', 'Vad måste hända mellan besluten?', 'Två likadana ja-beslut med ett riksdagsval emellan.'],
    why, solution: '' };
}

// =========================================================================================
// The mixed quiz: ideologies
// =========================================================================================
function gIdeo() {
  const i = pick(IDEO); const others = sample(IDEO.filter((x) => x !== i), 3);
  if (Math.random() < 0.5) return { kind: 'choice', prompt: `<span class="scene">${i.core}</span><br>Vilken ideologi beskrivs?`,
    options: [i.n, ...others.map((o) => ({ t: o.n, miss: `${o.n}: ${lc1(o.core)}` }))],
    hints: ['Vad står i centrum: individen, traditionen, jämlikheten, naturen eller nationen?', 'Leta efter nyckelordet i beskrivningen.', `Nyckelord: ${i.n === 'Liberalism' ? 'frihet' : i.n === 'Konservatism' ? 'försiktig förändring' : i.n === 'Socialism' ? 'jämlikhet' : i.n === 'Ekologism' ? 'naturen' : 'nationen'}.`],
    why: `${i.n}: ${lc1(i.core)}`, solution: '' };
  return { kind: 'choice', prompt: `Vad står i centrum för <b>${lc1(i.n)}</b>?`,
    options: [i.core, ...others.map((o) => ({ t: o.core, miss: `Det beskriver ${lc1(o.n)}.` }))],
    hints: ['Vad betyder ordet? Liber = fri, konservera = bevara, social = gemensam, eko = natur, nation = folk.', 'Varje ideologi har ett viktigaste värde.', `${i.n === 'Liberalism' ? 'Frihet' : i.n === 'Konservatism' ? 'Försiktig förändring och traditioner' : i.n === 'Socialism' ? 'Jämlikhet' : i.n === 'Ekologism' ? 'Naturen och kommande generationer' : 'Nationen'}.`],
    why: `${i.n}: ${lc1(i.core)}`, solution: '' };
}

// the levels of each station: 1 = Nivå 1 (åk 7), 2 = Nivå 2 (åk 8), 3 = Nivå 3 (åk 9), 4 = Kluring
const GENS = {
  demokrati: { 1: [gFeatSort, gScenario], 2: [gScenario, gBoth, gFeatSort, (lv) => fromBank(DEM_MC, 2)], 3: [gFeatSort, (lv) => fromBank(DEM_MC, 3), gScenario], 4: [(lv) => fromBank(DEM_MC, 4), gFeatSort] },
  skick: { 1: [gMonRep, gHead, (lv) => fromBank(STYRE_MC, 1)], 2: [gGov, gRemove, gHead, (lv) => fromBank(STYRE_MC, 2)], 3: [gWhich, gDescribe, (lv) => fromBank(STYRE_MC, 3)], 4: [gDescribe, (lv) => fromBank(STYRE_MC, 4), gWhich] },
  niva: { 1: [gLevel, gInfluence], 2: [gLevel, gLevelSort, gCountLv, gInfluence], 3: [gLevelSort, gLawVsRun, (lv) => fromBank(EU_MC, 3)], 4: [gLawVsRun, (lv) => fromBank(EU_MC, 4), gLevelSort] },
  riksdag: { 1: [gMajority, (lv) => fromBank(RIKSDAG_MC, 1)], 2: [gThreshold, gCoalition, gLawOrder, (lv) => fromBank(RIKSDAG_MC, 2)], 3: [gPMVote, gNoConf, gLawOrder, (lv) => fromBank(RIKSDAG_MC, 3)], 4: [gPMVote, gNoConf, (lv) => fromBank(RIKSDAG_MC, 4), gLawOrder] },
  grundlag: { 1: [gLawCase, gLawCount], 2: [gLawCase, gChangeScen, gLawAge, (lv) => fromBank(LAW_MC, 2)], 3: [gChangeScen, (lv) => fromBank(LAW_MC, 3), gLawCase], 4: [(lv) => fromBank(LAW_MC, 4), gChangeScen, (lv) => fromBank(LAW_MC, 3)] },
  quiz: { 1: [gScenario, gMonRep, gLevel, gMajority, gLawCase, gIdeo], 2: [gScenario, gBoth, gGov, gHead, gLevel, gThreshold, gCoalition, gLawCase, gChangeScen, gIdeo, (lv) => fromBank(LR_MC, 3)],
    3: [gFeatSort, gDescribe, gWhich, gLevelSort, gLawVsRun, gPMVote, gNoConf, gChangeScen, gIdeo, (lv) => fromBank(LR_MC, 3), (lv) => fromBank(LAW_MC, 3)],
    4: [gDescribe, gLawVsRun, gPMVote, gNoConf, gLawOrder, (lv) => fromBank(LAW_MC, 4), (lv) => fromBank(STYRE_MC, 4), (lv) => fromBank(DEM_MC, 4), gIdeo] },
};
