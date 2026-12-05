'use strict';
// Statsskicket – the facts. Everything the stations ask about is written here once, so the tasks, the
// explanations and the models all read the same data. Sources: riksdagen.se, regeringen.se, the
// instrument of government (SFS 1974:152), val.se, sametinget.se, europa.eu, Skolverket (Lgr22).

// ---------- Station 1: democracy or dictatorship – the switches of the model ----------
const FEAT = [
  { k: 'val', icon: '🗳️', name: 'Fria val', on: 'Valen är hemliga, rösterna räknas ärligt och den som styr kan förlora.', off: 'Valen är en show: resultatet är bestämt i förväg och ledaren vinner alltid.' },
  { k: 'partier', icon: '👥', name: 'Flera partier', on: 'Alla får bilda partier och ställa upp i val.', off: 'Bara makthavarnas parti är tillåtet. Det finns inget att välja mellan.' },
  { k: 'rostratt', icon: '✋', name: 'Allmän och lika rösträtt', on: 'Alla vuxna medborgare får rösta, och varje röst väger lika mycket.', off: 'Bara vissa grupper får rösta, eller vissas röster räknas mer.' },
  { k: 'press', icon: '📰', name: 'Fri press', on: 'Tidningar, radio och tv får granska makthavarna och avslöja fel.', off: 'Censur: medierna får bara säga det makthavarna godkänner.' },
  { k: 'yttrande', icon: '💬', name: 'Yttrandefrihet', on: 'Du får kritisera regeringen utan att straffas.', off: 'Den som kritiserar ledaren kan gripas.' },
  { k: 'mote', icon: '🪧', name: 'Mötes- och demonstrationsfrihet', on: 'Människor får samlas och demonstrera.', off: 'Demonstrationer förbjuds och skingras av polisen.' },
  { k: 'domstol', icon: '⚖️', name: 'Oberoende domstolar', on: 'Domstolarna dömer efter lagen – även en minister kan dömas.', off: 'Domarna gör som makthavarna vill, och motståndare döms utan rättvis rättegång.' },
];
const featBy = (k) => FEAT.find((f) => f.k === k);

// a scenario where one of the freedoms is missing
const SCEN = [
  { k: 'press', t: 'En tidning avslöjar att en minister har tagit emot mutor. Dagen efter stänger polisen tidningen.' },
  { k: 'press', t: 'Alla nyheter i tv måste godkännas av regeringen innan de sänds.' },
  { k: 'mote', t: 'Tusen människor samlas på ett torg med plakat mot regeringen. Polisen skingrar dem och förbjuder alla möten.' },
  { k: 'yttrande', t: 'En bloggare skriver att presidenten sköter landet dåligt – och döms till fängelse för det.' },
  { k: 'yttrande', t: 'En lärare säger på en lektion att regeringens beslut var fel. Hon blir förhörd av säkerhetspolisen.' },
  { k: 'partier', t: 'Inför valet får bara Folkets parti ställa upp. Alla andra partier är förbjudna.' },
  { k: 'val', t: 'Rösterna räknas i hemlighet av ledarens vänner, och ledaren får alltid 99 procent.' },
  { k: 'val', t: 'Soldater står bredvid valurnan och tittar på vad varje väljare röstar på.' },
  { k: 'domstol', t: 'En domare frikänner en oppositionspolitiker. Dagen efter avskedas domaren av regeringen.' },
  { k: 'rostratt', t: 'Bara män som äger mark får rösta i valet.' },
  { k: 'rostratt', t: 'Rösterna från huvudstaden räknas dubbelt, rösterna från landsbygden enkelt.' },
];

// features to sort: d = demokrati, k = diktatur
const SORT_DEM = [
  { t: 'Hemliga val med flera partier', s: 'd', why: 'Fria, hemliga val där man kan välja mellan partier är grunden i en demokrati.' },
  { t: 'Tidningar får granska regeringen', s: 'd', why: 'Fri press gör att väljarna får veta vad makthavarna gör.' },
  { t: 'Alla vuxna medborgare får rösta', s: 'd', why: 'Allmän och lika rösträtt: alla vuxna medborgare räknas lika.' },
  { t: 'Du får demonstrera mot regeringen', s: 'd', why: 'Demonstrationsfrihet är en av de friheter som skyddar demokratin.' },
  { t: 'Domstolar som dömer efter lagen', s: 'd', why: 'Oberoende domstolar: lagen gäller alla, även de som styr.' },
  { t: 'Regeringen kan röstas bort i nästa val', s: 'd', why: 'I en demokrati kan de som styr förlora makten i ett val.' },
  { t: 'Bara ett parti är tillåtet', s: 'k', why: 'Med ett enda parti finns inget val – det är typiskt för en diktatur.' },
  { t: 'Censur av tidningar och internet', s: 'k', why: 'Censur hindrar människor från att få veta och säga vad de vill – det hör till diktaturen.' },
  { t: 'Ledaren kan inte väljas bort', s: 'k', why: 'När ledaren inte kan väljas bort har folket ingen makt – en diktatur.' },
  { t: 'Kritiker fängslas utan rättegång', s: 'k', why: 'Utan rättssäkerhet kan makten straffa den som säger emot – typiskt för diktaturer.' },
  { t: 'Domarna lyder ledaren', s: 'k', why: 'Domstolar som lyder makthavarna kan inte skydda någon mot dem.' },
];
const SORT_DEM_HARD = [
  { t: 'Val vart femte år där ledaren alltid får 98 %', s: 'k', why: 'Att det hålls val räcker inte. Val utan riktiga alternativ är en show – vanligt i diktaturer.' },
  { t: 'Ett parlament som alltid röstar som ledaren vill', s: 'k', why: 'Även diktaturer kan ha parlament, men där bestämmer det inget på riktigt.' },
  { t: 'Majoriteten bestämmer, men minoriteten får fortsätta kritisera', s: 'd', why: 'I en demokrati får de som förlorade en omröstning fortsätta tycka annorlunda och försöka vinna nästa gång.' },
  { t: 'Ingen kan straffas utan lag och rättegång', s: 'd', why: 'Rättssäkerhet hör till demokratin: staten måste följa sina egna lagar.' },
  { t: 'En ledare som inte behöver följa lagen', s: 'k', why: 'Står ledaren över lagen finns inget som begränsar makten – en diktatur.' },
  { t: 'Makten är delad mellan parlament, regering och domstolar', s: 'd', why: 'Maktdelning gör att ingen ensam bestämmer allt.' },
  { t: 'Ett nytt parti får bildas och ställa upp i valet', s: 'd', why: 'Att vem som helst får bilda parti gör valen till riktiga val.' },
];
// things both democracies and dictatorships can have
const BOTH = ['Val som hålls regelbundet', 'En skriven grundlag', 'Ett parlament', 'En president eller en kung', 'Polis och militär'];
const DEM_ONLY = ['Fri press som får granska makten', 'Oberoende domstolar', 'Flera partier som får kritisera regeringen', 'Rätt att demonstrera mot regeringen', 'Val där de som styr kan förlora'];

