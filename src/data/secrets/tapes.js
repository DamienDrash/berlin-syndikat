import { TAPE_SPOTS } from './finds.js';

// Zwölf Mixtapes, je Bezirk eins. Die Stücke entstehen beim Abspielen aus diesen Mustern (16 Schritte je Takt):
// kick/snare/hat: x = Schlag, o = leise; bass/lead: Ziffer = Akkordton (3 = Grundton eine Oktave höher), . = Pause.
const T = (name, note, bpm, p) => ({ name, note, bpm, ...p });
const TAPES_RAW = [
  T('Betonmond', ['Aufgenommen aus dem Fenster im elften Stock. Man hört den Aufzug mitsingen.', 'Recorded out of an eleventh-floor window. You can hear the lift singing along.'], 86,
    { prog: [[45, 48, 52], [40, 43, 47], [41, 45, 48], [43, 47, 50]], kick: 'x.....x...x.....', snare: '....x.......x..o', hat: 'x.x.x.x.x.x.x.xx', bass: '0.....0...2.....', lead: '....2...1...0...', wave: 'triangle' }),
  T('Kanalratten', ['Drei Leute, ein Verstärker, kein Schlagzeuger. Den haben sie mit einem Eimer ersetzt.', 'Three people, one amp, no drummer. They replaced him with a bucket.'], 168,
    { prog: [[40, 47, 52], [43, 50, 55], [45, 52, 57], [38, 45, 50]], kick: 'x.x...x.x.x...x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: '0.0.0.0.0.0.0.0.', lead: '0.0.1.1.2.2.1.0.', wave: 'sawtooth' }),
  T('Sonne, Allee', ['Auf der Hülle steht nur: „Laut machen, wenn Mama nicht da ist.“', 'All it says on the case is: "Play loud when Mum is out."'], 98,
    { prog: [[50, 53, 57], [51, 55, 58], [50, 53, 57], [48, 51, 55]], kick: 'x..x..x.x..x....', snare: '....x..x....x..x', hat: 'x.xxx.xxx.xxx.xx', bass: '0..0..2.0..0....', lead: '3.2.1.2.0...1.2.', wave: 'square' }),
  T('Tanztee um vier', ['Für Ilse. Seite B ist leer, da wollte er noch etwas sagen.', 'For Ilse. Side B is blank; there was something he still meant to say.'], 108,
    { prog: [[48, 52, 55], [45, 48, 52], [50, 53, 57], [43, 47, 50]], kick: 'x.......x.......', snare: '....o.......o...', hat: '..x...x...x...x.', bass: '0...2...1...2...', lead: '2..1..0.2...3...', wave: 'sine', swing: 0.4 }),
  T('Rollfeld', ['Jemand hat den Wind auf dem Feld aufgenommen und darunter ein Klavier gelegt.', 'Someone taped the wind on the airfield and slid a piano underneath.'], 72,
    { prog: [[41, 48, 53], [43, 50, 55], [45, 52, 57], [40, 47, 52]], kick: 'x...............', snare: '................', hat: '........o.......', bass: '0.......2.......', lead: '0.1.2.3.2.1.2.1.', wave: 'sine' }),
  T('Hinterhof, dritter Stock', ['Eine Probe, die nie aufhörte. Irgendwann klopft der Nachbar im Takt.', 'A rehearsal that never ended. At some point the neighbour starts knocking in time.'], 118,
    { prog: [[45, 48, 52], [50, 53, 57], [43, 47, 50], [48, 52, 55]], kick: 'x...x...x...x...', snare: '....x.......x.o.', hat: '..x...x...x...x.', bass: '0..0..1...2..2..', lead: '..2...1...2...0.', wave: 'triangle' }),
  T('Nachtschicht Linie 17', ['Die Fahrerin hat das Klingeln der Bahn gestimmt. Es ist jetzt ein Fis.', 'The driver tuned the bell of her tram. It is now an F sharp.'], 124,
    { prog: [[42, 49, 54], [42, 49, 54], [38, 45, 50], [40, 47, 52]], kick: 'x...x...x...x...', snare: '............x...', hat: '..x...x...x...x.', bass: '..0...0...0...0.', lead: '0.....3.....2...', wave: 'sawtooth' }),
  T('Wald hinterm Block', ['Das ruhigste Band der Sammlung. Bis auf den Specht.', 'The quietest tape of the lot. Apart from the woodpecker.'], 80,
    { prog: [[43, 47, 50], [40, 43, 47], [48, 52, 55], [50, 54, 57]], kick: 'x.......x.......', snare: '..........oooo..', hat: '................', bass: '0.......1.......', lead: '2...3...1.2.0...', wave: 'sine' }),
  T('Havelwasser', ['Ein Shanty ohne Text. Der Verfasser war nie weiter als bis Wannsee.', 'A shanty with no words. Its author never got further than Wannsee.'], 96,
    { prog: [[45, 48, 52], [43, 47, 50], [45, 48, 52], [40, 44, 47]], kick: 'x.....x.........', snare: '......o.....o...', hat: '................', bass: '0.....2.....1...', lead: '0..1..2..1..0...', wave: 'square' }),
  T('Villa mit Echo', ['Eingespielt in einem leeren Schwimmbecken. Die Miete war günstig.', 'Played in an empty swimming pool. The rent was reasonable.'], 90,
    { prog: [[46, 50, 53], [43, 46, 50], [48, 51, 55], [41, 45, 48]], kick: 'x......x..x.....', snare: '....o.......o...', hat: 'o.o.o.o.o.o.o.o.', bass: '0......1..0.....', lead: '3.....2...1.....', wave: 'triangle', swing: 0.3 }),
  T('Sommerbad', ['Chlor, Pommes, Kassettenrekorder. Mehr brauchte das Jahr nicht.', 'Chlorine, chips, a cassette player. That was all the year needed.'], 112,
    { prog: [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: '0.0.2.0.0.0.1.2.', lead: '2.2.3...2.1.0...', wave: 'square' }),
  T('Platte dreht sich', ['Jemand hat elf Stockwerke gesampelt, ein Klopfen je Etage.', 'Someone sampled eleven storeys, one knock per floor.'], 136,
    { prog: [[38, 45, 50], [38, 45, 50], [41, 48, 53], [36, 43, 48]], kick: 'x..x..x...x.x...', snare: '....x..o.x..x...', hat: 'xxxxx.xxxxxxx.xx', bass: '0.......0..0....', lead: '....3.......2...', wave: 'sawtooth' })
];

export const TAPES = TAPES_RAW.map((x, i) => ({ id: `tape${i + 1}`, ...x }));
export const tapeSpot = (i) => { const [district, lat, lon, near] = TAPE_SPOTS[i]; return { district, lat, lon, near }; };
