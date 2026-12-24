// Fünfzehn Geheimnisse der Stadt: Name, Gerücht für die Akte, Nachsatz, sobald es gelüftet ist, und die Regeln.
// Ohne Grafik, damit Tests alles prüfen können. Das Geschehen steht in src/engine/eggs/ (nachgeladen).
// Orte: Straßennamen und Koordinaten aus der Karte, Kartendaten © OpenStreetMap-Mitwirkende (ODbL).
import { geoToWorld } from '../berlinMapGeo.js';

const at = (lat, lon) => geoToWorld(lat, lon);
export const between = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b);

// Der Spielmond ist schneller als der echte, die Gemüseschlacht häufiger als jährlich
export const isFullMoon = (day) => day % 8 === 4;
export const isVeggieDay = (day) => day % 12 === 6;
const nextDay = (day, test) => { let d = day; while (!test(d)) d++; return d; };
export const nextFullMoon = (day) => nextDay(day, isFullMoon);
export const nextVeggieDay = (day) => nextDay(day, isVeggieDay);

// Wann etwas passieren kann: c = { hour, day, weather }
export const WHEN = {
  rad: (c) => between(c.hour, 22, 4),
  zahlen: (c) => c.weather === 'gewitter',
  zug: (c) => c.weather === 'nebel',
  schwein: (c) => between(c.hour, 6, 20),
  doener: (c) => between(c.hour, 10, 2),
  katze: () => true,
  landebahn: (c) => between(c.hour, 0, 4),
  gemuese: (c) => isVeggieDay(c.day) && between(c.hour, 14, 18),
  kugel: (c) => c.weather === 'klar' && between(c.hour, 16, 18),
  rohrpost: () => true,
  geist: (c) => between(c.hour, 22, 4),
  see: (c) => isFullMoon(c.day) && between(c.hour, 20, 24),
  ampel: (c) => between(c.hour, 0, 3),
  laube: () => true,
  baer: () => true
};

// Eine Bude je Bezirk: [Bezirk, Breite, Länge, Straßen]
export const DOENER = [
  ['mitte', 52.52002, 13.41627, 'Jacobystraße / Alexanderstraße'],
  ['friedrichshain_kreuzberg', 52.49844, 13.41408, 'Skalitzer Straße / Wassertorplatz'],
  ['neukoelln', 52.47975, 13.44391, 'Geygerstraße / Sonnenallee'],
  ['charlottenburg_wilmersdorf', 52.50525, 13.33149, 'Joachimsthaler Straße / Kantstraße'],
  ['tempelhof_schoeneberg', 52.50046, 13.34984, 'Kleiststraße / Courbièrestraße'],
  ['pankow', 52.54133, 13.40822, 'Emilie-Mosse-Straße / Eberswalder Straße'],
  ['lichtenberg', 52.51604, 13.49514, 'Hubertusstraße / Rüdigerstraße'],
  ['reinickendorf', 52.59668, 13.35613, 'Senftenberger Ring / Wilhelmsruher Damm'],
  ['spandau', 52.53864, 13.20062, 'Altstädter Ring / Moritzstraße'],
  ['steglitz_zehlendorf', 52.46037, 13.32399, 'Ahornstraße / Schloßstraße'],
  ['treptow_koepenick', 52.44372, 13.57906, 'Müggelheimer Straße / Spitzerstraße'],
  ['marzahn_hellersdorf', 52.54246, 13.55040, 'Kiebitzgrund / Bruno-Baum-Straße']
].map(([district, lat, lon, near], i) => ({ i, district, near, ...at(lat, lon) }));

// Plätze der Katze rund um die Sonnenallee
export const CAT_SPOTS = [[52.48110, 13.44144], [52.48043, 13.43911], [52.48294, 13.44178], [52.48264, 13.43802], [52.47922, 13.44111], [52.48166, 13.44436]].map(([a, b]) => at(a, b));
export const CATS_NEEDED = 5;

// Wo sitzt sie? Wetter geht vor Uhrzeit
export function catSpot({ hour, weather }) {
  if (weather === 'regen' || weather === 'gewitter' || weather === 'schnee') return 0;   // trocken
  if (weather === 'nebel') return 1;
  if (between(hour, 21, 5)) return 2;
  if (between(hour, 5, 11)) return 3;
  return between(hour, 11, 16) ? 4 : 5;
}