// ---------- Station 2: monarchy or republic, parliamentarism or presidential government ----------
// head: 'm' = monarch (inherits), 'p' = president; gov: 'parl', 'pres' or 'semi' (mixed)
const COUNTRIES = [
  { n: 'Sverige', i: 'Sverige', head: 'm', monarch: 'en kung eller drottning', gov: 'parl', pm: 'statsministern', parl: 'riksdagen', note: 'Kungen är statschef men har inga politiska uppgifter. Riksdagen röstar om statsministern.' },
  { n: 'Norge', i: 'Norge', head: 'm', monarch: 'en kung eller drottning', gov: 'parl', pm: 'statsministern', parl: 'Stortinget', note: 'Norge är en monarki med parlamentarism, som Sverige.' },
  { n: 'Danmark', i: 'Danmark', head: 'm', monarch: 'en kung eller drottning', gov: 'parl', pm: 'statsministern', parl: 'Folketinget', note: 'Danmark är en monarki med parlamentarism.' },
  { n: 'Storbritannien', i: 'Storbritannien', head: 'm', monarch: 'en kung eller drottning', gov: 'parl', pm: 'premiärministern', parl: 'parlamentet', note: 'Premiärministern måste ha stöd i parlamentets underhus, som kan avsätta regeringen.' },
  { n: 'Spanien', i: 'Spanien', head: 'm', monarch: 'en kung eller drottning', gov: 'parl', pm: 'premiärministern', parl: 'parlamentet', note: 'Spanien är en monarki med parlamentarism.' },
  { n: 'Japan', i: 'Japan', head: 'm', monarch: 'en kejsare', gov: 'parl', pm: 'premiärministern', parl: 'parlamentet', note: 'Kejsaren är statschef men har ingen politisk makt. Parlamentet utser premiärministern.' },
  { n: 'Tyskland', i: 'Tyskland', head: 'p', gov: 'parl', pm: 'förbundskanslern', parl: 'förbundsdagen', pvote: 'en särskild församling (inte direkt av folket)', note: 'Presidenten är statschef men styr inte. Förbundsdagen väljer förbundskanslern och kan bara avsätta kanslern genom att samtidigt välja en ny.' },
  { n: 'Finland', i: 'Finland', head: 'p', gov: 'parl', pm: 'statsministern', parl: 'riksdagen', pvote: 'folket', note: 'Presidenten väljs av folket, men regeringen med statsministern behöver riksdagens förtroende.' },
  { n: 'Frankrike', i: 'Frankrike', head: 'p', gov: 'semi', pm: 'premiärministern', parl: 'nationalförsamlingen', pvote: 'folket', note: 'En blandform: presidenten väljs av folket och utser premiärministern, men nationalförsamlingen kan avsätta regeringen – inte presidenten.' },
  { n: 'USA', i: 'USA', head: 'p', gov: 'pres', pm: 'presidenten', parl: 'kongressen', pvote: 'folket (via elektorer)', note: 'Presidenten är både statschef och regeringschef. Kongressen kan inte avsätta presidenten genom en misstroendeomröstning, bara genom riksrätt vid allvarliga brott.' },
];
const GOVTXT = {
  parl: 'Parlamentarism: regeringen behöver parlamentets stöd, och parlamentet kan avsätta den.',
  pres: 'Presidentstyre: presidenten väljs i ett eget val och leder regeringen. Parlamentet kan inte avsätta presidenten med en misstroendeomröstning.',
  semi: 'Blandform: presidenten väljs av folket och utser premiärministern, men parlamentet kan avsätta regeringen.',
};

