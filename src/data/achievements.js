// 50 Erfolge, 15 davon verdeckt (hidden: Name und Text erst nach dem Freischalten).
// test(s, e): s = Spielstand, e = GameEngine. Gespeichert wird je Gerät, nicht je Spielstand (engine/finale/achievements.js).
import { CAMERAS } from './secrets/cameras.js';

const arc = (s, id) => Boolean(s.story.arcs[id]?.done);
const arcs = (s, list) => list.filter((id) => arc(s, id)).length;
const KONTAKTE = ['hassan', 'mehmet', 'dragan', 'kalle', 'lena', 'ivo', 'sommerfeld', 'aziz', 'overbeck'];
const RIVALEN = ['tariq', 'kemal', 'rocco', 'achim', 'viktor', 'marek', 'helena', 'kahlert'].map((k) => `rivale_${k}`);
const pact = (s, p) => s.rivals.some((r) => r.pact === p);
const quests = (s) => Object.keys(s.crewLife.quests).length;
const coups = (s) => Object.values(s.coups.run);
const owned = (s) => s.kieze.filter((k) => k.owner === 'player').length;
const eggs = (s) => Object.values(s.secrets.eggs).filter((x) => x.done).length;
const DIST = [...new Set(CAMERAS.map((c) => c.district))];

const a = (id, de, en, test) => ({ id, name: [de[0], en[0]], desc: [de[1], en[1]], test });
const h = (...x) => ({ ...a(...x), hidden: true });