// Die Statue: jeden Tag ein anderer der Schauplätze, ohne Wiederholung, bis alle dran waren
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export function bearIndex(day, seed, n) {
  let step = 29;
  while (gcd(step, n) !== 1) step++;
  return ((seed % n) + day * step) % n;
}
export const BEARS_NEEDED = 7;

export const SPOTS = {
  sender: { x: -10787, z: 1947 }, versteck: { x: -10916, z: 1025 },
  schwein: { x: -12549, z: 7938 }, feld: { x: 88, z: 4600 }, bruecke: { x: 3093, z: 1471.6 },
  turm: { x: 639.5, z: -648, y: 213 }, alex: at(52.5210, 13.4155), rohrpost: { x: -701, z: -1051 },
  tegel: { x: -8179, z: -8969 }, see: { x: 16360, z: 7597 }, ampel: { x: -747, z: -223 }
};

// Zahlensender: A ist 1, B ist 2 und so weiter
export const CODE = [...'KRANZALLEE'].map((c) => c.charCodeAt(0) - 64);

const egg = (id, name, rumor, after) => ({ id, name, rumor, after });
export const EGGS = [
  egg('rad', ['Das Rad im Wald', 'The wheel in the woods'],
    ['Im Plänterwald steht ein Riesenrad ohne Strom. Leute mit Schlafstörungen sagen, das stört das Rad nicht.', 'In Plänterwald there is a Ferris wheel with no power. People who can\'t sleep say the wheel doesn\'t mind.'],
    ['Einmal ganz herum, über der ganzen Stadt. Herr Quast hat nichts gesehen.', 'Once all the way round, above the whole city. Herr Quast saw nothing.']),
  egg('zahlen', ['Sender Neun', 'Station Nine'],
    ['Bei Gewitter spinnt am Teufelsberg das Autoradio. Jemand zählt. Das Alphabet hat übrigens 26 Buchstaben.', 'In a thunderstorm, car radios go funny around Teufelsberg. Somebody is counting. The alphabet has 26 letters, by the way.'],
    ['Die Zahlen waren eine Straße. Abgeholt hat die Kiste dreißig Jahre lang niemand.', 'The numbers were a street. For thirty years nobody picked up the box.']),
  egg('zug', ['Der letzte Zug', 'The last train'],
    ['An der alten Siemensbahn wird bei Nebel noch angesagt. Man soll öfter kommen, sagt einer, der öfter kommt.', 'On the old Siemensbahn they still make announcements in the fog. You have to come more than once, says a man who comes more than once.'],
    ['Er kam. Ein einziges Mal. Der Schaffner hat gegrüßt.', 'It came. Just once. The conductor nodded.']),
  egg('schwein', ['Die Taschendiebin', 'The pickpocket'],
    ['Am Schlachtensee klaut jemand Taschen, tagsüber und ohne Hose. Zeugen sprechen von Hauern.', 'Someone is stealing bags by Schlachtensee, in broad daylight and without trousers. Witnesses mention tusks.'],
    ['Zehlendorf ist jetzt etwas ruhiger. Oder etwas voller.', 'Zehlendorf is a little quieter now. Or a little fuller.']),
  egg('doener', ['Zwölf Meinungen', 'Twelve opinions'],
    ['In jedem Bezirk gibt es genau eine Bude, die den perfekten Döner macht. Sagen alle zwölf.', 'Every district has exactly one stand that makes the perfect doner. All twelve say so.'],
    ['Du hast alle zwölf gegessen. Eine Antwort gibt es nicht, aber Kondition.', 'You ate all twelve. There is no answer, but there is stamina.']),
  egg('katze', ['Die Katze vom Späti', 'The corner shop cat'],
    ['Rund um die Sonnenallee wohnt eine Katze ohne Adresse. Sie richtet sich nach Wetter und Uhrzeit, nicht nach dir.', 'Around Sonnenallee lives a cat with no address. She goes by the weather and the hour, not by you.'],
    ['Sie wohnt jetzt im Hinterzimmer. Eingeladen hat sie sich selbst.', 'She lives in the back room now. She invited herself.']),
  egg('landebahn', ['Licht auf dem Feld', 'Lights on the field'],
    ['Auf dem Tempelhofer Feld landet seit Jahren nichts mehr. Trotzdem zahlt nach Mitternacht jemand den Strom.', 'Nothing has landed on Tempelhofer Feld for years. Yet after midnight somebody is paying the electricity bill.'],
    ['Kein Kennzeichen, kein Funk, nur ein Fallschirm. Und du.', 'No markings, no radio, just a parachute. And you.']),
  egg('gemuese', ['Die Schlacht auf der Brücke', 'The battle on the bridge'],
    ['Auf der Oberbaumbrücke bewerfen sich zwei Nachbarbezirke einmal im Jahr mit Gemüse. Das nächste Jahr ist an Tag {veggie}, ab 14 Uhr.', 'Once a year two neighbouring districts pelt each other with vegetables on Oberbaumbrücke. Next year is on day {veggie}, from 2 pm.'],
    ['Du hast gewonnen. Worum es ging, weiß keiner mehr.', 'You won. Nobody remembers what it was about.']),
  egg('kugel', ['Der Fleck auf dem Alex', 'The spot on Alex'],
    ['Scheint am späten Nachmittag die Sonne, schickt die Kugel vom Fernsehturm ihr Licht auf den Alex. Es bleibt immer an derselben Stelle stehen.', 'When the late afternoon sun is out, the ball of the TV tower throws its light onto Alex. It always stops in the same place.'],
    ['Unter dem Pflaster lag eine Blechdose. Das Licht hat es die ganze Zeit gesagt.', 'There was a tin under the paving. The light had been saying so all along.']),
  egg('rohrpost', ['Fräulein Klinke', 'Miss Klinke'],
    ['Am Johannisplatz in Mitte hängt eine alte Büchse der Rohrpost. Sie ist seit Jahrzehnten tot. Manchmal ist sie warm.', 'On Johannisplatz in Mitte hangs an old pneumatic post canister. It has been dead for decades. Sometimes it is warm.'],
    ['Der letzte Brief ist angekommen. Die Büchse ist jetzt kalt.', 'The last letter has arrived. The canister is cold now.']),
  egg('geist', ['Es klopft', 'Knocking'],
    ['Beim Schloss Tegel spukt es, das steht sogar in alten Büchern. Wer nachts vorbeirennt, merkt nichts davon.', 'Tegel Palace is haunted, even old books say so. If you run past at night you won\'t notice a thing.'],
    ['Du bist stehen geblieben. Das hat lange keiner mehr gemacht.', 'You stood still. Nobody had done that for a long time.']),
  egg('see', ['Etwas im Müggelsee', 'Something in Müggelsee'],
    ['Am Nordufer des Müggelsees sitzt bei Vollmond ein Angler, der nicht angelt. Der nächste Vollmond ist an Tag {moon}.', 'On the north shore of Müggelsee an angler sits at full moon and does not fish. The next full moon is on day {moon}.'],
    ['Du hast es gesehen. Was, das weißt du bis heute nicht.', 'You saw it. What it was you still don\'t know.']),
  egg('ampel', ['Feierabend', 'Clocking off'],
    ['An der Friedrichstraße, Ecke Unter den Linden, war nach Mitternacht mal eine Ampel leer. Nicht aus. Leer.', 'At Friedrichstraße and Unter den Linden, a traffic light was once found empty after midnight. Not off. Empty.'],
    ['Er hat dir gezeigt, wie man in dieser Stadt über die Straße kommt.', 'He showed you how to cross a street in this city.']),
  egg('laube', ['Parzelle Null', 'Plot Zero'],
    ['In einer Kolonie an der Grenze zu Treptow brennt in der mittleren Laube immer Licht. Dort soll jemand die Stadt nachbauen.', 'In an allotment colony near the Treptow border the light in the middle hut never goes out. They say someone in there is rebuilding the city.'],
    ['Du warst da, wo alles anfing. Der Zwerg ist mitgekommen.', 'You have been where it all began. The gnome came along.']),
  egg('baer', ['Der Bär zieht um', 'The bear is moving'],
    ['Ein goldener Bär mit schlechter Laune steht jeden Tag woanders. Heute angeblich hier: {bear}. An die Nase fassen bringt Glück.', 'A golden bear in a bad mood stands somewhere new every day. Supposedly here today: {bear}. Rubbing his nose brings luck.'],
    ['Sieben Mal gefunden. Der kleine Bruder steht im Hinterzimmer.', 'Found seven times. His little brother stands in the back room.'])
];