// ---------- Station 3: who decides what? ----------
const LEVELS = [
  { k: 'eu', icon: '🇪🇺', name: 'EU', long: 'EU',
    elect: 'Europaparlamentet väljs vart femte år. I ministerrådet sitter ministrar från varje land, och kommissionen lägger fram förslag till nya EU-lagar.',
    does: ['tullar mot länder utanför EU', 'regler för den inre marknaden (varor och tjänster rör sig fritt)', 'fiskekvoter', 'krav på produkter, t.ex. laddare och bilars utsläpp'],
    short: 'EU bestämmer om tullar, den inre marknaden och gemensamma regler för produkter och miljö' },
  { k: 'stat', icon: '🏛️', name: 'Riksdag och regering', long: 'riksdagen och regeringen',
    elect: 'Riksdagen (349 ledamöter) väljs vart fjärde år, andra söndagen i september. Regeringen styr landet.',
    does: ['lagar, t.ex. brottsbalken och skollagen', 'statens budget och skatter', 'polis och försvar', 'barnbidrag och pensioner', 'läroplanen för skolan'],
    short: 'riksdagen och regeringen bestämmer om lagar, statens pengar, polis och försvar' },
  { k: 'region', icon: '🏥', name: 'Region', long: 'regionen',
    elect: 'Sverige har 21 regioner. Regionfullmäktige väljs samma dag som riksdagen.',
    does: ['sjukvård: vårdcentraler och sjukhus', 'Folktandvården', 'kollektivtrafik i länet', 'regional utveckling'],
    short: 'regionen sköter framför allt sjukvården och kollektivtrafiken' },
  { k: 'kommun', icon: '🏫', name: 'Kommun', long: 'kommunen',
    elect: 'Sverige har 290 kommuner. Kommunfullmäktige väljs samma dag som riksdagen.',
    does: ['förskola och skola, även skolmaten', 'äldreomsorg och socialtjänst', 'bibliotek och fritidsgårdar', 'vatten, avlopp och sophämtning', 'bygglov och räddningstjänst'],
    short: 'kommunen sköter det som finns nära dig: skola, äldreomsorg, bibliotek, vatten och sophämtning' },
  { k: 'same', icon: '', name: 'Sametinget', long: 'Sametinget',
    elect: 'Samernas folkvalda organ och en statlig myndighet sedan 1993. Val vart fjärde år; den som står i Sametingets röstlängd får rösta.',
    does: ['fördelar statens pengar till samisk kultur', 'leder arbetet med de samiska språken', 'har uppgifter som rör rennäringen'],
    short: 'Sametinget arbetar för samisk kultur och de samiska språken' },
];
const levelBy = (k) => LEVELS.find((l) => l.k === k);
const DECISIONS = [
  { t: 'Vad som står på matsedeln i kommunens skolor', k: 'kommun', why: 'Kommunen driver de kommunala skolorna och bestämmer över maten där.' },
  { t: 'Var en ny förskola ska byggas', k: 'kommun', why: 'Förskolan är kommunens ansvar.' },
  { t: 'Om grannen får bygglov för en altan', k: 'kommun', why: 'Bygglov söker man hos kommunen.' },
  { t: 'Hur ofta soporna hämtas', k: 'kommun', why: 'Kommunen ansvarar för hushållens sopor.' },
  { t: 'Bibliotekets öppettider', k: 'kommun', why: 'Folkbiblioteken drivs av kommunerna.' },
  { t: 'Hur hemtjänsten för äldre ska ordnas', k: 'kommun', why: 'Äldreomsorgen är kommunens ansvar.' },
  { t: 'Nya vatten- och avloppsledningar till ett bostadsområde', k: 'kommun', why: 'Vatten och avlopp sköts av kommunen.' },
  { t: 'Vårdcentralens öppettider', k: 'region', why: 'Vårdcentralerna hör till regionens hälso- och sjukvård.' },
  { t: 'Var ett nytt sjukhus ska byggas', k: 'region', why: 'Sjukhusen drivs av regionerna.' },
  { t: 'Hur ofta bussen går mellan orterna i länet', k: 'region', why: 'Regionen ansvarar för kollektivtrafiken.' },
  { t: 'Hur många ambulanser som ska finnas i länet', k: 'region', why: 'Ambulanssjukvården är en del av regionens sjukvård.' },
  { t: 'Vilket straff som gäller för stöld', k: 'stat', why: 'Straffen står i brottsbalken, en lag som riksdagen beslutar.' },
  { t: 'Hur mycket pengar polisen får', k: 'stat', why: 'Polisen är en statlig myndighet, och riksdagen beslutar om statens budget.' },
  { t: 'Hur stort barnbidraget är', k: 'stat', why: 'Barnbidraget betalas av staten och beslutas av riksdagen.' },
  { t: 'Vad som står i läroplanen för grundskolan', k: 'stat', why: 'Läroplanen gäller i hela landet och bestäms av staten: av regeringen och myndigheten Skolverket.' },
  { t: 'Om Sverige ska byta kronan mot euron', k: 'stat', why: 'Sverige har kvar kronan. I en folkomröstning 2003 röstade en majoritet nej till euron, och riksdagen har inte beslutat att byta.' },
  { t: 'Hur stort försvaret ska vara', k: 'stat', why: 'Försvaret är statens ansvar, och riksdagen beslutar om pengarna.' },
  { t: 'Tullar på varor från länder utanför EU', k: 'eu', why: 'EU är en tullunion: tullarna mot andra länder är gemensamma och beslutas i EU.' },
  { t: 'Att nya mobiler ska kunna laddas med USB-C', k: 'eu', why: 'EU beslutade 2022 om en gemensam laddare i alla medlemsländer.' },
  { t: 'Hur mycket fisk som får fångas i Östersjön', k: 'eu', why: 'Fiskekvoterna beslutas gemensamt i EU.' },
  { t: 'Att du kan ringa hem från ett annat EU-land utan extra avgift', k: 'eu', why: 'EU:s regler om roaming gäller sedan 2017.' },
  { t: 'Att sugrör och bestick av engångsplast är förbjudna', k: 'eu', why: 'EU beslutade 2019 att förbjuda vissa engångsprodukter av plast.' },
  { t: 'Hur statens pengar till samisk kultur fördelas', k: 'same', why: 'Det är en av Sametingets uppgifter.' },
  { t: 'Arbetet med att stärka de samiska språken', k: 'same', why: 'Sametinget leder arbetet med de samiska språken.' },
];
// the law says it, the kommun or region does it (the hard ones)
const LAW_VS_RUN = [
  { t: 'Att skollunchen ska vara gratis i grundskolan', k: 'stat', why: 'Det står i skollagen, som riksdagen har beslutat. Kommunen bestämmer sedan vad som serveras.' },
  { t: 'Att alla har rätt till en likvärdig utbildning', k: 'stat', why: 'Det står i skollagen. Kommunen ordnar skolan, men riksdagen bestämmer reglerna.' },
  { t: 'Att vården ska ges på lika villkor för hela befolkningen', k: 'stat', why: 'Det står i hälso- och sjukvårdslagen, som riksdagen har beslutat. Regionen ordnar vården.' },
  { t: 'Att det ska vara allmänna val vart fjärde år', k: 'stat', why: 'Det står i regeringsformen, en grundlag som riksdagen beslutar om.' },
];
const INFLUENCE_OK = ['Skriva till en politiker eller ringa', 'Starta en namninsamling', 'Gå med i ett ungdomsförbund eller en förening', 'Demonstrera', 'Skriva en insändare'];
const INFLUENCE_NO = [
  { t: 'Rösta i kommunvalet', miss: 'I kommunval och riksdagsval får man rösta först när man har fyllt 18 år.' },
  { t: 'Bli riksdagsledamot', miss: 'Man måste ha rösträtt – vara 18 år och svensk medborgare – för att bli vald till riksdagen.' },
];