export const ACHIEVEMENTS = [
  a('job1', ['Der erste Tag', 'Erledige einen Auftrag.'], ['Day One', 'Complete a job.'], (s) => s.stats.missions >= 1),
  a('job25', ['Man kennt sich', 'Erledige 25 Aufträge.'], ['A Familiar Face', 'Complete 25 jobs.'], (s) => s.stats.missions >= 25),
  a('job100', ['Feierabend ist ein Gerücht', 'Erledige 100 Aufträge.'], ['Never Off the Clock', 'Complete 100 jobs.'], (s) => s.stats.missions >= 100),
  a('stufe2', ['Mehr als eine Ecke', 'Erreiche Stufe 2.'], ['More Than a Corner', 'Reach tier 2.'], (s) => s.tier >= 2),
  a('stufe3', ['Die Leute grüßen zuerst', 'Erreiche Stufe 3.'], ['They Greet You First', 'Reach tier 3.'], (s) => s.tier >= 3),
  a('stufe4', ['Ein Name mit Gewicht', 'Erreiche Stufe 4.'], ['A Name with Weight', 'Reach tier 4.'], (s) => s.tier >= 4),
  a('stufe5', ['Ganz oben zieht es', 'Erreiche Stufe 5.'], ['Draughty at the Top', 'Reach tier 5.'], (s) => s.tier >= 5),
  a('kiez1', ['Mein Kiez', 'Kontrolliere einen Kiez.'], ['My Patch', 'Control one neighbourhood.'], (s) => owned(s) >= 1),
  a('kiez10', ['Zehn Ecken weiter', 'Kontrolliere zehn Kieze.'], ['Ten Corners On', 'Control ten neighbourhoods.'], (s) => owned(s) >= 10),
  a('kiez25', ['Halb Berlin', 'Kontrolliere 25 Kieze.'], ['Half of Berlin', 'Control 25 neighbourhoods.'], (s) => owned(s) >= 25),
  a('bezirk', ['Vom Rathaus bis zum Friedhof', 'Kontrolliere alle Kieze eines Bezirks.'], ['Town Hall to Graveyard', 'Control every neighbourhood in one district.'], (s, e) => s.districts.some((d) => { const k = s.kieze.filter((x) => e.kiezDef(x.id).districtId === d.id); return k.length > 1 && k.every((x) => x.owner === 'player'); })),
  a('crew5', ['Fünf Freunde, ungefähr', 'Fünf Leute arbeiten für dich.'], ['Five Friends, Roughly', 'Have five people working for you.'], (s) => s.crew.length > 5),
  a('crew15', ['Der Pausenraum ist zu klein', '15 Leute arbeiten für dich.'], ['The Break Room Is Too Small', 'Have 15 people working for you.'], (s) => s.crew.length > 15),
  a('bar', ['Unter der Matratze', 'Besitze 100.000 € Schwarzgeld.'], ['Under the Mattress', 'Own €100,000 in dirty money.'], (s) => s.dirtyCash >= 100000),
  a('sauber', ['Porentief rein', 'Besitze 100.000 € sauberes Geld.'], ['Squeaky Clean', 'Own €100,000 in clean money.'], (s) => s.cleanCash >= 100000),
  a('firma1', ['Gewerbeschein', 'Kaufe eine Firma.'], ['Trading Licence', 'Buy a business.'], (s) => s.fronts.length >= 1),
  a('firma4', ['Mittelstand', 'Besitze vier Firmen.'], ['Small and Medium Enterprise', 'Own four businesses.'], (s) => s.fronts.length >= 4),
  a('amt1', ['Der kleine Dienstweg', 'Ein Beamter steht auf deiner Gehaltsliste.'], ['Official Channels', 'Have one official on your payroll.'], (s) => Object.keys(s.officials).length >= 1),
  a('amt3', ['Amtshilfe', 'Drei Beamte stehen auf deiner Gehaltsliste.'], ['Administrative Assistance', 'Have three officials on your payroll.'], (s) => Object.keys(s.officials).length >= 3),
  a('autos', ['Parkplatzsorgen', 'Knacke zehn Autos.'], ['Nowhere to Park', 'Crack ten cars.'], (s) => s.stats.cars >= 10),
  a('story1', ['Zuhören', 'Schließe die Geschichte eines Kontakts ab.'], ['A Good Listener', 'Finish one contact\'s story.'], (s) => arcs(s, KONTAKTE) >= 1),
  a('story5', ['Man erzählt dir etwas', 'Schließe fünf Geschichten von Kontakten ab.'], ['People Tell You Things', 'Finish five contacts\' stories.'], (s) => arcs(s, KONTAKTE) >= 5),
  a('story9', ['Alle neun', 'Schließe die Geschichten aller neun Kontakte ab.'], ['All Nine', 'Finish all nine contacts\' stories.'], (s) => arcs(s, KONTAKTE) >= 9),
  a('bund', ['Ein längerer Tisch', 'Schließe in einer Rivalengeschichte ein Bündnis.'], ['A Longer Table', 'Make a pact in a rival\'s story.'], (s) => pact(s, 'bund')),
  a('besiegt', ['Eins gegen eins', 'Besiege jemanden, der einen Bezirk anführt.'], ['One on One', 'Beat a rival leader.'], (s) => pact(s, 'besiegt')),
  a('eingebunden', ['Übernahmeangebot', 'Binde eine Rivalengruppe in deine ein.'], ['Takeover Bid', 'Bring a rival group into yours.'], (s) => pact(s, 'eingebunden')),
  a('rivalen8', ['Acht Gesichter', 'Erlebe alle acht Rivalengeschichten bis zum Schluss.'], ['Eight Faces', 'See all eight rival stories through.'], (s) => arcs(s, RIVALEN) >= 8),
  a('quest1', ['Unter Kollegen', 'Hilf jemandem aus der Crew bei etwas Persönlichem.'], ['Between Colleagues', 'Help someone in your crew with something personal.'], (s) => quests(s) >= 1),
  a('quest6', ['Betriebsklima', 'Hilf sechs Leuten aus der Crew.'], ['Workplace Culture', 'Help six people in your crew.'], (s) => quests(s) >= 6),
  a('quest12', ['Wahlfamilie', 'Erledige alle zwölf persönlichen Aufträge.'], ['Chosen Family', 'Complete all twelve personal jobs.'], (s) => quests(s) >= 12),
  a('coup1', ['Rote Fäden', 'Schließe einen großen Coup ab.'], ['Red String', 'Pull off one big job.'], (s) => coups(s).some((r) => r.done)),
  a('coup5', ['Pinnwand voll', 'Schließe alle fünf großen Coups ab.'], ['Full Board', 'Pull off all five big jobs.'], (s) => coups(s).filter((r) => r.done).length >= 5),
  a('leise', ['Niemand war hier', 'Schließe einen Coup leise und ohne Alarm ab.'], ['Nobody Was Here', 'Pull off a job quietly, with no alarm.'], (s) => coups(s).some((r) => r.done && r.way === 'leise' && !r.alarm)),
  a('kameras', ['Toter Winkel', 'Schalte alle Kameras eines Bezirks aus.'], ['Blind Spot', 'Take out every camera in one district.'], (s, e) => DIST.some((d) => e.secrets.isClear(d))),
  a('sieg', ['Die Stadt regieren', '33 Kieze und die Senatsverwaltung.'], ['Rule the City', '33 neighbourhoods and the senate administration.'], (s) => s.victory),
  // verdeckt
  h('ende1', ['Jeder Schritt hallt', 'Ende: Herrschaft.'], ['Every Step Echoes', 'Ending: Dominion.'], (s) => s.story.flags.finale_ende === 'herrschaft' && arc(s, 'sieben_tage')),
  h('ende2', ['Schuhe abputzen', 'Ende: Friede.'], ['Wipe Your Feet', 'Ending: Peace.'], (s) => s.story.flags.finale_ende === 'friede' && arc(s, 'sieben_tage')),
  h('ende3', ['Diesel und Kaffee', 'Ende: Ausstieg.'], ['Diesel and Coffee', 'Ending: Way Out.'], (s) => s.story.flags.finale_ende === 'ausstieg' && arc(s, 'sieben_tage')),
  h('ende4', ['Ein bequemer Stuhl', 'Ende: Fall.'], ['A Comfortable Chair', 'Ending: Fall.'], (s) => s.story.flags.finale_ende === 'fall' && arc(s, 'sieben_tage')),
  h('ei1', ['Hast du das gesehen?', 'Entdecke ein Geheimnis der Stadt.'], ['Did You See That?', 'Discover one of the city\'s secrets.'], (s) => eggs(s) >= 1),
  h('ei15', ['Berlin bei Nacht und Nebel', 'Entdecke alle fünfzehn Geheimnisse.'], ['Everything Berlin Hides', 'Discover all fifteen secrets.'], (s) => eggs(s) >= 15),
  h('tapes', ['Seite B', 'Finde alle Mixtapes.'], ['Side B', 'Find every mixtape.'], (s) => Object.keys(s.secrets.tapes).length >= 12),
  h('spatz', ['Der ganze Spatz', 'Finde alle Aufkleber.'], ['The Whole Sparrow', 'Find every sticker.'], (s) => Object.keys(s.secrets.stickers).length >= 24),
  h('wieland', ['Sieben Cent', 'Hilf Herrn Wieland, wieder zu öffnen.'], ['Seven Cents', 'Help Herr Wieland reopen.'], (s) => s.story.flags.reimann_wieland === 'geholfen'),
  h('zwoelf', ['Nummer zwölf', 'Tu etwas, statt nur zuzusehen.'], ['Number Twelve', 'Do something instead of watching.'], (s) => s.story.flags.reimann_hilfe === 'geholfen'),
  h('karton', ['Bitte wieder zumachen', 'Lies deine eigene Akte und stell sie zurück.'], ['Please Close It Again', 'Read your own file and put it back.'], (s) => s.story.flags.finale_akte === 'gelesen'),
  h('stammgast', ['Stammgast', 'Werde fünfmal festgenommen.'], ['A Regular', 'Get arrested five times.'], (s) => s.stats.arrests >= 5),
  h('kuchen', ['Es war nur der Kuchen', 'Verdächtige jemanden zu Unrecht.'], ['It Was Only the Cake', 'Suspect someone who did nothing.'], (s) => s.crewLife.harmless >= 1),
  h('muster', ['Unberechenbar', 'Zerstöre ein Muster, das KK Reimann erkannt hat.'], ['Unpredictable', 'Break a pattern Detective Reimann had spotted.'], (s) => s.hunter.broken >= 1),
  h('null', ['Pfandflaschen', 'Besitze keinen einzigen Euro.'], ['Bottle Deposits', 'Own not a single euro.'], (s) => s.stats.missions >= 5 && s.dirtyCash < 1 && s.cleanCash < 1)
];
