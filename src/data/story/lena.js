// Lena, Großhandel: „Doppelte Buchführung“. Bis Kapitel 4 kennt man nur ihre Stimme.
import { says, ICH, ERZ, opt, ask, hub, when, flag, atLeast, NACHT, TAG } from './dsl.js';

const V = says('lena_stimme'), L = says('lena'), C = says('kaffeefrau'), M = says('sanitaeterin'), B = says('bote'), Q = says('quast');

export default {
  id: 'lena', contact: 'lena_grosshandel', title: ['Doppelte Buchführung', 'Double Entry'],
  hidden: { who: 'lena_stimme', until: flag('lena_enttarnt') },
  chapters: [
    {
      title: ['Tote Briefkästen', 'Dead Drops'], when: { tier: 2, jobs: 3 }, need: TAG,
      note: ['Lena trifft niemanden. Sie hat drei Verstecke genannt, ungefähr. Wer sie nicht findet, sagt sie, soll auch nicht für sie arbeiten.', 'Lena meets nobody. She named three hiding places, roughly. Anyone who can\'t find them, she says, shouldn\'t be working for her.'],
      after: ['Jemand verkauft gestreckte Ware und klebt Lenas Zeichen drauf. Elf Leute liegen in der Charité. Lena hat die Zahl zweimal gesagt.', 'Someone is selling cut goods and sticking Lena\'s mark on them. Eleven people are in the Charité. Lena said the number twice.'],
      steps: [
        { type: 'talk', phone: true, who: 'lena_stimme', text: ['Eine unbekannte Nummer ruft an', 'An unknown number is calling'], lines: [
          V('Kein Name, kein Treffen. Ich rede, Sie hören zu, danach hat es das Gespräch nicht gegeben.', 'No name, no meeting. I talk, you listen, and afterwards this call never happened.'),
          V('Drei Zettel. Der erste liegt am Maybachufer, wo die Schwäne betteln und keiner hinsieht.', 'Three notes. The first is on Maybachufer, where the swans beg and nobody looks.'),
          ask(
            opt('Geht das auch genauer?', 'Can you be more precise?', [V('Ja. Aber dann wüsste ich nichts über Sie.', 'Yes. But then I\'d learn nothing about you.')]),
            opt('Ich mag Schwäne.', 'I like swans.', [V('Niemand mag Schwäne. Gut, Sie lügen freundlich.', 'Nobody likes swans. Good, you lie politely.')])
          )
        ] },
        { type: 'search', at: 'maybachufer', radius: 26, text: ['Finde den ersten Zettel am Maybachufer', 'Find the first note on Maybachufer'], spots: [
          { key: true, lines: [ERZ('Unter der Bank, mit Kaugummi: Nummer zwei steht auf, wenn der Markt sich hinsetzt. Boxhagener, wo die Räder schlafen.', 'Under the bench, stuck with gum: Number two gets up when the market sits down. Boxhagener, where the bikes sleep.')] },
          { lines: [ERZ('Ein Schwan. Er weiß nichts, tut aber so.', 'A swan. It knows nothing but acts otherwise.')] },
          { lines: [C('Suchst du was? Ich hab Kaffee, Hafermilch und keine Ahnung.', 'Looking for something? I\'ve got coffee, oat milk and no idea.')] }
        ] },
        { type: 'search', at: 'boxi', radius: 26, save: true, text: ['Finde den zweiten Zettel am Boxhagener Platz', 'Find the second note at Boxhagener Platz'], spots: [
          { key: true, lines: [ERZ('In der Klingel eines Rads ohne Sattel: Nummer drei ist krank. Fragen Sie nach Maren.', 'Inside the bell of a bike with no saddle: Number three is ill. Ask for Maren.')] },
          { lines: [ERZ('Siebzehn Schlösser an einem Ständer. Kein einziges Rad.', 'Seventeen locks on one rack. Not a single bike.')] }
        ] },
        { type: 'talk', at: 'charite', who: 'sanitaeterin', save: true, text: ['Frag an der Charité nach Maren', 'Ask for Maren at the Charité'], lines: [
          M('Wenn Sie Angehöriger sind, nehmen Sie den anderen Eingang. Wenn Sie Verkäufer sind, nehmen Sie den Kanal.', 'If you\'re family, use the other entrance. If you\'re a dealer, use the canal.'),
          ask(
            opt('Ich will wissen, wer das verkauft.', 'I want to know who\'s selling it.', [M('Elf seit Freitag. Der Jüngste ist neunzehn. Auf den Tütchen ist eine kleine Waage gestempelt.', 'Eleven since Friday. The youngest is nineteen. There\'s a little pair of scales stamped on the bags.')]),
            opt('Wie geht es ihnen?', 'How are they?', [M('Zehn wachen auf. Beim elften warten wir. Danke, dass Sie das zuerst gefragt haben.', 'Ten will wake up. We\'re waiting on the eleventh. Thank you for asking that first.'), M('Auf den Tütchen ist eine kleine Waage gestempelt.', 'There\'s a little pair of scales stamped on the bags.')], { fx: { respect: 5 } })
          )
        ] },
        { type: 'talk', phone: true, who: 'lena_stimme', text: ['Lena ruft zurück', 'Lena calls back'], lines: [
          ICH('Eine Waage. Gestempelt.', 'A pair of scales. Stamped.'),
          V('Das ist mein Zeichen. Das ist nicht meine Ware.', 'That\'s my mark. Those aren\'t my goods.'),
          V('Elf, sagt sie? Elf.', 'Eleven, she says? Eleven.'),
          ERZ('Im Hintergrund zischt etwas. Es klingt wie Dampf.', 'Something hisses in the background. It sounds like steam.')
        ] }
      ],
      reward: { dirty: 450, respect: 12, trust: { lena_grosshandel: 1 } }
    },
    {
      title: ['Flohmarkt', 'Flea Market'], when: { jobs: 5 }, need: { hours: [9, 19] },
      note: ['Der Bote mit der falschen Waage geht jeden Tag über den Flohmarkt im Mauerpark. Zwischen dreitausend Leuten und einer Karaokebühne.', 'The courier with the fake scales walks through the Mauerpark flea market every day. Among three thousand people and a karaoke stage.'],
      after: ['Der Bote ist neunzehn und denkt, er arbeitet für Lena. Er hat noch nie ihre Stimme gehört. Seine Chefin ist ein Mann mit Lager am Westhafen.', 'The courier is nineteen and thinks he works for Lena. He\'s never heard her voice. His "Lena" is a man with a warehouse at Westhafen.'],
      steps: [
        { type: 'talk', at: 'mauerpark', who: 'kaffeefrau', text: ['Sieh dich am Mauerpark um', 'Look around Mauerpark'], lines: [
          C('Du schon wieder. Hafer?', 'You again. Oat?'),
          ask(
            opt('Grüner Kapuzenpulli, Rucksack, Kappe. Gesehen?', 'Green hoodie, rucksack, cap. Seen him?', [C('Der trinkt nie Kaffee, guckt aber dreimal am Tag, ob jemand anders welchen trinkt. Da drüben.', 'Never drinks coffee, but checks three times a day whether anyone else does. Over there.')]),
            opt('Schwarz. Was sieht man hier so?', 'Black. What do you see from here?', [C('Einen Jungen im grünen Pulli, der jeden Tag denselben Lampenschirm nicht kauft.', 'A boy in a green hoodie who doesn\'t buy the same lampshade every day.')])
          )
        ] },
        { type: 'tail', from: 'mauerpark_sued', to: 'eberswalder', who: 'bote', text: ['Folge dem Boten durch das Gedränge', 'Follow the courier through the crowd'] },
        { type: 'talk', at: 'eberswalder', who: 'bote', text: ['Sprich den Boten an', 'Speak to the courier'], lines: [
          B('Ich hab nichts, ich weiß nichts, ich bin Student.', 'I\'ve got nothing, I know nothing, I\'m a student.'),
          hub(
            opt('Was studierst du?', 'What do you study?', [B('Ernährung.', 'Nutrition.'), ICH('Autsch.', 'Ouch.')]),
            opt('Elf Leute liegen in der Charité.', 'Eleven people are in the Charité.', [B('Nein. Nein, Lena hat gesagt, das ist sauber. Sie hat es geschrieben!', 'No. No, Lena said it\'s clean. She wrote it down!'), ICH('Lena schreibt nichts auf.', 'Lena never writes anything down.')]),
            opt('Wo holst du es ab?', 'Where do you pick it up?', [B('Westhafen, die Halle mit dem blauen Tor. Der Mann hat eine Narbe und sagt immer „die Chefin“.', 'Westhafen, the warehouse with the blue gate. The man has a scar and always says "the boss lady".')], { exit: true })
          ),
          ask(
            opt('Geh nach Hause. Und morgen in die Vorlesung.', 'Go home. And tomorrow go to your lecture.', [B('Echt? Danke. Ich… danke.', 'Really? Thanks. I… thanks.')], { fx: { set: { lena_bote: 'heim' }, respect: 4 } }),
            opt('Du trägst weiter aus. Aber für uns, mit offenen Augen.', 'You keep delivering. But for us, eyes open.', [B('Heißt das, ich bin jetzt ein Spitzel?', 'Does that make me an informer?'), ICH('Das heißt, du bist jetzt nützlich.', 'It makes you useful.')], { fx: { set: { lena_bote: 'spitzel' }, dirty: 250 } })
          )
        ] }
      ],
      reward: { dirty: 480, respect: 12, trust: { lena_grosshandel: 1 } }
    },
    {
      title: ['Blaues Tor', 'Blue Gate'], when: { jobs: 8 }, need: NACHT,
      note: ['Die Halle am Westhafen. Reingehen, zählen, wieder rausgehen. Lena will Zahlen, keine Helden.', 'The warehouse at Westhafen. Go in, count, come out. Lena wants figures, not heroes.'],
      after: [
        { if: flag('lena_bote', 'spitzel'), t: ['Der Bote hat mir gezeigt, wann die Wachen rauchen. Er hatte Angst und war trotzdem pünktlich.', 'The courier showed me when the guards smoke. He was scared and still on time.'] },
        { t: ['Vierzig Kisten mit einer Waage drauf. Und auf dem Lieferschein eine Unterschrift: Quast. Ich habe alles gezählt und nichts angefasst.', 'Forty crates with a pair of scales on them. And a signature on the delivery note: Quast. I counted everything and touched nothing.'] }
      ],
      steps: [
        { type: 'talk', phone: true, who: 'lena_stimme', text: ['Lena erklärt die Halle', 'Lena explains the warehouse'], lines: [
          V('Drei Wachen. Wenn einer Sie sieht, sind die Kisten morgen woanders und wir fangen von vorn an.', 'Three guards. If one of them sees you, the crates move tomorrow and we start again.'),
          V('Ich brauche drei Dinge: wie viel, woher, wer unterschreibt. Rechnen tu ich selbst.', 'I need three things: how much, where from, who signs. I\'ll do the sums.')
        ] },
        { type: 'search', at: 'westhafen_halle', radius: 26, guards: 3, text: ['Kundschafte die Halle aus, ohne gesehen zu werden', 'Scout the warehouse without being seen'], spots: [
          { key: true, lines: [ERZ('Vierzig Kisten. Auf jeder die Waage, ein bisschen schief gestempelt. Lena wäre das nie passiert.', 'Forty crates. The scales on each one, stamped slightly crooked. Lena would never have let that happen.')] },
          { key: true, lines: [ERZ('Säcke mit Backzutaten und ein Eimer, an dem ein Totenkopf klebt. Daneben ein Rührlöffel.', 'Sacks of baking supplies and a bucket with a skull on it. Next to them, a mixing spoon.')] },
          { key: true, lines: [ERZ('Ein Lieferschein. Empfänger: „Die Chefin“. Unterschrift: Quast.', 'A delivery note. Recipient: "The boss lady". Signed: Quast.')] }
        ] },
        { type: 'talk', phone: true, who: 'lena_stimme', text: ['Gib Lena die Zahlen durch', 'Give Lena the figures'], lines: [
          ICH('Vierzig Kisten. Quast unterschreibt.', 'Forty crates. Quast signs.'),
          V('Quast hat bei mir gelernt. Er konnte nie gerade stempeln.', 'Quast learned from me. He never could stamp straight.'),
          V('Ich muss Ihnen etwas zeigen. Und das geht am Telefon nicht.', 'I have to show you something. And it can\'t be done over the phone.')
        ] }
      ],
      reward: { dirty: 600, respect: 15, trust: { lena_grosshandel: 1 }, xp: { knacken: 25 } }
    },
    {
      title: ['Zwei fünfzig', 'Two Fifty'], when: { jobs: 10 }, need: { hours: [8, 18] },
      note: ['Lena will sich treffen. Zum ersten Mal, mit irgendwem. Kollwitzplatz, sie erkennt mich, sagt sie.', 'Lena wants to meet. For the first time, with anyone. Kollwitzplatz. She\'ll recognise me, she says.'],
      after: [
        { if: atLeast('lena_begegnet', 2), t: ['Ich habe bei ihr Kaffee getrunken. Mehrmals! Zwei fünfzig, und ich habe mich noch gefragt, wer Lena ist.', 'I\'d bought coffee from her. More than once! Two fifty, and I was still wondering who Lena might be.'] },
        { t: ['Die Frau mit dem Kaffeerad. Man sieht viel, wenn alle nur auf den Kaffee gucken.', 'The woman with the coffee bike. You see a lot when everyone\'s only looking at the coffee.'] }
      ],
      steps: [
        { type: 'talk', at: 'kollwitzplatz', who: 'kaffeefrau', text: ['Warte am Kollwitzplatz auf Lena', 'Wait for Lena at Kollwitzplatz'], lines: [
          C('Na? Wartest du auf jemanden?', 'Well? Waiting for someone?'),
          ask(
            opt('Ja. Tut mir leid, heute keinen Kaffee.', 'Yes. Sorry, no coffee today.', [C('Schade. Ich hab extra keinen Namen auf den Becher geschrieben.', 'Pity. I deliberately didn\'t write a name on the cup.')]),
            opt('…Kein Name, kein Treffen?', '…No name, no meeting?', [C('Danach hat es das Gespräch nicht gegeben. Du warst schneller als Quast. Der hat drei Jahre gebraucht.', 'And afterwards this call never happened. You were quicker than Quast. It took him three years.')], { fx: { respect: 8 } })
          ),
          ERZ('Der Dampf zischt. Dasselbe Zischen wie am Telefon.', 'The steam hisses. The same hiss as on the phone.')
        ] },
        { type: 'talk', at: 'kollwitzplatz', who: 'lena', text: ['Sprich mit Lena', 'Talk to Lena'], lines: [
          { fx: { set: { lena_enttarnt: true } } },
          L('Setz dich. Zwei fünfzig. Auch heute.', 'Sit down. Two fifty. Even today.'),
          hub(
            opt('Warum das Kaffeerad?', 'Why the coffee bike?', [L('Niemand fragt eine Frau hinter einer Kanne, was sie denkt. Das ist traurig und sehr praktisch.', 'Nobody asks a woman behind a coffee pot what she\'s thinking. It\'s sad, and very convenient.')]),
            opt('Und die elf?', 'And the eleven?', [L('Ich war dort. Mit dem Rad, vor der Tür. Der Elfte ist heute früh aufgewacht. Er wollte Kakao.', 'I was there. With the bike, outside the door. The eleventh woke up this morning. He wanted cocoa.')]),
            opt('Du verkaufst dasselbe Zeug.', 'You sell the same stuff.', [L('Nein. Aber ich verkaufe auch nichts Gutes. Ich rede mir das seit zwölf Jahren mit sauberer Buchführung schön.', 'No. But I don\'t sell anything good either. For twelve years I\'ve been dressing that up with tidy bookkeeping.')]),
            opt('Was machen wir mit Quast?', 'What do we do about Quast?', [L('Quast ist morgen weg, der rennt schon. Die vierzig Kisten rennen nicht. Denk nach, was damit wird.', 'Quast will be gone by tomorrow, he\'s already running. Forty crates don\'t run. Think about what becomes of them.')], { exit: true })
          )
        ] },
        { type: 'chase', from: 'kollwitzplatz', to: 'bernauer', who: 'quast', text: ['Quast hat zugehört! Halt ihn auf', 'Quast was listening! Stop him'] },
        { type: 'talk', who: 'quast', text: ['Stell Quast', 'Corner Quast'], lines: [
          Q('Zwölf Jahre „die Chefin“, und keiner wusste, dass sie Milch schäumt!', 'Twelve years of "the boss lady", and nobody knew she froths milk!'),
          ask(
            opt('Und du hast elf Leute ins Krankenhaus gebracht.', 'And you put eleven people in hospital.', [Q('Ein Rechenfehler.', 'A miscalculation.'), ICH('Genau das sagt sie auch über dich.', 'That\'s exactly what she says about you.')]),
            opt('Verlass die Stadt. Heute.', 'Leave town. Today.', [Q('Und wer sagt mir, dass du mich gehen lässt?', 'And who says you\'ll let me go?'), ICH('Sie. Sie hat Trinkgeld dagelassen.', 'She does. She left a tip.')])
          )
        ] }
      ],
      reward: { dirty: 500, respect: 16, trust: { lena_grosshandel: 2 } }
    },
    {
      title: ['Vierzig Kisten', 'Forty Crates'], when: { jobs: 13 }, need: NACHT,
      note: ['Die Halle am Westhafen steht offen. Lena überlässt es mir. Sie sagt, sie will sehen, wie ich rechne.', 'The warehouse at Westhafen is standing open. Lena is leaving it to me. She says she wants to see how I do my sums.'],
      after: [
        { if: flag('lena_ware', 'vernichtet'), t: ['Vierzig Kisten im Becken, dann der Entsorger, dann nichts mehr. Es hat mich ein kleines Vermögen gekostet. Lena hat mir Zucker in den Kaffee getan, ungefragt.', 'Forty crates into the tank, then the disposal truck, then nothing. It cost me a small fortune. Lena put sugar in my coffee without being asked.'] },
        { if: flag('lena_ware', 'untergeschoben'), t: ['Die Kisten stehen jetzt bei den Rivalen, und jemand hat sie verkauft, bevor die Polizei kam. Im Radio nannten sie eine Zahl. Ich habe umgeschaltet.', 'The crates are with our rivals now, and someone sold them before the police arrived. They gave a number on the radio. I changed the station.'] }
      ],
      steps: [
        { type: 'choice', id: 'lena_ware', at: 'westhafen_halle', who: 'lena', text: ['Entscheide mit Lena über die Ware', 'Decide about the goods with Lena'], lines: [
          L('Weg damit kostet dreitausend, der Entsorger ist verschwiegen und teuer. Weitergeben bringt fünf.', 'Getting rid of it costs three thousand. The disposal man is discreet and expensive. Passing it on brings in five.'),
          ICH('Und was würdest du tun?', 'And what would you do?'),
          L('Ich schäume Milch. Sag du.', 'I froth milk. You say.')
        ], options: [
          { id: 'vernichtet', t: ['Alles weg. Bis zur letzten Tüte.', 'All of it goes. Down to the last bag.'], lines: [
            L('Gut. Dann lügt mein Stempel ab morgen nicht mehr.', 'Good. Then my stamp stops lying from tomorrow.')
          ], fx: { dirty: -3000, perk: 'lenas_wort', trust: { lena_grosshandel: 4 }, respect: 20 } },
          { id: 'untergeschoben', t: ['Stell sie der Ost-Logistik ins Lager. Mit einem Tipp an die Polizei.', 'Put them in Ost-Logistik\'s warehouse. With a tip to the police.'], lines: [
            L('Das sind keine Ziegelsteine. Irgendwer macht die auf, bevor die Polizei kommt.', 'Those aren\'t bricks. Someone will open them before the police get there.'),
            ICH('Dann soll sie sich beeilen.', 'Then the police had better hurry.'),
            ERZ('Lena wischt eine Tasse trocken, die schon trocken ist.', 'Lena dries a cup that is already dry.')
          ], fx: {
            dirty: 5000, perk: 'revierkrieg_ware', strength: { ost_logistik: -18, nordost_holding: -8 }, rel: { ost_logistik: -35, nordost_holding: -15 }, trust: { lena_grosshandel: -2 },
            news: ['Lichtenberg: Nach dem Fund gefährlich gestreckter Ware werden vier Menschen im Krankenhaus behandelt.', 'Lichtenberg: Four people are being treated in hospital after dangerously cut goods were found.']
          } }
        ] },
        { type: 'deliver', if: flag('lena_ware', 'untergeschoben'), ride: { type: 'van', color: '#4f5b66' }, at: 'lichtenberg_bhf', cargo: ['Kisten', 'Crates'], fragile: 0.7, consume: true, text: ['Bring die Kisten unbemerkt nach Lichtenberg', 'Take the crates to Lichtenberg unnoticed'] },
        { type: 'talk', if: flag('lena_ware', 'vernichtet'), at: 'charite', who: 'sanitaeterin', text: ['Sag Maren Bescheid', 'Let Maren know'], lines: [
          M('Seit gestern keiner mehr. Ich habe zum ersten Mal seit Freitag gesessen.', 'Nobody since yesterday. I sat down for the first time since Friday.'),
          ICH('Es kommt auch keiner mehr. Nicht davon.', 'There won\'t be any more. Not from that.'),
          M('Ich frage nicht. Wollen Sie einen Kaffee? Vor der Tür steht seit Neuestem so ein Rad.', 'I won\'t ask. Do you want a coffee? There\'s been a bike outside lately.')
        ] }
      ],
      reward: { respect: 12 }
    }
  ]
};