// ---------- Station 4: the Riksdag and the government ----------
const LAW_PATH = [
  { t: 'Regeringen tillsätter en utredning', why: 'Ofta börjar det med en utredning som tar reda på fakta och föreslår en ny lag.' },
  { t: 'Förslaget skickas på remiss', why: 'Myndigheter, kommuner och organisationer får tycka till om utredningens förslag.' },
  { t: 'Lagrådet granskar förslaget', why: 'Lagrådet, som består av domare, granskar att förslaget går ihop med andra lagar.', hard: true },
  { t: 'Regeringen lämnar en proposition', why: 'Propositionen är regeringens lagförslag till riksdagen.' },
  { t: 'Ledamöter lämnar motioner', why: 'Ledamöterna kan föreslå ändringar i motioner, efter att propositionen kommit.', hard: true },
  { t: 'Ett utskott bereder förslaget', why: 'Utskottet går igenom förslaget och skriver ett betänkande med förslag till beslut.' },
  { t: 'Riksdagen debatterar och röstar', why: 'Beslutet fattas i kammaren, där alla 349 ledamöter kan rösta.' },
  { t: 'Lagen publiceras i Svensk författningssamling', why: 'Regeringen utfärdar lagen, och den publiceras i SFS. Sedan gäller den från ett bestämt datum.' },
];
const RIKSDAG_MC = [
  { lv: 1, q: 'Vem stiftar lagarna i Sverige?', o: ['Riksdagen', { t: 'Regeringen', miss: 'Regeringen föreslår lagar och styr landet, men det är riksdagen som beslutar dem.' }, { t: 'Kungen', miss: 'Kungen är statschef men har inga politiska uppgifter.' }, { t: 'Högsta domstolen', miss: 'Domstolarna dömer efter lagarna, de stiftar dem inte.' }],
    h: ['Tänk på vem folket väljer i riksdagsvalet.', 'Regeringen lägger fram förslag – vem röstar om dem?', 'Det är de 349 ledamöterna.'], why: 'Riksdagen stiftar lagar, beslutar om statens budget och granskar regeringen.' },
  { lv: 1, q: 'Hur ofta är det val till riksdagen?', o: ['Vart fjärde år, i september', { t: 'Vart femte år, i maj', miss: 'Vart femte år väljs Europaparlamentet. Riksdagen väljs vart fjärde år.' }, { t: 'Varje år', miss: 'Det vore många val! Riksdagen väljs vart fjärde år.' }, { t: 'När regeringen vill', miss: 'Valdagen är bestämd: andra söndagen i september vart fjärde år. Ett extra val kan hållas emellan, men det ordinarie valet ligger fast.' }],
    h: ['Samma dag väljs också kommun och region.', 'Det är ett jämnt antal år mellan valen.', 'Andra söndagen i september …'], why: 'Riksdagsvalet hålls vart fjärde år, andra söndagen i september – samma dag som valen till regioner och kommuner.' },
  { lv: 1, q: 'Vem får rösta i riksdagsvalet?', o: ['Svenska medborgare som har fyllt 18 år senast på valdagen', { t: 'Alla som bor i Sverige och har fyllt 16 år', miss: 'Rösträttsåldern är 18 år, och i riksdagsvalet måste man vara svensk medborgare.' }, { t: 'Alla som betalar skatt', miss: 'Rösträtten hänger inte på skatt – den är allmän och lika för alla vuxna medborgare.' }, { t: 'Bara de som är med i ett parti', miss: 'Man behöver inte vara med i ett parti för att rösta.' }],
    h: ['Rösträtten är allmän – den gäller alla vuxna medborgare.', 'Hur gammal måste man vara?', '18 år, senast på valdagen.'], why: 'Rösträtt i riksdagsvalet har svenska medborgare som fyller 18 år senast på valdagen. (I kommun- och regionval får även vissa som inte är medborgare rösta.)' },
  { lv: 2, q: 'Vem föreslår vem som ska bli statsminister?', o: ['Talmannen', { t: 'Kungen', miss: 'Så var det förr. Sedan 1975 är det talmannen som föreslår statsminister – kungen har ingen roll.' }, { t: 'Det största partiet bestämmer själv', miss: 'Det största partiet får inte automatiskt statsministern – riksdagen måste godta förslaget.' }, { t: 'Folket i ett eget val', miss: 'I Sverige väljer folket riksdagen, inte statsministern direkt.' }],
    h: ['Det är någon som leder riksdagens arbete.', 'Personen pratar med partierna efter valet.', 'Riksdagens ordförande kallas …'], why: 'Talmannen pratar med partiledarna och föreslår en statsminister. Sedan röstar riksdagen. Statsministern utser själv de andra ministrarna.' },
  { lv: 2, q: 'Vem utser ministrarna i regeringen?', o: ['Statsministern', { t: 'Riksdagen röstar om varje minister', miss: 'Riksdagen röstar bara om statsministern. Statsministern utser sedan själv de andra ministrarna.' }, { t: 'Talmannen', miss: 'Talmannen föreslår statsministern, men ministrarna väljer statsministern själv.' }, { t: 'Partierna lottar', miss: 'Ingen lottning – statsministern bestämmer.' }],
    h: ['Riksdagen godkänner en person – vem?', 'Den personen bildar sedan regeringen.', 'Statsministern …'], why: 'Statsministern utser ministrarna (statsråden). Tillsammans är de regeringen.' },
  { lv: 2, q: 'Vad gör regeringen?', o: ['Styr landet, lägger fram förslag till lagar och budget och leder myndigheterna', { t: 'Stiftar lagarna', miss: 'Regeringen föreslår lagar, men riksdagen beslutar dem.' }, { t: 'Dömer i rättegångar', miss: 'Det gör domstolarna – och de är oberoende av regeringen.' }, { t: 'Väljer riksdagen', miss: 'Det är tvärtom: folket väljer riksdagen, och riksdagen godtar statsministern.' }],
    h: ['Regeringen ”styr riket”, står det i regeringsformen.', 'Ett lagförslag från regeringen kallas proposition.', 'Riksdagen beslutar, regeringen …'], why: 'Regeringen styr landet och är ansvarig inför riksdagen. Den lämnar propositioner och ser till att besluten genomförs genom myndigheterna.' },
  { lv: 3, q: 'Vem i riksdagen granskar att regeringen och ministrarna följer reglerna?', o: ['Konstitutionsutskottet (KU)', { t: 'Talmannen', miss: 'Talmannen leder riksdagens arbete. Granskningen av regeringen gör konstitutionsutskottet.' }, { t: 'Kungen', miss: 'Kungen har inga politiska uppgifter och granskar inte regeringen.' }, { t: 'Skatteverket', miss: 'Skatteverket är en myndighet under regeringen – den granskar inte regeringen.' }],
    h: ['Det är ett av riksdagens utskott.', '”Konstitution” betyder grundlag.', 'Det förkortas KU.'], why: 'Konstitutionsutskottet (KU) granskar hur ministrarna sköter sitt arbete. Riksdagsledamöterna kan också ställa frågor och interpellationer till ministrarna.' },
  { lv: 3, q: 'Får en minister bestämma hur Skatteverket ska avgöra ett enskilt ärende?', o: ['Nej, det är förbjudet', { t: 'Ja, ministern är chef över myndigheten', miss: 'I Sverige finns inget ”ministerstyre”: regeringen styr myndigheterna som helhet, men ingen minister får bestämma i ett enskilt ärende.' }, { t: 'Ja, om riksdagen säger ja', miss: 'Inte heller riksdagen får bestämma hur en myndighet ska avgöra ett enskilt ärende.' }, { t: 'Bara om ärendet är viktigt', miss: 'Förbudet gäller alla enskilda ärenden.' }],
    h: ['Det handlar om något som kallas ministerstyre.', 'Myndigheterna ska vara självständiga när de avgör enskilda fall.', 'Ministerstyre är förbjudet i Sverige.'], why: 'Regeringsformen förbjuder ministerstyre: myndigheterna avgör själva enskilda ärenden enligt lagen. Det skyddar dig mot att en politiker gynnar eller straffar en enskild person.' },
  { lv: 3, q: 'Hur många ledamöter måste begära en misstroendeomröstning för att den ska bli av?', o: ['Minst 35 – en tiondel av riksdagen', { t: 'Minst 175', miss: '175 är det som krävs för att misstroendet ska gå igenom. För att begära omröstningen räcker 35.' }, { t: 'En enda ledamot', miss: 'En ledamot räcker inte – det behövs en tiondel, alltså 35.' }, { t: 'Hela oppositionen', miss: 'Det räcker med 35 ledamöter, en tiondel av riksdagen.' }],
    h: ['Det är en bråkdel av 349.', 'En tiondel av 349 är ungefär …', '349 / 10 ≈ 35.'], why: 'Minst 35 ledamöter (en tiondel) kan begära en misstroendeomröstning. För att den ska gå igenom krävs sedan att mer än hälften av alla ledamöter, minst 175, röstar ja.' },
  { lv: 4, q: 'Statsministern får en misstroendeförklaring. Vad händer?', o: ['Hela regeringen måste avgå – om inte statsministern utlyser extra val inom en vecka', { t: 'Bara statsministern avgår, ministrarna sitter kvar', miss: 'När statsministern får gå faller hela regeringen, eftersom ministrarna är utsedda av statsministern.' }, { t: 'Kungen väljer en ny statsminister', miss: 'Kungen har ingen roll. Talmannen föreslår en ny statsminister.' }, { t: 'Ingenting förrän nästa ordinarie val', miss: 'Det är så det fungerar under presidentstyre. Under parlamentarism måste regeringen avgå.' }],
    h: ['Statsministern utsåg ministrarna.', 'Det finns en väg att låta väljarna avgöra i stället.', 'Extra val inom en vecka …'], why: 'Ministrarna är utsedda av statsministern, så hela regeringen avgår. Statsministern kan i stället utlysa extra val inom en vecka – då får väljarna avgöra.' },
];

