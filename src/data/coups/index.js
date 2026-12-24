import { says, ERZ, opt, ask } from '../story/dsl.js';
import { HEAD, WEAR, CARRY } from '../../engine/iso/figureStyle.js';

// Fünf große Coups, je Stufe einer. Ablauf: ausspähen (marks), planen (ways, Crew, Wagen, Uhrzeit), durchführen (steps), Nachspiel.
// Schauplätze, Firmen und Leute sind erfunden. Regeln und Rechenwege stehen in engine/coup/book.js.

const person = (de, en, skin, hair, top, style, face = {}, accent = top) => ({
  name: [de, en], look: { skin, hair, top, pants: '#2f3038', shoes: '#1f1410', accent, style },
  face: { skin, hair, shirt: top, beard: false, shades: false, scar: false, ...face }
});
export const COUP_CAST = {
  nele: person('Nele', 'Nele', '#e0b08a', '#984231', '#3f5829', [HEAD.DUTT, WEAR.KAPUZE, CARRY.RUCKSACK]),
  wachmann: person('Wachmann', 'Guard', '#d79a6c', '#2f1e16', '#2e3049', [HEAD.KAPPE, WEAR.STREIFEN, CARRY.NICHTS], {}, '#d9922c'),
  pfoertner: person('Pförtner', 'Doorman', '#f0c39a', '#887b6d', '#243f6b', [HEAD.GLATZE, WEAR.JACKE, CARRY.NICHTS], { alt: true, brille: true }),
  zollfrau: person('Zollbeamtin', 'Customs officer', '#c68e5f', '#1f1410', '#3f5829', [HEAD.DUTT, WEAR.JACKE, CARRY.TASCHE]),
  auktionator: person('Auktionator', 'Auctioneer', '#f0c39a', '#c0b29d', '#1f2033', [HEAD.KURZ, WEAR.MANTEL, CARRY.NICHTS], { brille: true, alt: true }, '#8c1f1d')
};

const N = says('nele'), K = says('kalle'), D = says('dragan'), M = says('mehmet'), L = says('lena'), S = says('sommerfeld'), W = says('wachmann'), P = says('pfoertner'), Z = says('zollfrau'), A = says('auktionator');

// Wege und was man dafür ausgespäht haben muss
export const WAYS = {
  leise: { name: ['Leise', 'Quiet'], needs: ['kameras', 'ausgang'], desc: ['Niemand sieht euch, niemand hört euch. Werkzeug statt Waffen.', 'Nobody sees you, nobody hears you. Tools, not weapons.'] },
  laut: { name: ['Laut', 'Loud'], needs: ['wachen'], desc: ['Tür auf, rein, raus. Die Uhr läuft ab der ersten Sekunde.', 'Door open, in, out. The clock runs from the first second.'] },
  getarnt: { name: ['Getarnt', 'In disguise'], needs: ['schicht', 'ziel'], desc: ['Ihr gehört dazu, solange niemand genauer hinsieht. Zugang nur für Personal ist trotzdem tabu.', 'You belong here as long as nobody looks twice. Staff-only areas are still off limits.'] }
};
// Was ein Fund bringt (für die Pinnwand)
export const MARK_HELP = {
  wachen: ['Du siehst die Runden der Wachen am Boden.', 'You can see the guards\' rounds on the floor.'],
  kameras: ['Du kennst die toten Winkel: Kameras sehen schmaler.', 'You know the blind spots: cameras see less.'],
  ausgang: ['Zweiter Ausgang: ein Fahndungsstern weniger.', 'Second exit: one wanted star less.'],
  schicht: ['Schichtwechsel: eine Wache weniger je Raum.', 'Change of shift: one guard fewer per room.'],
  ziel: ['Du weißt, was wo liegt: Handgriffe gehen schneller.', 'You know what is where: everything takes less time.']
};
export const TIMES = [
  { id: 'tag', hour: 13, name: ['Mittags, 13 Uhr', 'Midday, 1 pm'], desc: ['Mehr Publikum, wache Wachen.', 'More people, guards wide awake.'] },
  { id: 'abend', hour: 20, name: ['Abends, 20 Uhr', 'Evening, 8 pm'], desc: ['Schichtwechsel, müde Gesichter.', 'Change of shift, tired faces.'] },
  { id: 'nacht', hour: 2, name: ['Nachts, 2 Uhr', 'Night, 2 am'], desc: ['Dunkel. Wer dann noch da ist, gehört dazu.', 'Dark. Whoever is still around belongs there.'] }
];
export const CARS = [
  { id: 'kombi', type: 'sedan', color: '#6c6157', cost: 0, load: 1, name: ['Alter Kombi', 'Old estate'], desc: ['Fällt niemandem auf. Auch dir nicht, auf dem Parkplatz.', 'Nobody notices it. Not even you, in a car park.'] },
  { id: 'flitzer', type: 'hatch', color: '#984231', cost: 900, load: 0.95, quick: true, name: ['Frisierter Kleinwagen', 'Tuned hatchback'], desc: ['Weg, bevor jemand das Kennzeichen lesen kann.', 'Gone before anyone can read the plate.'] },
  { id: 'transporter', type: 'van', color: '#8a8f94', cost: 600, load: 1.18, name: ['Transporter', 'Van'], desc: ['Viel Platz, wenig Eile. Bringt mehr Beute weg.', 'Plenty of room, not much hurry. Carries more loot.'] }
];

