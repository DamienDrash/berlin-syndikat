// Nachrichten: Radio (r) und Zeitung (z: Schlagzeile und Unterzeile) zu Taten des Spielers, dazu Füllmeldungen,
// Werbung erfundener Firmen und Hinweise zum Schwarzmarkt. Platzhalter: {ort} Bezirk oder Kiez, {n} Zahl, {was} Ware.
export const NEWS = {
  raub: {
    r: [['{ort}: Nach einem Überfall sucht die Polizei Zeugen. Bisher haben sich elf gemeldet, mit elf Beschreibungen.', '{ort}: police are looking for witnesses to a robbery. Eleven have come forward so far, with eleven descriptions.'],
      ['Überfall in {ort}. Verletzt wurde niemand, sagt die Polizei, außer dem Stolz der Alarmanlage.', 'Robbery in {ort}. No one was hurt, police say, apart from the pride of the alarm system.']],
    z: [[['Beute weg, Täter weg, Kaffee kalt', 'Loot gone, robbers gone, coffee cold'], ['Der Überfall in {ort} dauerte kürzer als das Protokoll danach.', 'The robbery in {ort} was over sooner than the paperwork.']],
      [['Überfall in {ort}', 'Robbery in {ort}'], ['Die Ermittler sprechen von Leuten, die wussten, was sie tun. Es klang fast anerkennend.', 'Investigators speak of people who knew what they were doing. It sounded almost respectful.']]]
  },
  gewalt: {
    r: [['In {ort} gab es eine Schlägerei. Die Beteiligten sagen, sie seien alle gleichzeitig gestolpert.', 'There was a brawl in {ort}. Those involved say they all tripped at the same time.'],
      ['{ort}: Zwei Gruppen klärten auf offener Straße eine Meinungsverschiedenheit. Die Polizei kam zur Zusammenfassung.', '{ort}: two groups settled a difference of opinion in the street. Police arrived for the summary.']],
    z: [[['Fäuste in {ort}', 'Fists in {ort}'], ['Anwohner klagen über Lärm und loben die Kürze.', 'Residents complain about the noise and praise the brevity.']]]
  },
  deal: {
    r: [['Aus {ort} melden Anwohner regen Betrieb an einer Ecke, an der es nichts zu kaufen gibt.', 'Residents of {ort} report brisk business on a corner where there is nothing to buy.']],
    z: [[['Die Ecke, an der es nichts gibt', 'The corner that sells nothing'], ['Und doch stehen in {ort} abends alle Schlange.', 'And yet in {ort} people queue there every evening.']]]
  },
  klau: {
    r: [['Autobesitzer in {ort} werden gebeten, abzuschließen. Autobesitzer ohne Auto wissen es schon.', 'Car owners in {ort} are asked to lock up. Car owners without a car already know.']],
    z: [[['Parkplatz frei in {ort}', 'Parking space free in {ort}'], ['Leider unfreiwillig. Es ist nicht der erste in dieser Woche.', 'Not by choice, unfortunately. It isn\'t the first this week.']]]
  },
  fahren: {
    r: [['In {ort} wurde ein Wagen mit bemerkenswerter Geschwindigkeit gesehen. Mehr hat niemand gesehen, er war zu schnell.', 'A car was seen in {ort} at remarkable speed. Nobody saw any more than that; it was too fast.']],
    z: [[['Geblitzt, aber unscharf', 'Caught on camera, but blurred'], ['Die Behörde zeigt ein Foto aus {ort}. Es könnte auch ein Regenschirm sein.', 'The authorities present a photo from {ort}. It could also be an umbrella.']]]
  },
  kiez: {
    r: [['In {ort} haben die Läden offenbar einen neuen Ansprechpartner. Die Handelskammer weiß von nichts.', 'Shops in {ort} appear to have a new point of contact. The chamber of commerce knows nothing about it.']],
    z: [[['{ort} grüßt jetzt anders', '{ort} says hello differently now'], ['Wer dort das Sagen hat, sagt keiner. Alle nicken in dieselbe Richtung.', 'No one says who is in charge there. Everyone nods in the same direction.']]]
  },
  razzia: {
    r: [['Großeinsatz in {ort}: Mehrere Räume wurden durchsucht, eine Tür wird noch gesucht.', 'Major police operation in {ort}: several premises were searched, one door is still missing.']],
    z: [[['Razzia in {ort}', 'Raid in {ort}'], ['Vierzig Beamte, neun Kisten, ein Papagei. Der Papagei schweigt.', 'Forty officers, nine boxes, one parrot. The parrot isn\'t talking.']]]
  },
  haft: {
    r: [['Die Polizei meldet eine Festnahme in {ort}. Der Anwalt war schneller da als der Dolmetscher, den niemand brauchte.', 'Police report an arrest in {ort}. The lawyer got there before the interpreter, whom nobody needed.']],
    z: [[['Festnahme mit Ansage', 'An arrest foretold'], ['In {ort} klickten die Handschellen. Man rechnet mit einem kurzen Aufenthalt.', 'Handcuffs clicked in {ort}. A short stay is expected.']]]
  },
  jagd: {
    r: [['Achtung, Autofahrer: In {ort} ist die Polizei mit sehr viel Blaulicht unterwegs. Bitte rechts ranfahren, außer Sie sind gemeint.', 'Attention, drivers: police are out in force in {ort}. Please pull over, unless you are the one they mean.']],
    z: [[['Blaulicht bis in die Nacht', 'Blue lights into the night'], ['Verfolgungsjagd in {ort}: vier Streifenwagen, ein Hubschrauber, kein Ergebnis.', 'Car chase in {ort}: four patrol cars, one helicopter, no result.']]]
  },
  kamera: {
    r: [['In {ort} ist eine Überwachungskamera ausgefallen. Aufnahmen vom Ausfall gibt es naturgemäß nicht.', 'A surveillance camera in {ort} has failed. By its nature, there is no footage of the failure.']],
    z: [[['Die Kamera sah nichts kommen', 'The camera never saw it coming'], ['Schon wieder ein blinder Mast in {ort}. Datenschützer haben ein Alibi.', 'Another blind pole in {ort}. The privacy campaigners have an alibi.']]]
  },
  geschichte: {
    r: [['Und in {ort} hat heute jemand jemandem geholfen, oder umgekehrt. Genaueres will keiner sagen.', 'And in {ort} somebody helped somebody today, or the other way round. No one will say more than that.']],
    z: [[['Man redet in {ort}', 'People are talking in {ort}'], ['Worüber, steht hier nicht. Die Redaktion wurde freundlich gebeten.', 'About what, we can\'t print. The editors were asked nicely.']]]
  },
  ko: {
    r: [['Die Notaufnahme in {ort} meldet einen Patienten, der sich an nichts erinnert, vor allem nicht an Namen.', 'Casualty in {ort} reports a patient who remembers nothing, names least of all.']],
    z: [[['Patient ohne Erinnerung', 'Patient without a memory'], ['Er wurde in {ort} gefunden und ging, bevor das Frühstück kam.', 'He was found in {ort} and left before breakfast.']]]
  },
  begegnung: {
    r: [['Kurioses aus {ort}: Auf der Straße kam es zu einer kleinen Szene. Unser Reporter hat geklatscht.', 'An oddity from {ort}: a little scene unfolded in the street. Our reporter applauded.']],
    z: [[['Szene auf offener Straße', 'A scene in the street'], ['In {ort} blieb gestern sogar der Bus stehen, um zuzusehen.', 'In {ort} yesterday, even the bus stopped to watch.']]]
  }
};