// ---------- Station 5: the fundamental laws ----------
const LAWS = [
  { k: 'rf', n: 'Regeringsformen', y: 1974, c: '#2f5d8a', short: 'Hur Sverige styrs – och dina fri- och rättigheter',
    about: ['All offentlig makt utgår från folket.', 'Hur riksdag, regering, kommuner och regioner fungerar, och hur val går till.', 'Fri- och rättigheter, t.ex. yttrandefrihet, mötesfrihet, demonstrationsfrihet och religionsfrihet.'] },
  { k: 'so', n: 'Successionsordningen', y: 1810, c: '#8a5a2f', short: 'Vem som blir kung eller drottning',
    about: ['Tronen ärvs inom ätten Bernadotte.', 'Sedan 1980 ärver det äldsta barnet tronen, oavsett om det är en flicka eller en pojke.'] },
  { k: 'tf', n: 'Tryckfrihetsförordningen', y: 1949, c: '#2f7a5d', short: 'Tryckta texter, offentlighetsprincipen och meddelarfrihet',
    about: ['Friheten att trycka och sprida tidningar och böcker – ingen censur i förväg.', 'Offentlighetsprincipen: du får läsa myndigheters allmänna handlingar.', 'Meddelarfrihet: du får berätta saker för en tidning, och myndigheten får inte ta reda på vem som berättat.', 'Sveriges första tryckfrihetsförordning kom redan 1766.'] },
  { k: 'ygl', n: 'Yttrandefrihetsgrundlagen', y: 1991, c: '#6a4a8a', short: 'Samma skydd för radio, tv, film och vissa webbplatser',
    about: ['Ger radio, tv, film, inspelningar och vissa webbplatser (t.ex. nyhetssajter med utgivningsbevis) samma skydd som tryckfrihetsförordningen ger tryckta texter.', 'Ingen censur före sändning och meddelarfrihet även här.'] },
];
const lawBy = (k) => LAWS.find((l) => l.k === k);
const LAW_CASES = [
  { k: 'rf', t: 'Vem som har rösträtt i riksdagsvalet' },
  { k: 'rf', t: 'Hur regeringen bildas' },
  { k: 'rf', t: 'Att all offentlig makt utgår från folket' },
  { k: 'rf', t: 'Din rätt att demonstrera' },
  { k: 'rf', t: 'Att du får tillhöra vilken religion du vill, eller ingen' },
  { k: 'so', t: 'Vem som blir statschef när kungen dör' },
  { k: 'so', t: 'Att det äldsta barnet ärver tronen, oavsett kön' },
  { k: 'tf', t: 'Att du får läsa kommunens allmänna handlingar' },
  { k: 'tf', t: 'Att en tryckt tidning får granska en minister utan att någon läser texten i förväg' },
  { k: 'tf', t: 'Att en lärare får berätta för en tryckt tidning om problem på skolan – och rektorn får inte ta reda på vem det var' },
  { k: 'ygl', t: 'Att en radiokanal får sända en intervju med en regeringskritiker' },
  { k: 'ygl', t: 'Att ett tv-program inte får granskas av myndigheter innan det sänds' },
  { k: 'ygl', t: 'Skyddet för en nyhetssajt med utgivningsbevis' },
];
const LAW_MC = [
  { lv: 2, q: 'Hur ändrar man en grundlag i Sverige?', o: ['Riksdagen fattar två likadana beslut med ett riksdagsval emellan', { t: 'Regeringen beslutar en ändring', miss: 'Regeringen kan inte ändra en grundlag. Det kan bara riksdagen – och det krävs två beslut.' }, { t: 'Det krävs alltid en folkomröstning', miss: 'En folkomröstning behövs inte. Det som krävs är två likadana beslut i riksdagen med ett val emellan.' }, { t: 'Två tredjedelar av riksdagen röstar ja en gång', miss: 'Så gör man i en del andra länder. I Sverige krävs två beslut med ett riksdagsval emellan.' }],
    h: ['Det räcker inte med ett beslut.', 'Väljarna ska kunna säga sitt innan ändringen gäller.', 'Två beslut – och vad händer emellan?'], why: 'Två likadana beslut med ett riksdagsval emellan. Då kan väljarna rösta på partier som vill stoppa ändringen.' },
  { lv: 2, q: 'Varför är det svårare att ändra en grundlag än en vanlig lag?', o: ['Så att en tillfällig majoritet inte snabbt kan ta bort demokratins grunder', { t: 'För att grundlagarna är så gamla', miss: 'Åldern spelar ingen roll – regeringsformen är från 1974. Det handlar om att skydda demokratin.' }, { t: 'För att kungen måste skriva under', miss: 'Kungen har ingen roll i lagstiftningen.' }, { t: 'För att grundlagar bara gäller politiker', miss: 'Grundlagarna gäller alla – de skyddar t.ex. din yttrandefrihet.' }],
    h: ['Vad skulle hända om en majoritet kunde ändra allt på en dag?', 'Grundlagarna skyddar val och friheter.', 'Valet emellan ger väljarna en chans att stoppa ändringen.'], why: 'Grundlagarna skyddar demokratin: val, yttrandefrihet och fri press. En majoritet ska inte kunna ta bort dem i en handvändning.' },
  { lv: 3, q: 'Vad är offentlighetsprincipen?', o: ['Att alla får läsa myndigheters allmänna handlingar', { t: 'Att alla möten i riksdagen sänds i tv', miss: 'Riksdagens debatter är öppna, men offentlighetsprincipen handlar om allmänna handlingar.' }, { t: 'Att alla får se vem som röstat på vad i valet', miss: 'Tvärtom: valet är hemligt. Offentlighetsprincipen handlar om myndigheternas handlingar.' }, { t: 'Att alla får publicera vad som helst', miss: 'Det är inte vad offentlighetsprincipen betyder – och yttrandefriheten har gränser.' }],
    h: ['Den står i tryckfrihetsförordningen.', 'Det handlar om myndigheter och deras papper.', '”Allmänna handlingar” …'], why: 'Offentlighetsprincipen: du får läsa myndigheters allmänna handlingar, utan att säga vem du är eller varför. Vissa uppgifter är sekretessbelagda.' },
  { lv: 3, q: 'Vad betyder meddelarfrihet?', o: ['Att du får lämna uppgifter till en journalist, och din chef på en myndighet får inte ta reda på vem du är', { t: 'Att du får skicka meddelanden till vem du vill', miss: 'Det låter likt, men meddelarfrihet handlar om att lämna uppgifter till medier.' }, { t: 'Att journalister måste säga vem som tipsat', miss: 'Tvärtom: journalisten ska skydda sin källa.' }, { t: 'Att myndigheter får skicka ut meddelanden utan granskning', miss: 'Meddelarfriheten skyddar den som tipsar medierna, inte myndigheterna.' }],
    h: ['Den står i tryckfrihetsförordningen och yttrandefrihetsgrundlagen.', 'Det handlar om att tipsa medier.', 'Vem skyddas: den som tipsar.'], why: 'Meddelarfriheten gör att den som jobbar t.ex. i en kommun kan berätta om missförhållanden för medierna. Myndigheten får inte efterforska vem som berättat.' },
  { lv: 3, q: 'Är riksdagsordningen en grundlag?', o: ['Nej, men den är svårare att ändra än en vanlig lag', { t: 'Ja, den är den femte grundlagen', miss: 'Sverige har fyra grundlagar. Riksdagsordningen har en särställning men är ingen grundlag.' }, { t: 'Ja, den är den viktigaste', miss: 'Den viktigaste grundlagen brukar sägas vara regeringsformen. Riksdagsordningen är ingen grundlag.' }, { t: 'Nej, den är en vanlig lag som regeringen beslutar', miss: 'Regeringen beslutar inte riksdagsordningen. Den har en särställning mellan grundlag och vanlig lag.' }],
    h: ['Hur många grundlagar har Sverige?', 'Räkna upp dem: RF, SO, TF, YGL.', 'Riksdagsordningen finns inte med bland de fyra.'], why: 'De fyra grundlagarna är regeringsformen, successionsordningen, tryckfrihetsförordningen och yttrandefrihetsgrundlagen. Riksdagsordningen (hur riksdagen arbetar) har en särställning men är ingen grundlag.' },
  { lv: 4, q: 'Yttrandefriheten står i grundlagen. Betyder det att man får säga vad som helst?', o: ['Nej – t.ex. förtal, olaga hot och hets mot folkgrupp är brott', { t: 'Ja, grundlagen skyddar allt man säger', miss: 'Yttrandefriheten får begränsas genom lag. Förtal, olaga hot och hets mot folkgrupp är brott.' }, { t: 'Ja, men bara på internet', miss: 'Samma lagar gäller på internet som i övrigt.' }, { t: 'Nej, man får inte kritisera regeringen', miss: 'Jo, kritik mot regeringen är precis vad yttrandefriheten skyddar.' }],
    h: ['Kan något man säger skada en annan människa?', 'Finns det brott som begås med ord?', 'Tänk på hot och förtal.'], why: 'Yttrandefriheten skyddar dina åsikter och din kritik mot makten. Men den får begränsas genom lag: förtal, olaga hot, ofredande och hets mot folkgrupp är brott – också på nätet.' },
];

