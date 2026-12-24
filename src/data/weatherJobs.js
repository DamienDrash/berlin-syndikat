import { tx } from './story/dsl.js';

// Aufträge, die es nur bei einem bestimmten Wetter, zu einer Uhrzeit oder an einem Wochentag gibt.
//   when   { weather: [...], hours: [von, bis], days: [1 = Montag … 7] }; endet das Fenster, ist der Auftrag weg
//   from   Kontakte, die ihn vergeben
// Besondere Schritte: hold.thunder (geht nur voran, wenn es donnert), deliver.melt (Fracht verdirbt von selbst),
// search.quiet (Fundstellen ohne Gespräch), race.legs (Strecke in der Nähe); ohne at liegt der Ort in der Nähe (dist)
const VAN = { type: 'van', color: '#8a8f94' };
const spots = (n) => Array.from({ length: n }, () => ({ key: true }));

export const WEATHER_JOBS = [
  { id: 'nebel_pakete', cat: 'deal', from: ['lena_grosshandel', 'kiosk_hassan'], when: { weather: ['nebel'] }, minTier: 1, name: ['Drei Pakete im Nebel', 'Three parcels in the fog'],
    desc: ['Jemand hat drei Pakete zu früh abgeworfen. Im Nebel sieht der Wachdienst kaum die eigene Hand.', 'Someone dropped three parcels too early. In this fog security can barely see its own hand.'],
    steps: [{ type: 'search', dist: [180, 340], radius: 24, guards: 2, spots: spots(3), text: ['Such die Pakete, ohne gesehen zu werden', 'Find the parcels without being seen'] }, { type: 'goto', dist: [220, 420], text: ['Bring die Pakete ins Lager', 'Take the parcels to the store'] }],
    reward: { dirty: 1500, respect: 10, inf: 6 } },
  { id: 'gewitter_bruch', cat: 'raub', from: ['ivo_waffen', 'kalle_tuer'], when: { weather: ['gewitter'] }, minTier: 1, name: ['Bruch bei Gewitter', 'Thunderstorm job'],
    desc: ['Die Alarmanlage reagiert auf Lärm. Nur nicht, wenn sowieso alles donnert.', 'The alarm reacts to noise. Except when the whole sky is making it.'],
    steps: [{ type: 'goto', dist: [150, 320], text: ['Zum Lieferanteneingang', 'Get to the delivery entrance'] }, { type: 'hold', secs: 9, thunder: true, text: ['Stemm die Tür auf', 'Force the door'] }, { type: 'hold', secs: 4, text: ['Pack ein, was glänzt', 'Pack whatever shines'] }, { type: 'goto', dist: [260, 480], wantedOnStart: 1, text: ['Weg hier, bevor der Regen aufhört', 'Get away before the rain stops'] }],
    reward: { dirty: 2600, respect: 16 } },
  { id: 'schnee_fracht', cat: 'fahren', from: ['mehmet_taxi', 'lena_grosshandel'], when: { weather: ['schnee'] }, minTier: 1, name: ['Schneetransport', 'Snow run'],
    desc: ['Glasware, Sommerreifen, geschlossene Schneedecke. Die Fahrer haben alle plötzlich Rücken.', 'Glassware, summer tyres, packed snow. The drivers all suddenly have bad backs.'],
    steps: [{ type: 'deliver', dist: [650, 1100], ride: VAN, fragile: 1.6, consume: true, cargo: ['Glasware', 'Glassware'], text: ['Bring die Glasware heil ans Ziel', 'Deliver the glassware in one piece'] }],
    reward: { dirty: 1700, clean: 300, respect: 9, xp: { fahren: 30 } } },
  { id: 'regen_rennen', cat: 'fahren', from: ['mehmet_taxi', 'dragan_hehler'], when: { weather: ['regen', 'gewitter'] }, minTier: 1, name: ['Regenrennen', 'Rain race'],
    desc: ['Bei Trockenheit kann das jeder. Zwei Fahrer warten schon, die Scheibenwischer auch.', 'Anyone can do it in the dry. Two drivers are waiting, wipers running.'],
    steps: [{ type: 'race', legs: 4, leg: [220, 420], ride: { type: 'sedan', color: '#3a659a' }, rivals: [{ who: 'pfeil', car: { type: 'hatch', color: '#f3f4f6' }, speed: 14 }, { who: 'bote', car: { type: 'sedan', color: '#d79a2c' }, speed: 12.5 }], text: ['Fahr zum Start', 'Drive to the start'] }],
    reward: { dirty: 1900, respect: 16, xp: { fahren: 40 } } },
  { id: 'morgengrauen', cat: 'deal', from: ['lena_grosshandel', 'anwalt_sommer'], when: { hours: [4, 7] }, minTier: 1, timeLimit: 240, name: ['Übergabe im Morgengrauen', 'Handover at dawn'],
    desc: ['Der Kunde kommt nur, solange die Laternen brennen. Danach ist er wieder ein anständiger Mensch.', 'The client only comes while the street lamps are on. After that they are respectable again.'],
    steps: [{ type: 'goto', dist: [160, 300], text: ['Hol den Koffer aus dem Schließfach', 'Get the case from the locker'] }, { type: 'goto', dist: [260, 460], text: ['Bring ihn zum Treffpunkt', 'Take it to the meeting point'] }, { type: 'hold', secs: 6, text: ['Warte. Nicht winken.', 'Wait. Don\'t wave.'] }, { type: 'goto', dist: [140, 260], text: ['Geh weg, als wäre nichts gewesen', 'Walk off as if nothing happened'] }],
    reward: { dirty: 1500, respect: 9, inf: 5 } },
  { id: 'sonntagsruhe', cat: 'raub', from: ['dragan_hehler', 'ivo_waffen'], when: { days: [7], hours: [9, 20] }, minTier: 1, name: ['Sonntagsruhe', 'Sunday quiet'],
    desc: ['Im Lager ist niemand außer drei Wachleuten. Und die ganze Straße hört, wenn etwas umfällt. Es ist Sonntag.', 'Nobody in the depot but three guards. And the whole street hears if anything falls over. It\'s Sunday.'],
    steps: [{ type: 'search', dist: [180, 340], radius: 26, guards: 3, spots: spots(4), text: ['Räum die Kisten leer, leise', 'Empty the crates, quietly'] }, { type: 'goto', dist: [200, 380], text: ['Bring alles weg, bevor der Tatort anfängt', 'Get it all away before the evening crime show'] }],
    reward: { dirty: 2300, respect: 14 } },
  { id: 'broetchen', cat: 'fahren', from: ['kiosk_hassan', 'mehmet_taxi'], when: { hours: [2, 6] }, minTier: 1, name: ['Brötchen vor sechs', 'Rolls before six'],
    desc: ['Der Bäcker hat verschlafen, zwei Läden warten. Ehrliche Arbeit, ausnahmsweise.', 'The baker overslept and two shops are waiting. Honest work, for once.'],
    steps: [{ type: 'deliver', dist: [350, 620], ride: { type: 'van', color: '#dfc594' }, melt: 0.35, fragile: 0.7, cargo: ['Ofenwarm', 'Oven-warm'], text: ['Erster Laden, solange sie warm sind', 'First shop, while they\'re warm'] }, { type: 'deliver', dist: [350, 620], ride: { type: 'van', color: '#dfc594' }, melt: 0.35, fragile: 0.7, consume: true, cargo: ['Ofenwarm', 'Oven-warm'], text: ['Zweiter Laden', 'Second shop'] }],
    reward: { clean: 900, respect: 5, inf: 7, xp: { fahren: 20 } } },
  { id: 'eis_fahrt', cat: 'fahren', from: ['kiosk_hassan', 'lena_grosshandel'], when: { weather: ['klar'], hours: [11, 18] }, minTier: 1, name: ['Eis gegen Sonne', 'Ice against sun'],
    desc: ['Die Kühlung ist kaputt, das Straßenfest wartet, die Sonne auch.', 'The cooler is broken, the street party is waiting, and so is the sun.'],
    steps: [{ type: 'deliver', dist: [600, 950], ride: { type: 'van', color: '#94bda8' }, melt: 1.1, fragile: 0.6, consume: true, cargo: ['Noch gefroren', 'Still frozen'], text: ['Bring das Eis hin, bevor es Suppe ist', 'Deliver the ice cream before it\'s soup'] }],
    reward: { clean: 1000, respect: 6, inf: 6, xp: { fahren: 25 } } },
  { id: 'nebel_wagen', cat: 'klau', from: ['dragan_hehler'], when: { weather: ['nebel'], hours: [0, 12] }, minTier: 1, name: ['Geisterwagen', 'Ghost car'],
    desc: ['Ein Auto, das im Nebel verschwindet, ist erst mittags gestohlen.', 'A car that vanishes in fog isn\'t stolen until noon.'],
    steps: [{ type: 'steal', vclass: 'any', text: ['Klau ein Auto ({vehicle} an einem Fahrzeug)', 'Steal a car ({vehicle} at a vehicle)'] }, { type: 'drive', dist: [400, 700], text: ['Fahr es in die Halle', 'Drive it to the hall'] }],
    reward: { dirty: 1900, respect: 10, xp: { knacken: 25 } } },
  { id: 'keller_pumpen', cat: 'training', from: ['kiosk_hassan', 'onkel_aziz', 'kalle_tuer'], when: { weather: ['regen', 'gewitter'] }, minTier: 1, timeLimit: 260, name: ['Der Keller läuft voll', 'The cellar is flooding'],
    desc: ['Drei Keller, eine Pumpe, und die alte Frau Lindner sitzt auf ihren Kartoffeln.', 'Three cellars, one pump, and old Frau Lindner is sitting on her potatoes.'],
    steps: [{ type: 'goto', dist: [90, 200], text: ['Zum ersten Keller', 'First cellar'] }, { type: 'hold', secs: 7, text: ['Pumpen', 'Pump'] }, { type: 'goto', dist: [90, 200], text: ['Zum zweiten Keller', 'Second cellar'] }, { type: 'hold', secs: 7, text: ['Pumpen', 'Pump'] }, { type: 'goto', dist: [90, 200], text: ['Zu den Kartoffeln', 'To the potatoes'] }, { type: 'hold', secs: 7, text: ['Kartoffeln retten', 'Save the potatoes'] }],
    reward: { clean: 350, respect: 8, inf: 14, rep: 10 } },
  { id: 'schnee_spuren', cat: 'gewalt', from: ['kalle_tuer', 'onkel_aziz'], when: { weather: ['schnee'] }, minTier: 1, name: ['Spuren im Schnee', 'Tracks in the snow'],
    desc: ['Die Kasse ist weg, aber es hat geschneit. Wer läuft, hinterlässt eine Unterschrift.', 'The till is gone, but it has been snowing. Whoever walks leaves a signature.'],
    steps: [{ type: 'search', dist: [120, 260], radius: 20, guards: 0, spots: spots(3), text: ['Folge den Fußspuren', 'Follow the footprints'] }, { type: 'fight', enemies: { count: 2, hp: 70, weapon: 'faust' }, text: ['Da sind sie. Mit nassen Schuhen.', 'There they are. With wet shoes.'] }, { type: 'goto', dist: [140, 280], text: ['Bring die Kasse zurück', 'Bring the till back'] }],
    reward: { dirty: 900, clean: 300, respect: 14, inf: 9, rep: 6 } },
  { id: 'berufsverkehr', cat: 'fahren', from: ['mehmet_taxi', 'anwalt_sommer'], when: { days: [1, 2, 3, 4, 5], hours: [7, 10] }, minTier: 1, timeLimit: 130, name: ['Termin um neun', 'The nine o\'clock appointment'],
    desc: ['Ein Mandant muss pünktlich vor Gericht sein. Mitten im Berufsverkehr. Er ist noch nicht einmal angezogen.', 'A client has to be in court on time. In rush hour. They\'re not even dressed yet.'],
    steps: [{ type: 'steal', vclass: 'any', text: ['Besorg dir ein Auto ({vehicle} an einem Fahrzeug)', 'Get yourself a car ({vehicle} at a vehicle)'] }, { type: 'drive', dist: [120, 260], text: ['Hol den Mandanten ab', 'Pick up the client'] }, { type: 'drive', dist: [450, 750], text: ['Zum Gericht, bevor die Tür zugeht', 'To the court before the door closes'] }],
    reward: { clean: 1100, respect: 8, xp: { fahren: 30 } } }
];