// Wenn sonst nichts war
export const FILLER = {
  r: [
    ['Der Senat prüft, ob die Prüfung der Baustellen geprüft werden muss.', 'The Senate is examining whether the examination of the roadworks needs examining.'],
    ['Im Tierpark ist ein Pfau ausgebrochen. Er wurde zuletzt in einer Sparkassenschlange gesehen, ganz ruhig.', 'A peacock has escaped from the animal park. It was last seen queuing at a bank, perfectly calm.'],
    ['Die Bäder öffnen später. Wann, steht am Bad.', 'The swimming pools will open late. How late is posted at the pool.'],
    ['Ein Mann aus Lankwitz hat seinen Schlüssel nach neun Jahren wiedergefunden. Die Tür gibt es nicht mehr.', 'A man from Lankwitz has found his key after nine years. The door no longer exists.'],
    ['Die Rolltreppe am Hermannplatz läuft wieder. Die am Alexanderplatz hat davon gehört.', 'The escalator at Hermannplatz is running again. The one at Alexanderplatz has heard about it.'],
    ['Auf der Spree treibt ein Klavier. Eigentümer werden gebeten, es zu stimmen.', 'A piano is drifting down the Spree. The owner is kindly asked to tune it.']
  ],
  z: [
    [['Sommerloch in der Kantstraße gestopft', 'Silly-season pothole on Kantstrasse filled'], ['Es war tiefer als gedacht und enthielt ein Fahrrad.', 'It was deeper than expected and contained a bicycle.']],
    [['Bezirksamt findet Formular', 'District office finds form'], ['Gesucht wurde es seit 2009. Es ist nicht mehr gültig.', 'It had been missing since 2009. It is no longer valid.']],
    [['Taube fährt U8 bis zur Endstation', 'Pigeon rides U8 to the end of the line'], ['Fahrgäste loben ihr Benehmen.', 'Passengers praise its manners.']],
    [['Streit um eine Parkbank beigelegt', 'Dispute over a park bench settled'], ['Beide Seiten sitzen jetzt auf ihr und schweigen.', 'Both sides now sit on it in silence.']],
    [['Neue Buslinie hält überall außer hier', 'New bus route stops everywhere but here'], ['Anwohner winken trotzdem.', 'Residents wave anyway.']],
    [['Kältester Kaffee der Stadt gekürt', 'City\'s coldest coffee crowned'], ['Der Preisträger will nächstes Jahr noch später servieren.', 'The winner intends to serve even later next year.']]
  ]
};