// ---------- the quiz: ideologies (only their core ideas – no parties, no ranking) ----------
const IDEO = [
  { n: 'Liberalism', core: 'Individens frihet står i centrum. Staten ska inte bestämma mer än nödvändigt, och en fri marknad är viktig.' },
  { n: 'Konservatism', core: 'Förändra samhället försiktigt och bygg vidare på det som fungerat. Traditioner, familjen och gemenskaper är viktiga.' },
  { n: 'Socialism', core: 'Jämlikhet och gemenskap: klyftorna mellan rika och fattiga ska minska, och viktiga resurser ska ägas eller styras gemensamt.' },
  { n: 'Ekologism', core: 'Människan är en del av naturen. Samhället ska anpassas efter vad jorden tål, också för kommande generationer.' },
  { n: 'Nationalism', core: 'Nationen – ett folk med gemensamt språk, kultur och historia – står i centrum och ska ha en egen stat.' },
];
const LR_MC = [
  { lv: 3, q: 'På den klassiska vänster–högerskalan: vad vill partier till vänster oftare än partier till höger?', o: ['Högre skatter och mer gemensam välfärd för att minska klyftorna', { t: 'Lägre skatter och mer marknad', miss: 'Det brukar förknippas med högersidan.' }, { t: 'Att avskaffa riksdagen', miss: 'Skalan handlar om ekonomi och fördelning – alla partier i riksdagen verkar inom demokratin.' }, { t: 'Att landet ska bli en monarki', miss: 'Vänster–högerskalan handlar om ekonomi och fördelning, inte om statsskicket.' }],
    h: ['Skalan handlar om ekonomi och fördelning.', 'Vänster betonar jämlikhet.', 'Hur kan staten minska klyftorna?'], why: 'Vänster–högerskalan handlar framför allt om ekonomi: vänster betonar jämlikhet genom skatter och gemensam välfärd, höger betonar individens frihet, lägre skatter och marknaden. Många frågor (t.ex. miljö och migration) passar inte in på skalan.' },
  { lv: 3, q: 'Vad menas med en politisk ideologi?', o: ['En samling idéer om hur samhället är och hur det borde vara', { t: 'Ett partis namn', miss: 'Flera partier kan bygga på samma ideologi, och ett parti kan blanda idéer.' }, { t: 'En lag om hur val går till', miss: 'Det står i regeringsformen och vallagen – en ideologi är en samling idéer.' }, { t: 'En åsikt i en enda fråga', miss: 'En ideologi är bredare: en helhet av idéer om människan och samhället.' }],
    h: ['Det är bredare än en enda fråga.', 'Den beskriver både hur samhället är och hur det borde vara.', 'Liberalism och socialism är exempel.'], why: 'En ideologi är en helhet av idéer om människan och samhället: vad som är viktigast (frihet, jämlikhet, tradition, natur, nation …) och hur samhället borde styras.' },
];

