// Dragan, Hehler: „Der Letzte seiner Art“. Das Coupé „Spree 1100“ ist frei erfunden.
import { says, ICH, ERZ, opt, ask, hub, when, flag, NACHT } from './dsl.js';

const D = says('dragan'), R = says('roswitha'), T = says('von_thal'), P = says('pfeil'), A = says('kaeuferin');
export const COUPE = { type: 'sports', color: '#4f8f86' };

export default {
  id: 'dragan', contact: 'dragan_hehler', title: ['Der Letzte seiner Art', 'The Last of Its Kind'],
  chapters: [
    {
      title: ['Elf Stück', 'Eleven of Them'], when: { tier: 1, jobs: 4 },
      note: ['Dragan sucht seit dreißig Jahren Teile für einen Wagen, von dem es nur elf gab. Er spricht davon wie andere von ihrer ersten Liebe.', 'Dragan has spent thirty years looking for parts for a car they only built eleven of. He talks about it the way others talk about a first love.'],
      after: ['Die Haube lag unter vier Waschmaschinen. Dragan hat sie mit seiner Jacke zugedeckt, damit sie nicht friert.', 'The bonnet was lying under four washing machines. Dragan covered it with his jacket so it wouldn\'t get cold.'],
      steps: [
        { type: 'talk', at: 'werkstatt', who: 'dragan', room: 'werkstatt', text: ['Dragan will dir etwas zeigen', 'Dragan wants to show you something'], lines: [
          D('Mach die Tür zu. Was siehst du?', 'Shut the door. What do you see?'),
          ICH('Ein Gerippe auf vier Böcken.', 'A skeleton on four stands.'),
          D('Einen Spree 1100. Sportcoupé, Köpenick, elf Stück gebaut. Dann hat ein Minister gefragt, wozu der Sozialismus ein Handschuhfach mit Schloss braucht.', 'A Spree 1100. Sports coupé, Köpenick, eleven built. Then a minister asked why socialism needed a glove box with a lock.'),
          hub(
            opt('Woher hast du den?', 'Where did you get it?', [D('Ich war Lehrling. Ich hab an Nummer elf die Türen eingehängt. Am nächsten Tag war das Werk zu.', 'I was an apprentice. I hung the doors on number eleven. The next day the works shut down.')]),
            opt('Was fehlt noch?', 'What\'s missing?', [D('Haube, Motor, Getriebe. Also alles, was laut ist.', 'Bonnet, engine, gearbox. So, everything that makes a noise.')]),
            opt('Wo fange ich an?', 'Where do I start?', [D('Westhafen, bei Roswitha. Sie wirft nichts weg. Sie gibt aber auch nichts her.', 'Westhafen, with Roswitha. She never throws anything away. She never gives anything away either.')], { exit: true })
          )
        ] },
        { type: 'talk', at: 'westhafen', who: 'roswitha', text: ['Frag Roswitha am Westhafen', 'Ask Roswitha at Westhafen'], lines: [
          R('Suchen kostet nichts. Finden schon.', 'Looking\'s free. Finding isn\'t.'),
          ask(
            opt('Ich komme von Dragan.', 'Dragan sent me.', [R('Der mit dem Coupé? Der hat mir mal einen Heiratsantrag gemacht. Für einen Kotflügel.', 'The one with the coupé? He proposed to me once. For a wing panel.')]),
            opt('Ich such nur ein bisschen Blech.', 'Just after a bit of sheet metal.', [R('Alle suchen nur ein bisschen Blech. Und dann weinen sie.', 'They\'re all just after a bit of sheet metal. And then they cry.')])
          )
        ] },
        { type: 'search', at: 'westhafen', radius: 24, text: ['Durchsuche den Schrottplatz', 'Search the scrapyard'], spots: [
          { key: true, lines: [ERZ('Vier Waschmaschinen, gestapelt. Darunter eine Linie, die kein Haushaltsgerät je hatte.', 'Four washing machines, stacked. Beneath them, a curve no household appliance ever had.')] },
          { key: true, lines: [ERZ('Ein Typenschild, halb blind: SPREE 11… und eine Prägung, Nummer 11.', 'A nameplate, half worn away: SPREE 11… and a stamp, number 11.')] },
          { key: true, lines: [ERZ('Vier Schrauben in einer Bonbondose. Jemand hat sie beschriftet: Haube, bitte aufheben.', 'Four bolts in a sweet tin. Someone has labelled them: bonnet, please keep.')] },
          { lines: [ERZ('Ein Klavier ohne Tasten. Roswitha sagt, es sei ein Regal.', 'A piano without keys. Roswitha says it\'s a shelf.')] }
        ] },
        { type: 'deliver', ride: { type: 'van', color: '#8a8f94' }, at: 'werkstatt', fragile: 0.9, consume: true, cargo: ['Haube', 'Bonnet'], text: ['Bring die Haube heil in die Werkstatt', 'Get the bonnet to the garage in one piece'] },
        { type: 'talk', at: 'werkstatt', who: 'dragan', text: ['Zeig Dragan den Fund', 'Show Dragan what you found'], lines: [
          D('Die ist von meiner. Von meiner! Guck, die Delle, da ist mir der Schlüssel draufgefallen. Neunzehnhundert… egal.', 'That\'s off mine. Off mine! See the dent? I dropped a spanner on it. Nineteen… never mind.')
        ] }
      ],
      reward: { dirty: 300, respect: 10, trust: { dragan_hehler: 1 }, set: { dragan_teile: 1 } }
    },
    {
      title: ['Herzstück', 'Heart'], when: { jobs: 6 }, need: NACHT,
      note: ['Der Motor steht in einer Villa in Zehlendorf auf einem Marmorsockel. Der Besitzer nennt ihn eine Skulptur.', 'The engine sits on a marble plinth in a villa in Zehlendorf. Its owner calls it a sculpture.'],
      after: [
        { if: flag('dragan_zettel', true), t: ['Ich habe einen Zettel dagelassen: Das Kunstwerk ist zurück beim Künstler.', 'I left a note: The artwork has gone back to the artist.'] },
        { t: ['Hundertzehn Kilo durch einen Rosengarten. Der Motor hat nicht einen Kratzer, ich schon.', 'A hundred and ten kilos through a rose garden. Not a scratch on the engine. Plenty on me.'] }
      ],
      steps: [
        { type: 'talk', at: 'zehlendorf', who: 'dragan', text: ['Triff Dragan in Zehlendorf', 'Meet Dragan in Zehlendorf'], lines: [
          D('Herr von Thal sammelt Dinge, die laufen könnten, und lässt sie stehen. Das ist keine Sammlung, das ist Freiheitsberaubung.', 'Herr von Thal collects things that could run and lets them sit. That isn\'t a collection, it\'s false imprisonment.'),
          D('Zwei Wachleute, drehen Runden. Leise, ja? Der Motor hat genug mitgemacht.', 'Two guards, doing the rounds. Quietly, all right? That engine\'s been through enough.')
        ] },
        { type: 'search', at: 'zehlendorf_villa', radius: 24, guards: 3, text: ['Hol den Motor, ohne gesehen zu werden', 'Get the engine without being seen'], spots: [
          { key: true, lines: [ERZ('Ein Schildchen im Gras: Lichtschranke, bitte nicht betreten. Sehr höflich, sehr hilfreich.', 'A small sign in the grass: Light barrier, please keep off. Very polite, very helpful.')] },
          { key: true, lines: [ERZ('Das Gartenhaus ist offen. Auf dem Sockel steht: Ohne Titel, Mischtechnik. Vier Zylinder.', 'The summer house is open. The plinth reads: Untitled, mixed media. Four cylinders.')] },
          { key: true, lines: [ERZ('Eine Schubkarre. Neben dem Motor wirkt sie wie ein Angebot.', 'A wheelbarrow. Next to the engine, it looks like an invitation.')] }
        ] },
        { type: 'talk', who: 'dragan', phone: true, text: ['Dragan flüstert ins Telefon', 'Dragan whispers down the phone'], lines: [
          D('Hast du ihn? Sag nichts. Atme einmal, wenn du ihn hast.', 'Have you got it? Don\'t speak. Breathe once if you\'ve got it.'),
          ask(
            opt('(Einmal atmen)', '(Breathe once)', [D('Ich liebe dich.', 'I love you.')]),
            opt('Ich lass ihm noch einen Zettel da.', 'I\'m leaving him a note.', [D('Mach. Aber schreib deutlich. Reiche Leute lesen schlecht.', 'Do. But write clearly. The rich are poor readers.')], { fx: { set: { dragan_zettel: true }, respect: 6 } })
          )
        ] },
        { type: 'deliver', ride: { type: 'van', color: '#8a8f94' }, at: 'werkstatt', fragile: 1.1, consume: true, cargo: ['Motor', 'Engine'], text: ['Fahr den Motor vorsichtig nach Neukölln', 'Drive the engine carefully to Neukölln'] }
      ],
      reward: { dirty: 420, respect: 14, trust: { dragan_hehler: 1 }, set: { dragan_teile: 2 } }
    },
    {
      title: ['Windkanal', 'Wind Tunnel'], when: { jobs: 9 },
      note: ['Das letzte Getriebe gehört Conny Pfeil, und Conny Pfeil verkauft nicht. Sie verliert höchstens.', 'The last gearbox belongs to Conny Pfeil, and Conny Pfeil doesn\'t sell. At most, she loses.'],
      after: [
        { if: flag('dragan_rennen', 'gewonnen'), t: ['Conny hat das Getriebe selbst in den Kofferraum gehoben und die Zähne gezeigt. Ich glaube, es war ein Lächeln.', 'Conny lifted the gearbox into the boot herself and showed her teeth. I believe it was a smile.'] },
        { if: flag('dragan_rennen', 'verloren'), t: ['Verloren. Conny hat mir das Getriebe trotzdem verkauft. Mit Aufpreis für mein Gesicht.', 'Lost. Conny sold me the gearbox anyway. With a surcharge for the look on my face.'] }
      ],
      steps: [
        { type: 'talk', at: 'adlershof', who: 'pfeil', text: ['Sprich mit Conny Pfeil in Adlershof', 'Talk to Conny Pfeil in Adlershof'], lines: [
          P('Dragan schickt wieder jemanden. Der Letzte ist in den Teich gefahren.', 'Dragan\'s sent someone again. The last one drove into the pond.'),
          P('Eine Runde um das Gelände. Gewinnst du, kriegst du das Getriebe. Verlierst du, zahlst du, und ich hab was zu erzählen.', 'One lap of the site. You win, you get the gearbox. You lose, you pay, and I\'ve got a story to tell.'),
          ask(
            opt('Womit fahre ich?', 'What am I driving?', [P('Mit dem Roten da. Der zweite Gang klemmt. Das ist kein Nachteil, das ist Charakter.', 'That red one. Second gear sticks. That\'s not a handicap, it\'s character.')]),
            opt('Wo ist der Teich?', 'Where\'s the pond?', [P('Das merkst du dann schon.', 'You\'ll notice.')])
          )
        ] },
        { type: 'race', flag: 'dragan_rennen', ride: { type: 'sports', color: '#c2352a', tough: 2.5 }, points: ['adlershof', 'adlershof_4', 'adlershof_3', 'adlershof_2', 'adlershof'], rivals: [{ who: 'pfeil', car: { type: 'sports', color: '#f3f4f6' }, speed: 16.5 }, { who: 'bote', car: { type: 'hatch', color: '#d79a2c' }, speed: 14 }], text: ['Fahr zum Start', 'Drive to the start'] },
        { type: 'talk', at: 'adlershof', who: 'pfeil', text: ['Rechne mit Conny ab', 'Settle up with Conny'], lines: [
          when(flag('dragan_rennen', 'gewonnen'), [P('Der zweite Gang klemmt seit Jahren, und du fährst einfach drumrum. Nimm das Ding. Und grüß den Alten.', 'Second gear\'s been stuck for years and you just drove round it. Take the thing. Say hello to the old man.')], [
            P('Knapp. Also, für mich nicht. Tausend, und du sagst jedem, dass ich dich besiegt hab.', 'Close. Well, not for me. A thousand, and you tell everyone I beat you.'),
            ask(
              opt('Abgemacht.', 'Deal.', [P('Pack mit an. Das Ding wiegt mehr als dein Stolz.', 'Give me a hand. This thing weighs more than your pride.')], { cost: 1000 }),
              opt('Ich sag es jedem zweimal, dafür umsonst.', 'I\'ll tell everyone twice, for free.', [P('Ha! Gut. Aber mit Namen und Uhrzeit.', 'Ha! Fine. But with my name, and the time.')], { fx: { respect: -5 } })
            )
          ])
        ] }
      ],
      reward: { dirty: 350, respect: 15, trust: { dragan_hehler: 1 }, xp: { fahren: 40 }, set: { dragan_teile: 3 } }
    },
    {
      title: ['Zündung', 'Ignition'], when: { jobs: 11 },
      note: ['Alle Teile sind da. Dragan hat sich ein weißes Hemd angezogen.', 'All the parts are here. Dragan has put on a white shirt.'],
      after: ['Beim dritten Versuch ist er angesprungen. Dragan hat das Radio ausgemacht, damit er ihn besser hört.', 'It started on the third try. Dragan turned the radio off so he could hear it better.'],
      steps: [
        { type: 'talk', at: 'werkstatt', who: 'dragan', room: 'werkstatt', text: ['Hilf Dragan beim Zusammenbau', 'Help Dragan put it together'], lines: [
          D('Du hältst, ich schraube. Und wenn ich fluche, meinst du nicht dich.', 'You hold, I\'ll turn. And if I swear, don\'t take it personally.'),
          ask(
            opt('Welche Schraube zuerst?', 'Which bolt first?', [D('Die, die ich seit dreißig Jahren in der Hosentasche hab.', 'The one I\'ve had in my trouser pocket for thirty years.')]),
            opt('Hast du eine Anleitung?', 'Got a manual?', [D('Hier drin. Und da auch. Und in dem Finger, den ich nicht mehr ganz krumm kriege.', 'In here. And here. And in the finger I can\'t quite bend any more.')])
          ),
          ERZ('Stunden vergehen. Draußen geht das Licht an, drinnen fällt ein Schraubenschlüssel. Fast auf dieselbe Stelle.', 'Hours pass. Outside the lamps come on, inside a spanner falls. Almost on the same spot.'),
          D('Jetzt. Dreh du. Ich kann nicht hingucken.', 'Now. You turn it. I can\'t look.'),
          ask(opt('(Schlüssel drehen)', '(Turn the key)', [ERZ('Ein Husten. Nichts.', 'A cough. Nothing.')])),
          ask(opt('(Noch einmal)', '(Again)', [ERZ('Ein Husten, ein Schluckauf. Dragan betet auf drei Sprachen.', 'A cough, a hiccup. Dragan is praying in three languages.')])),
          ask(opt('(Komm schon)', '(Come on)', [ERZ('Vier Zylinder, jeder einzeln, dann alle zusammen. Es klingt, als räuspere sich jemand nach langem Schweigen.', 'Four cylinders, one at a time, then all together. It sounds like someone clearing their throat after a long silence.')])),
          D('Hörst du das? Das ist Köpenick, sechs Uhr früh, Schichtbeginn.', 'Hear that? That\'s Köpenick, six in the morning, start of the shift.')
        ] },
        { type: 'drive', ride: COUPE, at: 'treptow_ufer', text: ['Probefahrt zum Treptower Park', 'Test drive to Treptower Park'] },
        { type: 'talk', who: 'dragan', phone: true, text: ['Dragan ruft an', 'Dragan is calling'], lines: [
          D('Klappert was?', 'Any rattles?'), ICH('Nein.', 'No.'), D('Lüg mich nicht an.', 'Don\'t lie to me.'), ICH('Links hinten. Ein bisschen.', 'Back left. A little.'), D('Gott sei Dank. Das hat er immer gemacht.', 'Thank God. It always did that.')
        ] }
      ],
      reward: { respect: 18, trust: { dragan_hehler: 1 }, set: { dragan_teile: 4 } }
    },
    {
      title: ['Letzte Fahrt', 'Last Drive'], when: { jobs: 14 },
      note: ['Eine Frau Aumann hat angerufen. Sie bietet eine Summe, bei der Dragan sich hinsetzen musste.', 'A Frau Aumann has called. She\'s offering a sum that made Dragan sit down.'],
      after: [
        { if: flag('dragan_coupe', 'verkauft'), t: ['Der Wagen steht jetzt klimatisiert. Dragan hat mir die Hälfte gegeben und die alte Schraube behalten.', 'The car is in climate control now. Dragan gave me half and kept the old bolt.'] },
        { if: flag('dragan_coupe', 'behalten'), t: ['Der Spree 1100 gehört mir. Dragan kommt jeden Sonntag und tut so, als müsste er etwas nachziehen.', 'The Spree 1100 is mine. Dragan comes by every Sunday and pretends something needs tightening.'] },
        { if: flag('dragan_coupe', 'mueggelsee'), t: ['Müggelsee, offenes Fenster, kein Wort. Auf dem Rückweg ist er gefahren und ich habe so getan, als schliefe ich.', 'Müggelsee, window down, not a word. He drove on the way back, and I pretended to be asleep.'] }
      ],
      steps: [
        { type: 'choice', id: 'dragan_coupe', at: 'werkstatt', who: 'dragan', room: 'werkstatt', text: ['Entscheide mit Dragan über das Coupé', 'Decide about the coupé with Dragan'], lines: [
          A('Zweiundzwanzigtausend, heute, bar. Er kommt in gute Hände. Er wird nie wieder Regen sehen.', 'Twenty-two thousand, today, cash. It will be in good hands. It will never see rain again.'),
          D('Hörst du? Nie wieder Regen.', 'Hear that? Never rain again.'),
          D('Du hast die Teile geholt. Ich hab nur geschraubt. Also sag du.', 'You fetched the parts. I only turned the bolts. So you say.')
        ], options: [
          { id: 'verkauft', t: ['Verkaufen. Von Erinnerungen kann keiner leben.', 'Sell it. Nobody can live on memories.'], lines: [A('Vernünftig.', 'Sensible.'), D('Ja. Vernünftig.', 'Yes. Sensible.'), ERZ('Er schließt das Handschuhfach ab und gibt ihr den Schlüssel als Letztes.', 'He locks the glove box and hands her that key last of all.')], fx: { dirty: 11000, trust: { dragan_hehler: 1 } } },
          { id: 'behalten', t: ['Er bleibt hier. Und ich fahre ihn, auch bei Regen.', 'It stays here. And I\'ll drive it, rain or not.'], lines: [D('Gut. Aber sonntags gehört er mir. Zum Nachziehen.', 'Good. But on Sundays it\'s mine. For tightening.')], fx: { perk: 'dragans_dank', garage: { id: 'spree1100', ...COUPE, name: ['Spree 1100', 'Spree 1100'] }, trust: { dragan_hehler: 2 } } },
          { id: 'mueggelsee', t: ['Heute fahren wir zum Müggelsee. Danach gehört er dir.', 'Today we\'re driving to Müggelsee. After that he\'s yours.'], lines: [D('Mir? Ich hab doch gar keine Garage. Doch. Ich hab eine Garage.', 'Mine? I don\'t even have a garage. Wait. I do have a garage.')], fx: { perk: 'dragans_dank', respect: 30, trust: { dragan_hehler: 4 } } }
        ] },
        { type: 'drive', if: flag('dragan_coupe', 'mueggelsee'), ride: COUPE, at: 'mueggelsee', text: ['Fahr mit Dragan zum Müggelsee', 'Drive Dragan to Müggelsee'] },
        { type: 'talk', if: flag('dragan_coupe', 'mueggelsee'), who: 'dragan', text: ['Am See', 'By the lake'], lines: [
          ERZ('Der Motor tickt beim Abkühlen. Der See macht, was Seen machen.', 'The engine ticks as it cools. The lake does what lakes do.'),
          D('Wir wollten damals alle elf hierherfahren, am Tag nach der Auslieferung. Es gab keine Auslieferung.', 'We were going to drive all eleven of them here, the day after delivery. There was no delivery.'),
          ICH('Einer hat es geschafft.', 'One of them made it.'),
          D('Einer reicht.', 'One\'s enough.')
        ] }
      ],
      reward: { respect: 20 }
    }
  ]
};