export const WEATHER_NEWS = {
  klar: [['Heute bleibt es klar. Genießen Sie es unauffällig.', 'It will stay clear today. Enjoy it discreetly.']],
  regen: [['Regen, und zwar von oben. Wer fährt, bremst bitte früher.', 'Rain, coming from above. If you\'re driving, please brake sooner.']],
  gewitter: [['Gewitter über der Stadt. Bäume meiden, Balkone auch.', 'Thunderstorms over the city. Avoid trees, and balconies too.']],
  nebel: [['Nebel. Die Sicht reicht bis zum eigenen Vordermann, manchmal nicht mal das.', 'Fog. You can see as far as the car in front, and sometimes not even that.']],
  schnee: [['Schnee. Der Räumdienst ist überrascht, wie jedes Jahr.', 'Snow. The road crews are surprised, as they are every year.']],
  bewoelkt: [['Bedeckt. Es könnte schlimmer sein, und vermutlich wird es das.', 'Overcast. It could be worse, and it probably will be.']]
};

export const TRAFFIC = {
  stau: [['Verkehr: Auf {strasse} geht es nur stockend voran. {n} Wagen stehen, die Hälfte hupt.', 'Traffic: slow going on {strasse}. {n} vehicles at a standstill, half of them honking.'],
    ['Verkehr: Stau auf {strasse}. Wer Zeit hat, bringt Kaffee mit.', 'Traffic: jam on {strasse}. If you have time, bring coffee.']],
  frei: [['Verkehr: Keine Staus. Wir haben zweimal nachgesehen.', 'Traffic: no jams. We checked twice.']]
};