// ---------- the quiz ends with a dilemma: "Vad tycker du – och varför?" (not scored) ----------
const DILEMMAS = [
  { q: 'En elev lägger upp en bild på en klasskamrat med en elak text. Många delar den. Eleven säger: ”Det är min yttrandefrihet!”',
    o: ['Det är okej – yttrandefriheten gäller', 'Det är fel, men en sak mellan eleverna', 'Skolan ska se till att bilden tas bort', 'Det kan vara ett brott – polisen ska kopplas in'],
    pro: 'Yttrandefrihet betyder att staten inte får straffa dig för dina åsikter.',
    con: 'Klasskamraten har också rättigheter: att inte bli hängd ut eller kränkt.',
    fact: 'Yttrandefriheten ger ingen rätt att kränka andra. Att sprida en bild på någon med en elak text kan vara förolämpning, förtal eller olaga integritetsintrång. Skolan är skyldig att utreda och göra något när en elev blir kränkt.' },
  { q: 'En politiker får hundratals hatiska kommentarer på sin sida och stänger av kommentarerna. Andra säger att väljarna då inte kan kritisera henne.',
    o: ['Rätt av henne – hat behöver ingen tåla', 'Fel – en politiker måste tåla kritik', 'Hon borde ta bort hatet men låta kritiken stå', 'Plattformen borde lösa det, inte hon'],
    pro: 'Politiker granskas och kritiseras – det hör till demokratin.',
    con: 'Hat och hot kan få människor att sluta engagera sig politiskt.',
    fact: 'Kritik, även hård, är skyddad. Hot, förtal och hets mot folkgrupp är brott, också på nätet. Väljarna kan fortfarande kritisera politikern på många andra sätt.' },
  { q: 'En plattform tar bort ett inlägg som hårt kritiserar regeringen men inte kränker någon. Är det ett problem för yttrandefriheten?',
    o: ['Ja – kritik mot makten måste få synas', 'Nej – företaget får ha sina egna regler', 'Det beror på hur stor plattformen är', 'Det borde finnas lagar om vad plattformar får ta bort'],
    pro: 'Om stora plattformar tar bort mycket kritik kan samtalet i samhället bli smalare.',
    con: 'Ett företag är inte staten – det får bestämma regler för sin egen tjänst.',
    fact: 'Grundlagens yttrandefrihet skyddar dig mot staten. Ett privat företag har egna användarvillkor. EU har regler (förordningen om digitala tjänster) om hur stora plattformar ska hantera innehåll.' },
  { q: 'Ska det vara tillåtet att skriva anonymt i sociala medier?',
    o: ['Ja – annars vågar många inte säga vad de tycker', 'Nej – alla ska stå för det de skriver', 'Ja, men plattformen ska veta vem man är', 'Det beror på vad man skriver om'],
    pro: 'Anonymitet kan skydda den som avslöjar missförhållanden eller lever i en svår situation.',
    con: 'Anonymitet kan göra det lättare att sprida hat och hot utan att stå för det.',
    fact: 'I Sverige får man skriva anonymt. Men den som begår brott på nätet kan ändå utredas av polisen.' },
];