const raid = (rooms, de, en) => ({ type: 'raid', rooms, text: [de, en] });
const go = (at, de, en, x = {}) => ({ type: 'goto', at, text: [de, en], ...x });
const drive = (at, de, en, x = {}) => ({ type: 'drive', at, text: [de, en], ...x });
const hold = (secs, de, en, x = {}) => ({ type: 'hold', secs, text: [de, en], ...x });
const talk = (lines, de, en, x = {}) => ({ type: 'talk', lines, text: [de, en], ...x });
const mark = (id, name, note, hours = null) => ({ id, name, note, hours });

export const COUPS = [
  {
    id: 'wettbuero', tier: 1, at: 'coup_kutschi', host: 'kalle', partner: 'nele', loot: 5200, respect: 40, heat: 5, district: 'reinickendorf', rooms: ['wettbuero'],
    name: ['Wettbüro am Kutschi', 'Betting shop at Kutschi'],
    call: ['Kalle: „Wettbüro am Kutschi. Der Tresor ist älter als ich. Komm an die Pinnwand im Hinterzimmer.“', 'Kalle: "Betting shop at Kutschi. The safe is older than me. Come to the board in the back room."'],
    brief: ['Ein kleiner Laden, ein alter Tresor, ein Hund, der nur auf dem Schild vorkommt. Genau richtig zum Üben, zu zweit.', 'A small shop, an old safe, a dog that only exists on the sign. Just right for practice, and for two.'],
    marks: [
      mark('wachen', ['Türsteher', 'Doormen'], ['Zwei Mann. Einer schaut Pferderennen, der andere schaut ihm dabei zu.', 'Two men. One watches the races, the other watches him.']),
      mark('kameras', ['Kameras', 'Cameras'], ['Drei Kameras, eine davon aus Pappe. Die echte über dem Tresen schwenkt langsam.', 'Three cameras, one of them cardboard. The real one above the counter pans slowly.']),
      mark('ausgang', ['Hinterhof', 'Back yard'], ['Die Hoftür klemmt. Von innen reicht ein Tritt.', 'The yard door sticks. From the inside one kick will do.']),
      mark('schicht', ['Schichtwechsel', 'Change of shift'], ['Um acht Uhr abends ist zehn Minuten lang niemand zuständig. Das steht sogar am Aushang.', 'At eight in the evening nobody is in charge for ten minutes. There\'s even a notice about it.'], [18, 23]),
      mark('ziel', ['Tresorraum', 'Back office'], ['Der Tresor steht im Büro hinter dem Vorhang. Die Kombination hat jemand mit Bleistift an die Wand geschrieben. Und durchgestrichen.', 'The safe is in the office behind the curtain. Someone pencilled the combination on the wall. And crossed it out.'])
    ],
    twist: {
      after: 1, lines: [N('Du. Da sitzt noch einer. Schläft auf den Wettscheinen.', 'Hey. There\'s someone here. Asleep on the betting slips.'),
        ask(opt('Schlafen lassen, leiser machen', 'Let them sleep, keep it down', [N('Gut. Er lächelt sogar.', 'Good. They\'re even smiling.')], { fx: { heist: 'vorsicht' } }),
          opt('Wecken und nach Hause schicken', 'Wake them and send them home', [says('herr_brandt')('Ist das Rennen schon vorbei? Hab ich gewonnen?', 'Is the race over? Did I win?'), ERZ('Er nimmt seinen Hut und geht. An der Tür dreht sich jemand um.', 'They take their hat and leave. By the door somebody turns round.')], { fx: { heist: 'wache', respect: 4 } }))]
    },
    ways: {
      leise: () => [go('coup_kutschi', 'Fahr zum Kurt-Schumacher-Platz', 'Get to Kurt-Schumacher-Platz'), talk([N('Hof ist frei. Wenn ich huste, hast du was falsch gemacht.', 'Yard\'s clear. If I cough, you\'ve done something wrong.')], 'Triff Nele am Hoftor', 'Meet Nele at the yard gate', { who: 'nele', at: 'coup_kutschi' }), raid(['wettbuero'], 'Zum Tresor, ohne gesehen zu werden', 'Get to the safe unseen')],
      laut: () => [go('coup_kutschi', 'Fahr zum Kurt-Schumacher-Platz', 'Get to Kurt-Schumacher-Platz'), talk([N('Vordertür also. Klassisch. Ich zähl bis drei und geh bei zwei.', 'Front door, then. Classic. I\'ll count to three and go on two.')], 'Triff Nele vor dem Laden', 'Meet Nele outside the shop', { who: 'nele', at: 'coup_kutschi' }), raid(['wettbuero'], 'Rein, Tresor auf, raus', 'In, open the safe, out')],
      getarnt: () => [go('coup_kutschi', 'Fahr zum Kurt-Schumacher-Platz', 'Get to Kurt-Schumacher-Platz'), talk([N('Automatenwartung. Ich hab uns Westen besorgt. Deine hat einen Fleck, der überzeugt.', 'Machine maintenance. I got us vests. Yours has a stain, very convincing.')], 'Triff Nele vor dem Laden', 'Meet Nele outside the shop', { who: 'nele', at: 'coup_kutschi' }), raid(['wettbuero'], 'Warte die Automaten. Und den Tresor.', 'Service the machines. And the safe.')]
    },
    after: { gut: [K('Sauber. Der Laden hat heute wieder auf. Sie nehmen jetzt Wetten an, wer es war.', 'Clean. The shop\'s open again today. They\'re taking bets on who it was.')], alarm: [K('Man hat euch bis Tegel gehört. Aber Geld ist Geld.', 'They heard you all the way to Tegel. But money is money.')], schlecht: [K('Hak es ab. Der Tresor steht da noch dreißig Jahre.', 'Let it go. That safe will be there for another thirty years.')] },
    press: { gut: [['Wettbüro leer, Wächter ratlos', 'Betting shop empty, guards baffled'], ['Der Tresor am Kurt-Schumacher-Platz war offen und aufgeräumt. Jemand hat sogar gefegt.', 'The safe at Kurt-Schumacher-Platz stood open and tidy. Someone had even swept up.']], alarm: [['Lärm am Kutschi', 'Racket at Kutschi'], ['Nachbarn dachten an eine Hochzeit. Es war ein Überfall.', 'Neighbours thought it was a wedding. It was a robbery.']] }
  },
  {
    id: 'pfandhaus', tier: 2, at: 'moabit', host: 'dragan', partner: 'nele', loot: 17500, respect: 90, heat: 8, district: 'mitte', rooms: ['keller', 'pfandladen'],
    name: ['Pfandhaus in Moabit', 'Pawnshop in Moabit'],
    call: ['Dragan: „Das Pfandhaus in der Turmstraße hat eine Tür aus Stahl. Und einen Nachbarkeller mit einer Wand aus Hoffnung.“', 'Dragan: "The pawnshop on Turmstraße has a steel door. And the cellar next door has a wall made of hope."'],
    brief: ['Von vorn kommt niemand rein. Vom Keller des Nachbarhauses aus trennt euch nur eine Reihe alter Ziegel vom Lager.', 'Nobody gets in from the front. From the cellar next door only one course of old bricks separates you from the store.'],
    marks: [
      mark('wachen', ['Wachdienst', 'Security round'], ['Drei Leute, feste Runden. Der Große bleibt immer am Aquarium stehen.', 'Three people, fixed rounds. The big one always stops at the fish tank.']),
      mark('kameras', ['Kameras im Schaufenster', 'Cameras in the window'], ['Der Bildschirm steht so, dass man ihn von draußen mitlesen kann. Danke.', 'The monitor faces the street, so you can watch along. Thanks.']),
      mark('ausgang', ['Kohlenrutsche', 'Coal chute'], ['Vom Keller führt eine Rutsche in den Hof. Bequem ist sie nicht.', 'A chute leads from the cellar to the yard. Comfortable it is not.']),
      mark('schicht', ['Übergabe', 'Handover'], ['Abends übergeben sie sich gegenseitig den Schlüssel. Und danach die Kaffeemaschine. Das dauert.', 'In the evening they hand over the keys. And then the coffee machine. That takes a while.'], [17, 24]),
      mark('ziel', ['Nachbarhaus', 'The house next door'], ['Der Hausmeister zeigt dir den Keller. Er sucht seit Jahren jemanden, der sich dafür interessiert.', 'The caretaker shows you the cellar. They\'ve been looking for someone who cares about it for years.'])
    ],
    twist: {
      after: 2, lines: [N('Halt. Hinter dem Regal ist noch ein Fach. Da liegt ein Geigenkasten, mit Namen dran. Den hat jemand versetzt, der spielen muss.', 'Wait. There\'s another compartment behind the shelf. A violin case with a name tag. Pawned by someone who needs to play.'),
        ask(opt('Geige mitnehmen und zurückbringen', 'Take the violin and return it', [N('Hab ich gehofft. Kostet uns zwei Minuten.', 'I was hoping you\'d say that. It\'ll cost us two minutes.')], { fx: { heist: 'langsam', respect: 12, set: { geige: 'zurueck' } } }),
          opt('Geige verkaufen', 'Sell the violin', [N('Klar. Klingt halt anders.', 'Sure. Just has a different ring to it.')], { fx: { heist: 'gier', set: { geige: 'verkauft' } } }),
          opt('Liegen lassen', 'Leave it', [N('Auch eine Antwort.', 'That\'s an answer too.')]))]
    },
    ways: {
      leise: () => [go('moabit', 'Fahr zur Turmstraße', 'Get to Turmstraße'), hold(5, 'Knack das Schloss am Nachbarkeller', 'Pick the lock of the cellar next door', { at: 'moabit' }), raid(['keller', 'pfandladen'], 'Durch den Keller ins Lager', 'Through the cellar into the store')],
      laut: () => [go('moabit', 'Fahr zur Turmstraße', 'Get to Turmstraße'), talk([N('Der Bohrhammer hat zwei Stufen: laut und Moabit.', 'The hammer drill has two settings: loud and Moabit.')], 'Triff Nele am Kellereingang', 'Meet Nele at the cellar door', { who: 'nele', at: 'moabit' }), raid(['keller', 'pfandladen'], 'Mit dem Bohrhammer durch die Wand', 'Through the wall with the hammer drill')],
      getarnt: () => [go('moabit', 'Fahr zur Turmstraße', 'Get to Turmstraße'), talk([P('Schädlingsbekämpfung? Endlich. Im Keller sitzt was. Ich geh da nicht runter.', 'Pest control? At last. There\'s something in the cellar. I\'m not going down there.'), N('Wir kümmern uns. Kann laut werden.', 'We\'ll deal with it. Might get noisy.')], 'Rede mit dem Pförtner', 'Talk to the doorman', { who: 'pfoertner', at: 'moabit' }), raid(['keller', 'pfandladen'], 'Bekämpf die Schädlinge. Unterwegs steckst du ein.', 'Fight the pests. Pocket things on the way.')]
    },
    after: { gut: [D('Schöne Ware. Und kein Kratzer an der Stahltür. Darauf sind die jetzt noch stolz.', 'Lovely goods. And not a scratch on the steel door. They\'re still proud of it.')], alarm: [D('Ich hab euch im Radio gehört. Beim Wetter.', 'I heard you on the radio. During the weather.')], schlecht: [D('Eine Wand ist eine Wand. Nächstes Mal ist sie noch dieselbe.', 'A wall\'s a wall. Next time it\'ll be the same one.')] },
    press: { gut: [['Loch in der Wand, Lücke im Regal', 'Hole in the wall, gap on the shelf'], ['Das Pfandhaus in Moabit lobt seine Stahltür. Sie wurde nicht benutzt.', 'The Moabit pawnshop praises its steel door. It was not used.']], alarm: [['Bohrlärm in Moabit', 'Drilling noise in Moabit'], ['Anwohner beschwerten sich beim Ordnungsamt. Die Polizei war schneller.', 'Residents complained to the council. The police were quicker.']] }
  },
  {
    id: 'geldtransporter', tier: 3, at: 'coup_halensee', host: 'mehmet', partner: 'nele', loot: 52000, respect: 160, heat: 13, district: 'charlottenburg', rooms: [],
    name: ['Geldtransporter auf der Stadtautobahn', 'Cash van on the city motorway'],
    call: ['Mehmet: „Jeden Tag dieselbe Runde, derselbe Fahrer, dieselbe Schlagerkassette. Dreiachser voller Geld. Komm an die Pinnwand.“', 'Mehmet: "Same route every day, same driver, same tape of schlager. A van full of cash. Come to the board."'],
    brief: ['Auf der Autobahn ist der Transporter sicher. Also muss er runter: Eine Umleitung, die es nicht gibt, führt ihn in eine Straße, die ihr kennt.', 'The van is safe on the motorway. So it has to leave: a diversion that doesn\'t exist will lead it into a street you know.'],
    marks: [
      mark('wachen', ['Begleitung', 'Escort'], ['Fahrer, Beifahrer, einer hinten bei den Koffern. Der hinten hat Platzangst und macht bei jedem Halt die Tür auf.', 'Driver, passenger, one in the back with the cases. The one in the back is claustrophobic and opens the door at every stop.']),
      mark('kameras', ['Verkehrskameras', 'Traffic cameras'], ['Eine Brücke, vier Kameras. Die Baustelle am Dreieck hat nie eine bekommen.', 'One bridge, four cameras. The roadworks at the junction never got one.']),
      mark('ausgang', ['Kleingärten', 'Allotments'], ['Hinter der Lärmschutzwand liegt ein Weg durch die Lauben. Breit genug für einen Wagen, wenn man die Zwerge mag.', 'Behind the noise barrier a lane runs through the allotments. Wide enough for a car if you like gnomes.']),
      mark('schicht', ['Fahrplan', 'Schedule'], ['Der Transporter kommt pünktlich. Als Einziger in dieser Stadt.', 'The van is on time. The only thing in this city that is.'], [7, 19]),
      mark('ziel', ['Straßenmeisterei', 'Road depot'], ['Umleitungsschilder stehen offen auf dem Hof. Niemand klaut Umleitungsschilder. Bisher.', 'Diversion signs are out in the open yard. Nobody steals diversion signs. Until now.'])
    ],
    twist: null,
    ways: {
      leise: () => [go('coup_halensee', 'Fahr zur Auffahrt Halensee', 'Get to the Halensee slip road'), hold(5, 'Stell das erste Umleitungsschild auf', 'Set up the first diversion sign', { at: 'coup_halensee' }), hold(5, 'Stell das zweite Schild auf. Gerade.', 'Set up the second sign. Straight.', { at: 'coup_westend' }),
        { type: 'tail', from: 'coup_westend', to: 'coup_umladen', who: 'pfoertner', car: { type: 'van', color: '#dfe3e6' }, speed: 9, text: ['Folge dem Transporter unauffällig in die Umleitung', 'Follow the van into the diversion without being noticed'] },
        talk([W('Hier geht\'s nicht weiter. Umleitung ohne Ende, typisch.', 'There\'s no way through. A diversion with no end, typical.'), N('Moment, wir schieben mal an.', 'Hang on, we\'ll give you a push.'), ask(opt('Hinten leise öffnen, während Nele redet', 'Quietly open the back while Nele talks', [ERZ('Der Mann hinten schaut dich an. Du hältst ihm die Tür auf. Er geht an die Luft und sagt danke.', 'The man in the back looks at you. You hold the door. He steps out for air and says thanks.')], { fx: { respect: 10 } }), opt('Nur die vorderen Koffer nehmen', 'Take only the front cases', [ERZ('Weniger, aber schnell. Er hat nichts gemerkt.', 'Less, but quick. He didn\'t notice a thing.')], { fx: { coup: { loot: 0.75, calm: true } } }))], 'Rede mit dem Fahrer', 'Talk to the driver', { who: 'wachmann', at: 'coup_umladen' }),
        hold(9, 'Lade die Koffer um', 'Move the cases across', { at: 'coup_umladen' })],
      laut: () => [go('coup_halensee', 'Fahr zur Auffahrt Halensee', 'Get to the Halensee slip road'), hold(4, 'Stell das Umleitungsschild auf', 'Set up the diversion sign', { at: 'coup_halensee' }),
        { type: 'chase', from: 'coup_westend', to: 'zehlendorf', who: 'wachmann', car: { type: 'van', color: '#dfe3e6' }, speed: 14, text: ['Stopp den Geldtransporter', 'Stop the cash van'] },
        { type: 'fight', enemies: { count: 3, hp: 85, weapon: 'pistole', look: 'wachmann' }, text: ['Schalte die Begleitung aus', 'Take out the escort'] }, hold(8, 'Lade die Koffer um, bevor Verstärkung kommt', 'Move the cases before backup arrives')],
      getarnt: () => [go('coup_halensee', 'Fahr zur Auffahrt Halensee', 'Get to the Halensee slip road'), hold(4, 'Stell das Schild „Fahrzeugkontrolle“ auf', 'Set up the "Vehicle check" sign', { at: 'coup_halensee' }),
        talk([W('Kontrolle? Wir sind ein Geldtransport.', 'A check? We\'re a cash transport.'), N('Gerade deshalb. Bremslichter, Verbandkasten, Warndreieck.', 'That\'s why. Brake lights, first-aid kit, warning triangle.'), W('… Der Verbandkasten ist abgelaufen.', '… The first-aid kit\'s expired.'), ask(opt('Streng bleiben: Wagen stilllegen', 'Stay strict: take the van off the road', [N('Dann müssen wir umladen. Vorschrift.', 'Then we\'ll have to move the load. Regulations.'), W('Kann man da nichts machen?', 'Can\'t we sort something out?')], { fx: { respect: 8 } }), opt('Kulant sein: nur die halbe Ladung prüfen', 'Be lenient: only inspect half the load', [W('Sehr anständig von Ihnen.', 'Very decent of you.')], { fx: { coup: { loot: 0.7, calm: true } } }))], 'Halte den Transporter an', 'Wave down the van', { who: 'wachmann', at: 'coup_westend' }),
        hold(8, 'Lade um. Mit Klemmbrett.', 'Move the load. With a clipboard.', { at: 'coup_westend' })]
    },
    // Wendung auf der Straße: ein Schritt mehr, je nach Zufall des Laufs
    surprise: [
      talk([M('Problem. Da kommt ein zweiter Transporter. Leer, sagen sie. Leere Wagen haben keine Begleitung mit Helm.', 'Problem. There\'s a second van coming. Empty, they say. Empty vans don\'t have an escort in helmets.'), ask(opt('Schnell weg', 'Leave quickly', [M('Gute Entscheidung. Langweilig, aber gut.', 'Good call. Boring, but good.')], { fx: { coup: { calm: true } } }), opt('Den zweiten auch nehmen', 'Take the second one too', [M('Ich hab nichts gehört. Ich hab nur meinen Gurt angelegt.', 'I didn\'t hear a thing. I just put my seat belt on.')], { fx: { coup: { loot: 1.35, stars: 1 } } }))], 'Mehmet ruft an', 'Mehmet is calling', { phone: true }),
      talk([N('Ein Koffer tickt.', 'One of the cases is ticking.'), ask(opt('Koffer stehen lassen', 'Leave the case', [ERZ('Hinter euch färbt sich die Straße blau. Farbpatrone. Ein sehr teures Blau.', 'Behind you the road turns blue. Dye pack. A very expensive blue.')], { fx: { coup: { loot: 0.85 } } }), opt('Aufmachen', 'Open it', [ERZ('Ein Wecker, eine Dose Bohnen und ein Zettel: „Pause bis 14 Uhr“. Darunter Geld.', 'An alarm clock, a tin of beans and a note: "Break until 2 pm". Underneath, money.')], { fx: { coup: { loot: 1.1, stars: 1 } } }))], 'Sieh dir die Koffer an', 'Have a look at the cases')
    ],
    after: { gut: [M('Die Umleitung steht immer noch. Die Leute fahren sie. Niemand beschwert sich.', 'The diversion\'s still up. People follow it. Nobody\'s complained.')], alarm: [M('Sie haben den ganzen Ring gesperrt. Ich hab drei Stunden im Taxi gesessen. Mit einem Fahrgast, der singt.', 'They closed the whole ring road. I sat in the taxi for three hours. With a fare who sings.')], schlecht: [M('Der fährt morgen wieder. Und übermorgen. Pünktlichkeit ist eine Schwäche.', 'It\'ll be back tomorrow. And the day after. Punctuality is a weakness.')] },
    press: { gut: [['Umleitung ins Nichts', 'Diversion to nowhere'], ['Ein Geldtransporter folgte in Halensee Schildern, die niemand aufgestellt haben will. Die Schilder standen vorbildlich.', 'In Halensee a cash van followed signs that nobody admits to putting up. The signs were exemplary.']], alarm: [['Schüsse an der Stadtautobahn', 'Shots by the city motorway'], ['Geldtransporter überfallen, Stau bis Tempelhof. Der Stau ist nichts Neues.', 'Cash van robbed, tailback to Tempelhof. The tailback is nothing new.']] }
  },
  {
    id: 'container', tier: 4, at: 'westhafen', host: 'lena', partner: 'nele', loot: 118000, respect: 260, heat: 18, district: 'mitte', rooms: ['hafenbuero'],
    name: ['Container im Westhafen', 'Container at Westhafen'],
    call: ['Lena: „Ein Container ohne Besitzer. Sagt der Zoll. Ich sage: Er gehört dem, der die richtigen Papiere hat.“', 'Lena: "A container with no owner. Says customs. I say: it belongs to whoever has the right papers."'],
    brief: ['Beschlagnahmte Technik, vier Tonnen, bewacht vom Zoll. Erst der Plan, dann der Kran, dann ein Lkw, der ganz normal zum Tor hinausfährt.', 'Seized electronics, four tonnes, guarded by customs. First the plan, then the crane, then a truck that drives out of the gate like any other.'],
    marks: [
      mark('wachen', ['Hafenwache', 'Harbour guards'], ['Vier Mann und eine Thermoskanne. Sie gehen immer dorthin, wo die Kanne steht.', 'Four men and one thermos. They always go where the thermos is.']),
      mark('kameras', ['Kameras am Kai', 'Quayside cameras'], ['Auf Mast drei hat eine Möwe gebaut. Mast drei zeigt seitdem Möwe.', 'A gull has nested on mast three. Mast three has shown gull ever since.']),
      mark('ausgang', ['Gleisanschluss', 'Rail siding'], ['Das alte Gleis führt durch ein Loch im Zaun. Der Zaun gilt trotzdem als geschlossen.', 'The old track runs through a hole in the fence. Officially the fence is closed.']),
      mark('schicht', ['Zollplan', 'Customs roster'], ['Nachts arbeitet nur eine Beamtin. Sie ist gründlich. Aber sie ist allein.', 'Only one officer works nights. She\'s thorough. But she\'s alone.'], [20, 5]),
      mark('ziel', ['Kranführer', 'Crane operator'], ['Der Kranführer erklärt dir jeden Hebel. Seine Kinder wollen das nie hören.', 'The crane operator explains every lever to you. Their kids never want to hear it.'])
    ],
    twist: {
      after: 1, lines: [N('Hier liegt eine Akte über den Container. Da steht: „Eilt. Für das Kinderkrankenhaus.“ Beatmungsgeräte. Eine Palette davon.', 'There\'s a file on the container. It says: "Urgent. For the children\'s hospital." Ventilators. One pallet of them.'),
        ask(opt('Die Palette bleibt hier, mit einem Zettel', 'That pallet stays, with a note', [N('Ich schreib „Bitte zuerst“. Mit Ausrufezeichen.', 'I\'ll write "This one first". With an exclamation mark.')], { fx: { heist: 'weniger', respect: 30, set: { palette: 'krankenhaus' } } }),
          opt('Alles mitnehmen', 'Take everything', [N('Dann nehmen wir alles. Das Klemmbrett auch, ich will das nicht mehr sehen.', 'Everything, then. The clipboard as well, I don\'t want to look at it any more.')], { fx: { heist: 'gier', set: { palette: 'verkauft' } } }))]
    },
    ways: {
      leise: () => [go('westhafen', 'Fahr zum Westhafen', 'Get to Westhafen'), { type: 'search', at: 'westhafen', radius: 24, guards: 3, spots: [{ key: true }, { key: true }, { key: true }], text: ['Finde den richtigen Container', 'Find the right container'] }, raid(['hafenbuero'], 'Hol die Frachtpapiere aus dem Hafenbüro', 'Get the freight papers from the harbour office'), hold(12, 'Bedien den Kran. Ganz langsam.', 'Work the crane. Very slowly.', { at: 'westhafen_halle' })],
      laut: () => [go('westhafen', 'Fahr zum Westhafen', 'Get to Westhafen'), raid(['hafenbuero'], 'Stürm das Hafenbüro und hol die Papiere', 'Storm the harbour office and get the papers'), { type: 'defend', at: 'westhafen_halle', secs: 60, waves: 3, hp: 220, enemies: { count: 3, hp: 90, weapon: 'pistole', look: 'wachmann' }, text: ['Halte den Kran, bis der Container am Haken hängt', 'Hold the crane until the container is on the hook'] }],
      getarnt: () => [go('westhafen', 'Fahr zum Westhafen', 'Get to Westhafen'), talk([Z('Abholung um diese Zeit? Papiere.', 'A pick-up at this hour? Papers.'), ask(opt('Auf das Büro verweisen', 'Point to the office', [Z('Dann holen Sie sie. Ich warte. Ich warte gern.', 'Then fetch them. I\'ll wait. I like waiting.')]), opt('Kaffee anbieten (20 €)', 'Offer coffee (€20)', [Z('Mit Milch. Ich habe Sie trotzdem gesehen.', 'With milk. I\'ve still seen you.')], { cost: 20, fx: { coup: { calm: true } } }))], 'Rede mit der Zollbeamtin', 'Talk to the customs officer', { who: 'zollfrau', at: 'westhafen' }), raid(['hafenbuero'], 'Hol die Papiere, als wären es deine', 'Get the papers as if they were yours'), hold(9, 'Lass den Container verladen', 'Have the container loaded', { at: 'westhafen_halle' })]
    },
    haul: { type: 'deliver', at: 'staaken', ride: { type: 'truck', color: '#3b7074' }, fragile: 0.5, consume: true, cargo: ['Ladung', 'Cargo'], text: ['Bring den Lkw nach Staaken', 'Take the truck to Staaken'] },
    after: { gut: [L('Vier Tonnen, ein Stempel, keine Fragen. Ich könnte mich daran gewöhnen.', 'Four tonnes, one stamp, no questions. I could get used to this.')], alarm: [L('Der halbe Hafen sucht einen türkisen Lkw. Ich habe jetzt einen roten.', 'Half the harbour is looking for a teal truck. I now own a red one.')], schlecht: [L('Papier ist geduldig. Ich bin es auch.', 'Paper is patient. So am I.')] },
    press: { gut: [['Container weg, Papiere in Ordnung', 'Container gone, papers in order'], ['Im Westhafen fehlen vier Tonnen Ware. Der Zoll betont, dass der Vorgang vollständig abgelegt ist.', 'Four tonnes of goods are missing from Westhafen. Customs stresses that the paperwork is complete.']], alarm: [['Nachtgefecht am Kran', 'Night battle at the crane'], ['Im Westhafen fielen Schüsse. Eine Möwe wurde als Zeugin geführt.', 'Shots were fired at Westhafen. A gull was listed as a witness.']] }
  },
  {
    id: 'auktionshaus', tier: 5, at: 'coup_kudamm', host: 'sommerfeld', partner: 'nele', loot: 245000, respect: 420, heat: 24, district: 'charlottenburg', rooms: ['saal', 'archiv', 'tresor'],
    name: ['Auktionshaus am Kurfürstendamm', 'Auction house on Kurfürstendamm'],
    call: ['Dr. Sommerfeld: „Eine Abendgesellschaft am Kurfürstendamm. Man bietet auf Gemälde. Im dritten Untergeschoss liegt, was niemand ersteigern darf.“', 'Dr Sommerfeld: "An evening party on Kurfürstendamm. They bid for paintings. On the third basement level lies what nobody is allowed to bid for."'],
    brief: ['Oben Sekt und Streichquartett, unten drei Stockwerke Beton. Dazwischen ein Archiv, in dem noch nie jemand Licht gemacht hat, ohne dafür zu unterschreiben.', 'Upstairs sparkling wine and a string quartet, downstairs three floors of concrete. In between, an archive where nobody has ever turned on a light without signing for it.'],
    marks: [
      mark('wachen', ['Saalschutz', 'Floor security'], ['Sechs Leute mit Knopf im Ohr. Einer davon hört Fußball.', 'Six people with an earpiece. One of them is listening to football.']),
      mark('kameras', ['Kameras im Treppenhaus', 'Stairwell cameras'], ['Alle vier Minuten startet das System neu. Dann sieht das ganze Haus nichts. Neun Sekunden.', 'Every four minutes the system restarts. The whole house is blind. For nine seconds.']),
      mark('ausgang', ['Lastenaufzug', 'Goods lift'], ['Der Lastenaufzug fährt bis in die Tiefgarage. Er spielt dabei Tangomusik, da kann man nichts machen.', 'The goods lift goes down to the garage. It plays tango on the way, nothing to be done about it.']),
      mark('schicht', ['Personaleingang', 'Staff entrance'], ['Für große Abende kommen Aushilfen. Keiner kennt sie. Keiner zählt sie.', 'Big nights mean temps. Nobody knows them. Nobody counts them.'], [16, 24]),
      mark('ziel', ['Bauplan', 'Floor plan'], ['Im Bauamt liegt der Plan aus. Drittes Untergeschoss: „Weinlager“. Wein mit zwei Tonnen Tür.', 'The plan is on display at the building office. Third basement: "wine cellar". Wine behind a two-tonne door.'])
    ],
    twist: {
      room: 'tresor', lines: [N('Die Tür ist offen. Warum ist die Tür offen?', 'The door\'s open. Why is the door open?'), A('Weil ich seit einer Stunde hier sitze und überlege, ob ich es selbst mache. Dreißig Jahre Auktionen. Mir gehört nicht mal der Hammer.', 'Because I\'ve been sitting here for an hour wondering whether to do it myself. Thirty years of auctions. I don\'t even own the gavel.'),
        ask(opt('„Komm mit. Halbe-halbe wird es nicht, aber genug.“', '"Come along. Not half, but enough."', [A('Zum Ersten. Zum Zweiten.', 'Going once. Going twice.')], { fx: { heist: 'weniger', respect: 40, set: { auktionator: 'dabei' } } }),
          opt('„Geh hoch und halt sie bei Laune.“', '"Go upstairs and keep them entertained."', [A('Ich habe noch ein sehr hässliches Pferd im Angebot. Das reicht für zehn Minuten.', 'I still have a very ugly horse to sell. That\'s good for ten minutes.')], { fx: { heist: 'ruhe', set: { auktionator: 'hilft' } } }),
          opt('„Setz dich wieder. Du hast nichts gesehen.“', '"Sit down again. You saw nothing."', [A('Das sage ich mir seit dreißig Jahren.', 'I\'ve been telling myself that for thirty years.')], { fx: { heist: 'wache', set: { auktionator: 'allein' } } }))]
    },
    ways: {
      leise: () => [go('coup_kudamm', 'Fahr zum Kurfürstendamm', 'Get to Kurfürstendamm'), hold(5, 'Öffne das Lüftungsgitter im Hof', 'Open the vent in the courtyard', { at: 'coup_kudamm' }), raid(['archiv', 'tresor'], 'Durch das Archiv zum Tresor im dritten Untergeschoss', 'Through the archive to the vault on basement level three')],
      laut: () => [go('coup_kudamm', 'Fahr zum Kurfürstendamm', 'Get to Kurfürstendamm'), talk([N('Zweihundert Gäste, ein Quartett, wir. Wenigstens einer von uns sollte klassisch aussehen.', 'Two hundred guests, a quartet, and us. At least one of us should look classy.')], 'Triff Nele am Eingang', 'Meet Nele at the entrance', { who: 'nele', at: 'coup_kudamm' }), raid(['saal', 'archiv', 'tresor'], 'Durch den Saal nach unten, drei Stockwerke', 'Through the hall and down three floors')],
      getarnt: () => [go('coup_kudamm', 'Fahr zum Kurfürstendamm', 'Get to Kurfürstendamm'), talk([P('Name?', 'Name?'), ask(opt('„Von und zu.“', '"Von und zu."', [P('Davon haben wir heute drei. Bitte.', 'We have three of those tonight. Go ahead.')]), opt('„Ich bin das Büfett.“', '"I\'m the buffet."', [P('Endlich. Die Leute essen schon die Dekoration.', 'At last. People are already eating the decorations.')], { fx: { respect: 6 } }))], 'Rede mit dem Pförtner', 'Talk to the doorman', { who: 'pfoertner', at: 'coup_kudamm' }), raid(['saal', 'archiv', 'tresor'], 'Misch dich unter die Gäste und komm nach unten', 'Mingle with the guests and get downstairs')]
    },
    after: { gut: [S('Ich vertrete seit heute das Auktionshaus. Man möchte wissen, wer es war. Ich habe eine sehr lange Untersuchung empfohlen.', 'As of today I represent the auction house. They\'d like to know who did it. I\'ve recommended a very long inquiry.')], alarm: [S('Zweihundert Zeugen. Zum Glück zweihundert verschiedene Aussagen.', 'Two hundred witnesses. Fortunately, two hundred different statements.')], schlecht: [S('Es gibt nächste Saison wieder eine Abendgesellschaft. Es gibt immer wieder eine.', 'There\'ll be another party next season. There always is.')] },
    press: { gut: [['Zum Dritten: weg', 'Gone. Gone. Gone.'], ['Das Auktionshaus am Kurfürstendamm vermisst den Inhalt eines Weinlagers, das es offiziell nicht gibt.', 'The auction house on Kurfürstendamm is missing the contents of a wine cellar that officially doesn\'t exist.']], alarm: [['Quartett spielt weiter', 'Quartet plays on'], ['Überfall auf Abendgesellschaft am Kurfürstendamm. Die Musiker beendeten den Satz.', 'Raid on a party on Kurfürstendamm. The musicians finished the movement.']] }
  }
];
