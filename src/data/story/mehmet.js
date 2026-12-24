// Mehmet, Taxizentrale: „Wagen 47“
import { says, ICH, ERZ, opt, ask, hub, when, flag, atLeast, NACHT } from './dsl.js';

const M = says('mehmet'), G = says('fahrgast_gisela'), N = says('fahrgast_noah'), Z = says('fahrgast_wenzel'), I = says('ilse'), W = says('garagenwart'), B = says('bruder');
const TAXI = { type: 'taxi', color: '#ece3c6', tough: 4 };
export const WAGEN_47 = { type: 'taxi', color: '#d9b45a' };

export default {
  id: 'mehmet', contact: 'mehmet_taxi', title: ['Wagen 47', 'Car 47'],
  chapters: [
    {
      title: ['Nachtschicht', 'Night Shift'], when: { tier: 1, jobs: 2 }, need: NACHT,
      note: ['Mehmet fehlt ein Fahrer für die Nacht. Er sagt, es sei ganz einfach: fahren, nicken, nichts versprechen.', 'Mehmet is a driver short tonight. He says it\'s simple: drive, nod, promise nothing.'],
      after: ['Drei Fahrgäste. Der letzte hat Wagen 47 gesehen, in einer Halle an der Herzbergstraße. Mehmet hat sehr lange nichts in den Funk gesagt.', 'Three passengers. The last one had seen Car 47, in a warehouse on Herzbergstraße. Mehmet said nothing over the radio for a very long time.'],
      steps: [
        { type: 'talk', at: 'taxizentrale', who: 'mehmet', text: ['Melde dich bei Mehmet', 'Report to Mehmet'], lines: [
          M('Zwei sind krank, einer ist verliebt. Kannst du eine Nacht für mich fahren?', 'Two are ill, one\'s in love. Can you drive a night for me?'),
          hub(
            opt('Was muss ich wissen?', 'What do I need to know?', [M('Licht an heißt frei. Wer hinten weint, bekommt ein Taschentuch und keinen Rat.', 'Light on means free. If someone cries in the back, they get a tissue, not advice.')]),
            opt('Warum steht Haken siebenundvierzig leer?', 'Why is hook forty-seven empty?', [M('Weil der Schlüssel fehlt.', 'Because the key is missing.'), M('Und der Wagen. Und mein Bruder. Neun Jahre im März.', 'And the car. And my brother. Nine years this March.')]),
            opt('Gib mir den Schlüssel.', 'Give me the keys.', [M('Bring ihn mit vollem Tank zurück. Ist noch nie passiert, aber ich sag es jedem.', 'Bring it back with a full tank. Never happened yet, but I tell everyone.')], { exit: true })
          )
        ] },
        { type: 'drive', ride: TAXI, at: 'suedkreuz', text: ['Hol den ersten Fahrgast am Südkreuz ab', 'Pick up the first passenger at Südkreuz'] },
        { type: 'talk', who: 'fahrgast_gisela', text: ['Gisela steigt ein', 'Gisela gets in'], lines: [
          G('Savignyplatz. Und fahren Sie ruhig langsam. Ich verlasse gerade meinen Mann, und ich möchte es genießen.', 'Savignyplatz. And do take your time. I\'m leaving my husband and I\'d like to enjoy it.'),
          ask(
            opt('Weiß er es schon?', 'Does he know yet?', [G('Er sitzt beim Fußball. In der Halbzeit findet er den Zettel.', 'He\'s watching the football. He\'ll find the note at half-time.')]),
            opt('Wie lange waren Sie verheiratet?', 'How long were you married?', [G('Einundvierzig Jahre. Davon elf gute. Die waren aber wirklich gut.', 'Forty-one years. Eleven of them good. Mind you, those were very good.')])
          )
        ] },
        { type: 'drive', ride: TAXI, at: 'savignyplatz', text: ['Fahr Gisela zum Savignyplatz', 'Drive Gisela to Savignyplatz'] },
        { type: 'talk', who: 'fahrgast_noah', save: true, text: ['Noah steigt ein', 'Noah gets in'], lines: [
          G('Behalten Sie den Rest. Ich hab jetzt ein eigenes Konto.', 'Keep the change. I\'ve got my own account now.'),
          N('Frei? Turmstraße, schnell! Ich hab in zwanzig Minuten Generalprobe und spiele einen Taxifahrer.', 'Free? Turmstraße, quick! I\'ve got a dress rehearsal in twenty minutes, and I\'m playing a taxi driver.'),
          ask(
            opt('Und? Wie spielt man mich?', 'So? How do you play me?', [N('Augen im Spiegel. Und immer kurz vorm Seufzen.', 'Eyes in the mirror. And always just about to sigh.')], { fx: { respect: 2 } }),
            opt('Anschnallen.', 'Seat belt.', [N('Das ist gut. Das nehm ich.', 'That\'s good. I\'m using that.')])
          )
        ] },
        { type: 'drive', ride: TAXI, at: 'moabit', text: ['Fahr Noah zur Turmstraße', 'Drive Noah to Turmstraße'] },
        { type: 'talk', who: 'fahrgast_wenzel', save: true, text: ['Wenzel steigt ein', 'Wenzel gets in'], lines: [
          Z('Nach Hause. Alexanderplatz reicht, den Rest lauf ich mir den Ärger ab.', 'Home. Alexanderplatz will do, I\'ll walk off my temper from there.'),
          Z('Mehmets Leute, ja? Sagen Sie dem mal, er soll seinen alten Wagen abholen. Der steht bei uns im Weg.', 'One of Mehmet\'s, eh? Tell him to come and fetch his old car. It\'s in our way.'),
          ICH('Welchen Wagen?', 'Which car?'),
          Z('Siebenundvierzig. Halle an der Herzbergstraße, ganz hinten, unter der Plane. Der Aufkleber mit dem Delfin ist noch dran.', 'Forty-seven. Warehouse on Herzbergstraße, right at the back, under a tarp. Still has the dolphin sticker.')
        ] },
        { type: 'drive', ride: TAXI, at: 'alex', text: ['Fahr Wenzel zum Alexanderplatz', 'Drive Wenzel to Alexanderplatz'] },
        { type: 'talk', phone: true, text: ['Sag es Mehmet über Funk', 'Tell Mehmet over the radio'], lines: [
          ICH('Zentrale, hier ist eine Frage zu Wagen 47. Hatte der einen Delfin?', 'Base, I have a question about Car 47. Did it have a dolphin?'),
          ERZ('Rauschen. Dann das Klicken, mit dem jemand den Knopf drückt und doch nichts sagt.', 'Static. Then the click of someone pressing the button and saying nothing after all.'),
          M('Den hat meine Nichte da hingeklebt. Komm rein. Ohne Fahrgast.', 'My niece stuck that on. Come in. No passengers.')
        ] }
      ],
      reward: { dirty: 340, respect: 10, trust: { mehmet_taxi: 1 }, xp: { fahren: 20 } }
    },
    {
      title: ['Unter der Plane', 'Under the Tarp'], when: { jobs: 4 },
      note: ['Wagen 47 steht in der Herzbergstraße. Mehmet will ihn zurück, und zwar so, wie er ist.', 'Car 47 is on Herzbergstraße. Mehmet wants it back, exactly as it is.'],
      after: [
        { if: atLeast('mehmet_lack', 80), t: ['Kein Kratzer. Mehmet hat trotzdem zweimal um den Wagen herum geguckt und dann die Hand aufs Dach gelegt.', 'Not a scratch. Mehmet still walked round it twice, then laid his hand on the roof.'] },
        { if: { flag: 'mehmet_lack', max: 79 }, t: ['Die Beulen waren vorher nicht da. Mehmet hat nichts gesagt. Das war schlimmer.', 'Those dents weren\'t there before. Mehmet said nothing. That was worse.'] },
        { t: ['Im Handschuhfach lag das Fahrtenbuch.', 'The logbook was in the glove box.'] }
      ],
      steps: [
        { type: 'talk', at: 'herzbergstrasse', who: 'garagenwart', text: ['Sieh dich an der Halle um', 'Look around the warehouse'], lines: [
          W('Privat hier. Wir verkaufen Blumen. Großhandel.', 'Private property. We sell flowers. Wholesale.'),
          ask(
            opt('Dann verwelkt da hinten ein Taxi.', 'Then you\'ve got a taxi wilting back there.', [W('Das ist verpfändet. Seit neun Jahren zahlt einer jeden Monat die Standmiete. Bar, ohne Namen.', 'That\'s in hock. For nine years someone\'s paid storage every month. Cash, no name.')]),
            opt('Hundert Euro, und du gehst Blumen gießen.', 'A hundred euros and you go and water the flowers.', [W('Zehn Minuten. Und einer zahlt seit neun Jahren die Standmiete, nur dass Sie es wissen. Bar, ohne Namen.', 'Ten minutes. And someone\'s been paying the storage for nine years, just so you know. Cash, no name.')], { cost: 100 })
          ),
          ICH('Wer zahlt neun Jahre für einen Wagen, den er nie abholt?', 'Who pays nine years for a car they never collect?')
        ] },
        { type: 'search', at: 'herzbergstrasse', radius: 20, guards: 2, guardLook: 'garagenwart', text: ['Finde den Schlüssel, ohne gesehen zu werden', 'Find the key without being seen'], spots: [
          { key: true, lines: [ERZ('Eine Plane, darunter Elfenbein, stumpf wie alte Zähne. Der Delfin lächelt noch.', 'A tarp, and under it ivory paint, dull as old teeth. The dolphin is still smiling.')] },
          { key: true, lines: [ERZ('Der Schlüssel hängt an einem Nagel, mit einem Schild: Bitte nicht waschen.', 'The key hangs on a nail with a label: Please do not wash.')] },
          { lines: [ERZ('Tatsächlich Blumen. Tulpen, dreihundert Stück. Manchmal sagen Leute einfach die Wahrheit.', 'Actual flowers. Tulips, three hundred of them. Sometimes people simply tell the truth.')] }
        ] },
        { type: 'deliver', ride: WAGEN_47, at: 'taxizentrale', fragile: 1.6, score: 'mehmet_lack', consume: true, cargo: ['Lack', 'Paintwork'], text: ['Fahr Wagen 47 ohne Kratzer zu Mehmet', 'Drive Car 47 to Mehmet without a scratch'] },
        { type: 'talk', at: 'taxizentrale', who: 'mehmet', text: ['Übergib Mehmet den Wagen', 'Hand the car over to Mehmet'], lines: [
          when(atLeast('mehmet_lack', 80), [M('Er riecht noch nach seinem Rasierwasser. Neun Jahre, und er riecht noch.', 'It still smells of his aftershave. Nine years, and it still smells of it.')], [M('Das war… vorher nicht. Egal. Egal! Er ist da.', 'That wasn\'t… there before. Never mind. Never mind! It\'s here.')]),
          M('Guck, das Fahrtenbuch. Kemal hat alles aufgeschrieben. Jede Tour, jeden Pfennig.', 'Look, the logbook. Kemal wrote everything down. Every trip, every penny.'),
          ICH('Auch die letzte Nacht?', 'The last night too?'),
          M('Vier Adressen. Lies du. Ich hab die Brille nicht da.', 'Four addresses. You read it. I haven\'t got my glasses.'),
          ERZ('Die Brille steckt in seinem Haar.', 'His glasses are pushed up in his hair.')
        ] }
      ],
      reward: { dirty: 300, respect: 12, trust: { mehmet_taxi: 1 } }
    },
    {
      title: ['Vier Adressen', 'Four Addresses'], when: { jobs: 6 },
      note: ['Kemals letzte Nacht: Ostbahnhof, Bernauer Straße, Charité, Schöneweide. Hinter der letzten Adresse steht kein Fahrpreis.', 'Kemal\'s last night: Ostbahnhof, Bernauer Straße, Charité, Schöneweide. There\'s no fare written next to the last address.'],
      after: ['Kemal hat einen Verletzten gefahren und zu viel gesehen. Ilse aus Schöneweide hat ihm danach ein Boot geliehen. Und ein paar Leute suchen das Buch immer noch.', 'Kemal drove an injured man and saw too much. Afterwards Ilse in Schöneweide lent him a boat. And there are people still looking for that logbook.'],
      steps: [
        { type: 'search', at: 'ostbahnhof', radius: 16, text: ['Erste Adresse: Ostbahnhof, Taxistand', 'First address: Ostbahnhof taxi rank'], spots: [
          { key: true, lines: [ERZ('Am alten Rufkasten klebt ein Zettel unter elf Schichten Farbe: 47, bitte melden.', 'Beneath eleven coats of paint on the old call box there\'s a note: 47, please come in.')] },
          { key: true, lines: [ERZ('Fahrtenbuch: 23:10, Ostbahnhof, ein Mann mit Verband, zahlt im Voraus.', 'Logbook: 23:10, Ostbahnhof, a man with a bandage, pays in advance.')] }
        ] },
        { type: 'search', at: 'bernauer', radius: 16, save: true, text: ['Zweite Adresse: Bernauer Straße', 'Second address: Bernauer Straße'], spots: [
          { key: true, lines: [ERZ('Fahrtenbuch: 23:40, kurzer Halt. Zwei steigen zu, reden nicht. Der Verband ist jetzt rot.', 'Logbook: 23:40, short stop. Two more get in, say nothing. The bandage is red now.')] },
          { lines: [ERZ('Ein Fahrradschloss ohne Fahrrad. Berliner Stillleben.', 'A bicycle lock with no bicycle. Berlin still life.')] }
        ] },
        { type: 'search', at: 'charite', radius: 16, save: true, text: ['Dritte Adresse: Charité', 'Third address: Charité'], spots: [
          { key: true, lines: [ERZ('Fahrtenbuch: 00:15, Charité. Sie wollten vorbeifahren. Ich habe trotzdem gehalten.', 'Logbook: 00:15, Charité. They wanted me to drive past. I stopped anyway.'), ICH('Du hast ihm das Leben gerettet, Kemal. Und dir deins versaut.', 'You saved his life, Kemal. And wrecked your own.')] }
        ] },
        { type: 'talk', at: 'schoeneweide', who: 'ilse', text: ['Vierte Adresse: Schöneweide', 'Fourth address: Schöneweide'], lines: [
          I('Wer fragt?', 'Who\'s asking?'),
          ask(
            opt('Sein Bruder. Seit neun Jahren.', 'His brother. For nine years now.', [I('Ach, Mehmet. Der hat jeden Abend ins Funkgerät gesprochen. Kemal hat zugehört.', 'Oh, Mehmet. He talked into that radio every night. Kemal was listening.')]),
            opt('Jemand mit einem Fahrtenbuch.', 'Someone with a logbook.', [I('Dann packen Sie es weg, schnell. Nach dem Buch hat letzte Woche schon einer gefragt. Mit Lederhandschuhen, im Sommer.', 'Then put it away, quick. Someone was asking after it only last week. Wearing leather gloves in summer.')])
          ),
          I('Ich hab ihm damals ein Boot geliehen. Mehr sag ich nicht. Nur: Die Boote bringt er immer sauber zurück.', 'I lent him a boat back then. That\'s all I\'ll say. Except: he always brings the boats back clean.'),
          ICH('Bringt? Nicht brachte?', 'Brings? Not brought?'),
          I('Da drüben stehen zwei, die hören zu.', 'There are two of them over there, listening.')
        ] },
        { type: 'fight', text: ['Zwei Männer wollen das Fahrtenbuch', 'Two men want the logbook'], enemies: { count: 2, hp: 70, weapon: 'faust' } }
      ],
      reward: { dirty: 380, respect: 14, trust: { mehmet_taxi: 1 } }
    },
    {
      title: ['Oberbaum, bei Regen', 'Oberbaum, in the Rain'], when: { jobs: 8 }, need: { weather: ['regen', 'gewitter'] },
      note: ['Der Mann mit den Lederhandschuhen hat das Buch aus der Zentrale geholt. Er fährt nur bei Regen, sagt Mehmet, dann sieht man schlechter.', 'The man with the leather gloves took the logbook from the office. He only drives in the rain, says Mehmet. Harder to see him.'],
      after: ['Über die Brücke, durch den Regen, bis an seine Stoßstange. Das Buch ist nass und wieder unseres.', 'Over the bridge, through the rain, right up to his bumper. The logbook is wet, and ours again.'],
      steps: [
        { type: 'talk', at: 'schlesisches_tor', who: 'mehmet', text: ['Triff Mehmet am Schlesischen Tor', 'Meet Mehmet at Schlesisches Tor'], lines: [
          M('Er ist eben los. Graue Limousine, ein Rücklicht kaputt. Er denkt, bei Regen sieht ihn keiner.', 'He\'s just left. Grey saloon, one tail light out. Thinks nobody can see him in the rain.'),
          M('Nimm Siebenundvierzig. Die alten Bremsen ziehen nach links. Kemal hat immer gesagt: Links ist auch eine Richtung.', 'Take Forty-Seven. The old brakes pull to the left. Kemal always said: left is a direction too.')
        ] },
        { type: 'chase', from: 'oberbaum_west', to: 'boxi', who: 'garagenwart', car: { type: 'sedan', color: '#6b7078' }, speed: 13.5, ride: WAGEN_47, text: ['Verfolge die graue Limousine', 'Chase the grey saloon'] },
        { type: 'talk', who: 'mehmet', phone: true, text: ['Funk an Mehmet', 'Radio Mehmet'], lines: [
          ICH('Siebenundvierzig an Zentrale. Ich hab das Buch.', 'Forty-Seven to base. I\'ve got the logbook.'),
          M('Sag das noch mal.', 'Say that again.'),
          ICH('Ich hab das Buch.', 'I\'ve got the logbook.'),
          M('Nein. Das davor.', 'No. The part before.'),
          ICH('Siebenundvierzig an Zentrale.', 'Forty-Seven to base.')
        ] }
      ],
      reward: { dirty: 480, respect: 18, trust: { mehmet_taxi: 1 }, xp: { fahren: 40 } }
    },
    {
      title: ['Köpenick, Kanal vier', 'Köpenick, Channel Four'], when: { jobs: 11 },
      note: ['In der Werft in Köpenick arbeitet einer, der sein Funkgerät nie ausmacht.', 'There\'s a man at the boatyard in Köpenick who never switches his radio off.'],
      after: [
        { if: flag('mehmet_bruder', 'wahrheit'), t: ['Ich habe es Mehmet gesagt. Er ist nicht hingefahren. Aber er spricht jetzt abends langsamer ins Funkgerät, damit man ihn gut versteht.', 'I told Mehmet. He didn\'t drive out there. But he talks more slowly into the radio at night now, so he\'s easy to understand.'] },
        { if: flag('mehmet_bruder', 'schweigen'), t: ['Ich habe gesagt, die Spur endet am Wasser. Das stimmt sogar.', 'I said the trail ends at the water. Which is even true.'] }
      ],
      steps: [
        { type: 'talk', at: 'koepenick_werft', who: 'bruder', text: ['Sprich mit dem Bootsbauer', 'Talk to the boatbuilder'], lines: [
          B('Jens. Bootsreparatur. Womit kann ich helfen?', 'Jens. Boat repairs. How can I help?', { name: ['Jens', 'Jens'] }),
          ICH('Ihr Funkgerät läuft. Kanal vier. Das ist kein Seefunk.', 'Your radio\'s on. Channel four. That\'s not marine radio.'),
          B('Nein. Das ist mein Bruder, der sich über die Hermannstraße aufregt.', 'No. That\'s my brother, getting worked up about Hermannstraße.'),
          hub(
            opt('Warum bist du nicht zurück?', 'Why didn\'t you go back?', [B('Der Mann mit dem Verband hat überlebt und ausgesagt. Die anderen beiden sitzen. Irgendwann kommen die raus und fragen nach dem Fahrer.', 'The man with the bandage survived and testified. The other two are inside. Some day they\'ll get out and ask about the driver.')]),
            opt('Er denkt, du bist tot.', 'He thinks you\'re dead.', [B('Er denkt es nicht. Er hat nie aufgehört zu funken. Mit Toten schimpft man nicht wegen der Baustellen.', 'He doesn\'t. He never stopped radioing. You don\'t grumble to the dead about roadworks.')]),
            opt('Du zahlst die Standmiete.', 'You\'ve been paying the storage.', [B('Man verkauft doch nicht den Delfin.', 'You don\'t sell the dolphin.')]),
            opt('Was soll ich ihm sagen?', 'What should I tell him?', [B('Am liebsten nichts. Wenn er es weiß, kommt er. Und wenn er kommt, folgt ihm einer.', 'Nothing, ideally. If he knows, he\'ll come. And if he comes, someone will follow him.')], { exit: true })
          )
        ] },
        { type: 'choice', id: 'mehmet_bruder', at: 'taxizentrale', who: 'mehmet', text: ['Mehmet wartet auf eine Antwort', 'Mehmet is waiting for an answer'], lines: [
          M('Du warst in Köpenick. Du hast Sägespäne am Schuh. Sag schon.', 'You were in Köpenick. There\'s sawdust on your shoe. Out with it.')
        ], options: [
          { id: 'wahrheit', t: ['Er lebt. Er hört dich jeden Abend.', 'He\'s alive. He listens to you every night.'], lines: [
            ERZ('Mehmet dreht sich zur Wand mit den Schlüsseln. Es dauert.', 'Mehmet turns to the wall of keys. It takes a while.'),
            M('Dann weiß er ja, dass die Hermannstraße immer noch gesperrt ist.', 'Then he knows Hermannstraße is still closed.'),
            M('Ich fahr nicht hin. Ich bin nicht dumm. Aber heute mach ich die Durchsage selbst.', 'I won\'t go. I\'m not stupid. But I\'m doing the announcements myself tonight.')
          ], fx: { trust: { mehmet_taxi: 3 }, respect: 15 } },
          { id: 'schweigen', t: ['Die Spur endet am Wasser. Es tut mir leid.', 'The trail ends at the water. I\'m sorry.'], lines: [
            M('Am Wasser. Ja. Er mochte Wasser.', 'At the water. Yes. He liked the water.'),
            ERZ('Er hängt den Schlüssel an Haken siebenundvierzig, nimmt ihn wieder ab und gibt ihn dir.', 'He hangs the key on hook forty-seven, takes it down again and gives it to you.')
          ], fx: { trust: { mehmet_taxi: 1 }, respect: 5, dirty: 500, set: { mehmet_luege: true } } }
        ] },
        { type: 'talk', who: 'mehmet', at: 'taxizentrale', text: ['Mehmet hat noch etwas für dich', 'Mehmet has something for you'], lines: [
          M('Nimm ihn. Ein Taxi muss fahren, sonst wird es ein Denkmal. Der Funk ist an, da hörst du, wo die Streifen stehen.', 'Take it. A taxi has to drive or it turns into a monument. The radio\'s on, you\'ll hear where the patrols are.'),
          ICH('Und der Delfin?', 'And the dolphin?'),
          M('Bleibt.', 'Stays.')
        ] }
      ],
      reward: { respect: 25, perk: 'funk_47', garage: { id: 'wagen47', ...WAGEN_47, name: ['Wagen 47', 'Car 47'] } }
    }
  ]
};