export const ADS = [
  ['Matratzen Morpheus. Liegen Sie richtig. Vier Filialen, alle nebeneinander.', 'Morpheus Mattresses. Take it lying down. Four branches, all next to each other.'],
  ['Schlüsseldienst Sesam. Wir kommen rein. Auch wenn Sie noch drin sind.', 'Sesame Locksmiths. We\'ll get in. Even if you\'re still inside.'],
  ['Umzüge Leichtfuß. Ihr Klavier, unser Rücken.', 'Lightfoot Removals. Your piano, our backs.'],
  ['Fahrschule Bordstein. Durchgefallen wird bei uns nur einmal pro Woche.', 'Kerbside Driving School. With us you only fail once a week.'],
  ['Café Untertasse. Der Kuchen ist von gestern, aber gestern war gut.', 'Saucer Café. The cake is from yesterday, but yesterday was a good day.'],
  ['Zahnarztpraxis Dr. Plomb. Es tut nur uns leid.', 'Dr Plomb, dentist. We feel it more than you do.'],
  ['Reinigung Weiße Weste. Wir fragen nicht, wir waschen.', 'Clean Slate Laundry. We don\'t ask, we wash.'],
  ['Versicherung Halbkasko. Wir zahlen gern. Nur eben nicht alles.', 'Halfway Insurance. We love to pay. Just not all of it.'],
  ['Baumarkt Krumme Schraube. Sonntags geschlossen, montags ratlos.', 'Bent Screw Hardware. Closed on Sundays, clueless on Mondays.'],
  ['Partnervermittlung Zweisam. Drei Ehen seit 1998, zwei davon mit uns.', 'Twosome Matchmaking. Three marriages since 1998, two of them to us.']
];

// Schwarzmarkt: allgemein bezeichnete Ware. base = Preis je Stück in Euro
export const GOODS = [
  { id: 'ware', name: ['Ware', 'Product'], base: 90 },
  { id: 'kippen', name: ['Unverzollte Zigaretten', 'Untaxed cigarettes'], base: 40 },
  { id: 'technik', name: ['Gebrauchte Technik', 'Second-hand electronics'], base: 150 }
];

// Ereignisse, die Preise bewegen: mult je Ware, days Dauer; mit Bezirk ({ort}), wenn local
export const SHOCKS = [
  { id: 'zoll', good: 'kippen', mult: 1.55, days: 3, t: ['Der Zoll hat am Hafen einen Lastwagen voller Zigaretten geöffnet. In der ganzen Stadt werden sie knapp.', 'Customs opened a lorry full of cigarettes at the port. They are getting scarce all over town.'] },
  { id: 'schwemme', good: 'kippen', mult: 0.6, days: 2, local: true, t: ['In {ort} raucht plötzlich jeder dieselbe Sorte. Wer verkauft, verkauft billig.', 'Everybody in {ort} is suddenly smoking the same brand. Anyone selling is selling cheap.'] },
  { id: 'festival', good: 'ware', mult: 1.6, days: 2, local: true, t: ['Drei Tage Musik in {ort}. Die Nachbarn suchen Ohrstöpsel, die Gäste etwas anderes.', 'Three days of music in {ort}. The neighbours are looking for earplugs, the guests for something else.'] },
  { id: 'kontrollen', good: 'ware', mult: 1.4, days: 3, t: ['Mehr Kontrollen auf den Zufahrten. Was knapp ist, wird teuer, sagt ein Händler, der nicht genannt werden will.', 'More checks on the roads into town. What is scarce gets dear, says a trader who prefers not to be named.'] },
  { id: 'fund', good: 'ware', mult: 0.65, days: 2, local: true, t: ['Spaziergänger fanden in {ort} eine Tasche. Die Polizei war erst die Dritte vor Ort.', 'Walkers found a bag in {ort}. The police were only third on the scene.'] },
  { id: 'messe', good: 'technik', mult: 1.5, days: 3, local: true, t: ['Eine Messe in {ort} sucht dringend Ladegeräte, Bildschirme und Leute, die keine Fragen stellen.', 'A trade fair in {ort} urgently needs chargers, screens and people who don\'t ask questions.'] },
  { id: 'lager', good: 'technik', mult: 0.6, days: 3, local: true, t: ['Ein Lager in {ort} wurde über Nacht leerer. Heute gibt es dort an jeder Ecke Fernseher.', 'A warehouse in {ort} got emptier overnight. Today there are televisions on every corner there.'] },
  { id: 'schule', good: 'technik', mult: 1.35, days: 2, t: ['Schulbeginn. Alle brauchen Geräte, keiner hat welche.', 'Back to school. Everyone needs devices, no one has any.'] }
];