WEATHER_JOBS.forEach((m) => {
  m.name = tx(m.name); m.desc = tx(m.desc);
  m.steps.forEach((s) => { s.text = tx(s.text); });
});

const WD = [['Mo', 'Mon'], ['Di', 'Tue'], ['Mi', 'Wed'], ['Do', 'Thu'], ['Fr', 'Fri'], ['Sa', 'Sat'], ['So', 'Sun']];
const WET = { nebel: ['bei Nebel', 'in fog'], gewitter: ['bei Gewitter', 'in a storm'], schnee: ['bei Schnee', 'in snow'], regen: ['bei Regen', 'in rain'], klar: ['bei Sonne', 'in sunshine'] };

export const weekday = (day) => ((day - 1) % 7) + 1;      // Tag 1 ist ein Montag

// Gilt das Fenster? now: { weather, hour, day }
export function openNow(when, now) {
  if (!when) return true;
  if (when.weather && !when.weather.includes(now.weather)) return false;
  if (when.days && !when.days.includes(weekday(now.day))) return false;
  if (when.hours) { const [a, b] = when.hours, h = now.hour; if (a < b ? h < a || h >= b : h < a && h >= b) return false; }
  return true;
}

export function whenText(when) {
  const out = [];
  if (when.weather) out.push(tx(WET[when.weather[0]]));
  if (when.days) out.push(when.days.length > 2 ? `${tx(WD[when.days[0] - 1])}–${tx(WD[when.days[when.days.length - 1] - 1])}` : when.days.map((d) => tx(WD[d - 1])).join(', '));
  if (when.hours) out.push(`${when.hours[0]}–${when.hours[1]} ${tx(['Uhr', 'h'])}`);
  return out.join(', ');
}
