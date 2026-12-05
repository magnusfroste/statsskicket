# Statsskicket

Samhällskunskap för åk 7–9 (byggd för åk 8, området "Demokrati och politik"): demokrati och diktatur, monarki
och republik, parlamentarism och presidentstyre, vem som bestämmer vad, riksdag och regering och Sveriges
grundlagar. Ren HTML, CSS och JavaScript utan byggsteg, byggd på Skolappars startmall "stationer" (`core.js` är
motorn, `data.js` fakta, `gens.js` uppgifterna och `app.js` uppgiftsmotorn med nivåer, ledtrådar i steg,
repetition och modellerna).

## Upplägg
Varje station börjar med en **modell att utforska** och en fråga där eleven gissar först. Sedan kommer sex
uppgifter som klättrar från **Nivå 1 (åk 7)** via Nivå 2 (åk 8) och Nivå 3 (åk 9) till **Kluring** (en försmak av
gymnasiet). Rätt på första försöket ger en nivå upp, två fel en nivå ned. Ledtrådar finns i tre steg (knuff →
metod → ett löst steg), en omgång utan ledtrådar ger en extra stjärna, missade uppgifter kommer tillbaka som
repetition, och fyra rätt i rad gör stationen "klar". Ett fel svar får en förklaring av just det misstaget, och
varje station slutar med "Det här kan du nu". Uppgifterna slumpas och alla tal räknas fram i koden, så svaret
och förklaringen stämmer alltid.

## Stationer
1. **Demokrati eller diktatur** – Exempelland med sju friheter som går att slå av (fria val, flera partier,
   allmän och lika rösträtt, fri press, yttrandefrihet, mötesfrihet, oberoende domstolar) och en mätare från
   demokrati till diktatur. Sortera kännetecken, hitta friheten som saknas, vad även diktaturer har, representativ
   och direkt demokrati, maktdelning.
2. **Monarki eller republik** – tio länder (Sverige, Norge, Danmark, Storbritannien, Spanien, Japan, Tyskland,
   Finland, Frankrike, USA) och ett schema över hur makten går från folket; prova en misstroendeomröstning under
   parlamentarism, presidentstyre och blandform.
3. **Vem bestämmer vad?** – EU, riksdag och regering, 21 regioner, 290 kommuner och Sametinget. Beslut från
   vardagen till rätt nivå, sätt att påverka innan man fyllt 18, skillnaden mellan lagen och den som utför
   (gratis skollunch står i skollagen, matsedeln bestämmer kommunen), EU:s förordningar och direktiv.
4. **Riksdag och regering** – 349 platser med påhittade partier: dra i reglagen och se 4-procentsspärren,
   godkänn en statsminister (negativ parlamentarism: förslaget faller först vid 175 nej) och rösta om
   misstroende. Egen majoritet, valdagen, talmannen, KU, förbud mot ministerstyre och lagens väg från utredning
   till Svensk författningssamling.
5. **Grundlagarna** – de fyra grundlagarna som böcker på en hylla, och en modell där en grundlag ändras: två
   likadana beslut med ett riksdagsval emellan. Offentlighetsprincipen, meddelarfrihet, censurförbud och
   yttrandefrihetens gränser.
6. **Blandad utmaning** – åtta uppgifter från alla stationer och ideologiernas kärna (liberalism, konservatism,
   socialism, ekologism, nationalism – utan partier), och sist en fråga utan rätt svar: "Vad tycker du – och
   varför?" om gränsen mellan yttrandefrihet och kränkningar i sociala medier. Den räknas inte.

## Lgr22 (samhällskunskap 7–9)
- **SH.7-9.3.1** Vad begreppen demokrati och diktatur, monarki och republik samt parlamentarism och presidentstyre
  innebär. Exempel på hur dessa olika stats- och styrelseskick kan fungera.
- **SH.7-9.3.3** Sveriges politiska system med Europeiska unionen, riksdag, regering, Sametinget, regioner och
  kommuner. Sveriges grundlagar.
- **SH.7-9.3.4** Var olika beslut fattas och exempel på hur besluten påverkar individer, grupper och samhället i
  stort. Individers och gruppers möjligheter att påverka den demokratiska processen.

Samma id:n står i `curriculum.json` och i rutan "För dig som är vuxen" på startskärmen.

## Källor
riksdagen.se, regeringen.se, regeringsformen (SFS 1974:152), val.se, skr.se, sametinget.se, europa.eu och
eu-upplysningen, skollagen (SFS 2010:800), brottsbalken (SFS 1962:700) och Skolverkets kursplan i samhällskunskap.

## Integritet
Inget konto, ingen reklam. Stjärnor, nivåer och ljudval sparas bara i `localStorage` (nycklar som börjar med
`statsskicket:`). Den enda externa filen är Skolappars `kotten.js` (anonyma räkningar av omgångar). Ingen
talsyntes; ljuden görs i webbläsaren.

## Licens
MIT, se `LICENSE`.
