// Acht Rivalen, je drei Begegnungen: kennenlernen, zusammen etwas durchstehen, entscheiden.
// Die Entscheidung heißt immer riv_<kürzel> und kennt drei Wege: besiegt, bund, eingebunden. fx.rival wirkt auf der Karte.
import { says, ICH, ERZ, opt, ask, when, flag, fx, tx } from './dsl.js';

const talk = (at, who, text, lines, extra = {}) => ({ type: 'talk', at, who, text, lines, ...extra });

// Drittes Kapitel: Vorrede, drei Wege, Zweikampf nur auf dem ersten, danach das letzte Wort
function ende({ key, id, who, at, text, lines, besiegt, bund, eingebunden, kampf, danach }) {
  const F = `riv_${key}`, D = `duell_${key}`;
  return [
    { type: 'choice', id: F, at, who, text, lines, options: [
      { id: 'besiegt', t: besiegt.t, lines: besiegt.lines, fx: { rel: { [id]: -40 } } },
      { id: 'bund', t: bund.t, lines: bund.lines, fx: { rival: [id, 'bund'], respect: 25 } },
      { id: 'eingebunden', t: eingebunden.t, lines: eingebunden.lines, if: { tier: 3 }, cost: eingebunden.cost, fx: { rival: [id, 'eingebunden'], respect: 40 } }
    ] },
    { type: 'fight', if: flag(F, 'besiegt'), at, alone: true, duel: D, enemies: { count: kampf.count || 1, hp: kampf.hp || 90, boss: kampf.boss, bossWho: who, bossWeapon: 'faust', weapon: 'none' }, text: kampf.text },
    talk(at, who, ['Hör dir an, was bleibt', 'Hear what\'s left to say'], [
      when(flag(F, 'besiegt'), [
        when(flag(D, 'gewonnen'), [fx({ rival: [id, 'besiegt'], respect: 45 }), ...danach.gewonnen], [fx({ rival: [id, 'gescheitert'], respect: -10 }), ...danach.verloren])
      ]),
      when(flag(F, 'bund'), danach.bund),
      when(flag(F, 'eingebunden'), danach.eingebunden)
    ])
  ];
}
const nach = (key, a, b, c) => [
  { if: flag(`riv_${key}`, 'besiegt'), t: a }, { if: flag(`riv_${key}`, 'bund'), t: b }, { if: flag(`riv_${key}`, 'eingebunden'), t: c }
];
const arc = (key, id, who, title, tier, chapters) => ({
  id: `rivale_${key}`, rival: id, who, title, if: { alive: id },
  chapters: chapters.map((c, i) => ({ ...c, when: { tier: Math.min(5, tier + (i === 2 ? 1 : 0)), jobs: 0 }, gap: i ? 2 : undefined }))
});

const T = says('r_tariq'), Y = says('r_kemal'), B = says('r_rocco'), K = says('r_achim'), V = says('r_viktor'), M = says('r_marek'), H = says('r_helena'), C = says('r_kahlert'), W = says('r_fahrerin');

// --- 1. Tariq Al-Mansoor: führt Buch über Gefallen, nie über Geld -------------------------------------------
const tariq = arc('tariq', 'al_mansoor', 'r_tariq', ['Das Gefallenbuch', 'The Book of Favours'], 2, [
  {
    title: ['Dreihundert Stühle', 'Three Hundred Chairs'],
    note: ['Tariq Al-Mansoor hat mich in seinen Festsaal gebeten. Er hat „bitte“ gesagt. Das macht mir mehr Sorgen als ein Messer.', 'Tariq Al-Mansoor has asked me to his banqueting hall. He said "please". That worries me more than a knife.'],
    after: ['In seinem Buch stehen keine Beträge. Nur Namen und was jemand für jemanden getan hat. Ich stehe jetzt auch drin.', 'There are no sums in his book. Only names and what someone did for someone. I\'m in it now too.'],
    steps: [
      talk('karl_marx_str', 'r_tariq', ['Triff Tariq vor dem Festsaal', 'Meet Tariq outside the banqueting hall'], [
        T('Heute Abend heiraten zwei Leute, die sich wirklich mögen. Das kommt vor. Und mir fehlt ein Lieferwagen.', 'Two people are getting married tonight who actually like each other. It happens. And I\'m a van short.'),
        ask(
          opt('Wofür brauchst du ihn?', 'What do you need it for?', [T('Für dreihundert Stühle. Hast du gedacht, ich frage dich nach etwas anderem?', 'For three hundred chairs. Did you think I\'d ask you for something else?')]),
          opt('Und was zahlst du?', 'And what do you pay?', [T('Ich zahle nicht. Ich schreibe auf. Frag die Leute, was mehr wert ist.', 'I don\'t pay. I write it down. Ask around which is worth more.')])
        )
      ]),
      { type: 'deliver', at: 'richardplatz', ride: { type: 'van', color: '#b5673a' }, fragile: 0.7, score: 'tariq_stuehle', cargo: ['Stühle', 'Chairs'], text: ['Fahr die Stühle zum Richardplatz', 'Take the chairs to Richardplatz'] },
      talk('richardplatz', 'r_tariq', ['Sprich mit Tariq', 'Talk to Tariq'], [
        when({ flag: 'tariq_stuehle', min: 60 }, [T('Kein Kratzer. Die Brautmutter wollte schon weinen, jetzt weint sie aus dem richtigen Grund.', 'Not a scratch. The bride\'s mother was about to cry. Now she\'s crying for the right reason.')], [T('Vierzig wackeln. Ich setze die Onkel darauf, die wackeln auch.', 'Forty of them wobble. I\'ll give them to the uncles, they wobble too.')]),
        T('Seite einundneunzig. Da stehst du jetzt. Ganz oben.', 'Page ninety-one. That\'s where you are now. Right at the top.')
      ])
    ],
    reward: { dirty: 400, respect: 12, rel: { al_mansoor: 10 } }
  },
  {
    title: ['Die leere Zeile', 'The Blank Line'],
    note: ['Jemand hat Tariqs Buch gestohlen. Er klingt am Telefon, als hätte man ihm das Gedächtnis herausgenommen.', 'Someone has stolen Tariq\'s book. On the phone he sounds as if they\'d taken his memory out.'],
    after: ['Ein Neffe wollte seinen eigenen Eintrag löschen. Tariq hat ihn nicht bestraft. Er hat ihm einen Stift gegeben.', 'A nephew wanted to delete his own entry. Tariq didn\'t punish him. He gave him a pen.'],
    steps: [
      { type: 'search', at: 'donaustrasse', radius: 24, text: ['Such das Buch in der Donaustraße', 'Look for the book on Donaustraße'], spots: [
        { key: true, lines: [ERZ('Ein Buchdeckel, nass vom Rinnstein. Innen steht: Wer das findet, hat etwas gut.', 'A book cover, wet from the gutter. Inside it says: whoever finds this is owed a favour.')] },
        { key: true, lines: [ERZ('Drei lose Seiten unter einem Lieferwagen. Auf allen fehlt dieselbe Zeile, mit dem Messer herausgetrennt.', 'Three loose pages under a van. The same line is missing on each, cut out with a knife.')] },
        { lines: [ERZ('Eine Brezel. Sie hat nichts damit zu tun.', 'A pretzel. It has nothing to do with this.')] }
      ] },
      talk('karl_marx_str', 'r_tariq', ['Bring Tariq das Buch', 'Take the book to Tariq'], [
        T('Nur eine Zeile fehlt. Sami. Ich habe ihm mal die Schule bezahlt. Er schämt sich, nicht mehr.', 'Only one line is missing. Sami. I paid for his school once. He\'s ashamed, that\'s all.'),
        ask(
          opt('Lass die Zeile leer.', 'Leave the line blank.', [T('Leer lassen. Das ist das Teuerste, was ich je jemandem geschenkt habe.', 'Leave it blank. That\'s the most expensive present I\'ve ever given anyone.')], { fx: { set: { tariq_zeile: 'leer' }, rel: { al_mansoor: 6 } } }),
          opt('Schreib sie neu. Schulden sind Schulden.', 'Write it again. A debt\'s a debt.', [T('So hat mein Vater geredet. Man hat ihn respektiert. Besucht hat ihn keiner.', 'My father talked like that. People respected him. Nobody visited.')], { fx: { set: { tariq_zeile: 'neu' }, respect: 10 } })
        )
      ])
    ],
    reward: { dirty: 600, respect: 15, rel: { al_mansoor: 8 } }
  },
  {
    title: ['Seite einundneunzig', 'Page Ninety-One'], need: { hours: [16, 24] },
    note: ['Tariq will über die Sonnenallee reden. Ein Tisch, zwei Gläser Tee, und irgendwo stehen seine Leute.', 'Tariq wants to talk about Sonnenallee. One table, two glasses of tea, and his people somewhere nearby.'],
    after: nach('tariq',
      ['Tariq hat das Buch zugeklappt und mir gegeben. „Jetzt schuldest du allen etwas.“', 'Tariq closed the book and handed it to me. "Now you owe everyone something."'],
      ['Auf Seite einundneunzig stehen jetzt zwei Namen nebeneinander. Er hat nicht gesagt, wer wem etwas schuldet.', 'There are two names side by side on page ninety-one now. He didn\'t say who owes whom.'],
      ['Tariq führt den Festsaal weiter, für mich. Das Buch auch. Er liest mir sonntags daraus vor.', 'Tariq still runs the banqueting hall, for me now. The book as well. He reads to me from it on Sundays.']),
    steps: ende({
      key: 'tariq', id: 'al_mansoor', who: 'r_tariq', at: 'karl_marx_str', text: ['Entscheide, wie es mit Tariq weitergeht', 'Decide where you and Tariq go from here'],
      lines: [T('Zwei Leute, eine Straße. Meine Mutter hätte gesagt: Dann stellt einen längeren Tisch hin.', 'Two people, one street. My mother would have said: then get a longer table.'),
        when(flag('tariq_zeile', 'leer'), [T('Du hast damals die Zeile leer gelassen. Deshalb rede ich, bevor ich aufstehe.', 'You left that line blank. That\'s why I\'m talking before I stand up.')], [T('Du hast gesagt, Schulden sind Schulden. Gut. Dann rechnen wir heute.', 'You said a debt\'s a debt. Fine. Then today we do the sums.')])],
      besiegt: { t: ['Die Sonnenallee braucht nur einen Tisch. Meinen.', 'Sonnenallee only needs one table. Mine.'], lines: [T('Schade um den Tee.', 'Pity about the tea.')] },
      bund: { t: ['Ein längerer Tisch. Du links, ich rechts.', 'A longer table. You on the left, me on the right.'], lines: [T('Dann schreibe ich das auf. Zum ersten Mal mit Tinte.', 'Then I\'ll write that down. In ink, for the first time.')] },
      eingebunden: { t: ['Du behältst den Saal und arbeitest für mich.', 'You keep the hall and work for me.'], cost: 12000, lines: [T('Für jemanden. Mit sechzig. … Die Küche bleibt meine.', 'For someone. At sixty. … The kitchen stays mine.')] },
      kampf: { boss: 260, count: 3, text: ['Setz dich gegen Tariq durch', 'Stand your ground against Tariq'] },
      danach: {
        gewonnen: [T('Gut. Nimm das Buch. Und lies es, bevor du jemanden wegschickst.', 'All right. Take the book. And read it before you send anyone away.')],
        verloren: [T('Setz dich, bevor du umfällst. Den Tee gibt es trotzdem. Die Straße nicht.', 'Sit down before you fall down. You still get tea. You don\'t get the street.')],
        bund: [T('Und iss etwas. Mit leerem Magen schließt man bei mir keinen Bund.', 'And eat something. Nobody makes a pact with me on an empty stomach.')],
        eingebunden: [T('Sami macht die Abrechnung. Er kann gut mit leeren Zeilen.', 'Sami does the accounts. He\'s good with blank lines.')]
      }
    }),
    reward: { respect: 15 }
  }
]);

// --- 2. Kemal „Kotti“ Yilmaz: trainiert die D-Jugend und pfeift alles ab ---------------------------------------
const kemal = arc('kemal', 'so36_erben', 'r_kemal', ['Abseits', 'Offside'], 2, [
  {
    title: ['Der Mann mit der Pfeife', 'The Man with the Whistle'], need: { hours: [9, 21] },
    note: ['Am Kotti pfeift einer. Alle bleiben stehen, sogar ein Bus. Das ist Kemal.', 'Someone at Kotti blows a whistle. Everyone stops, even a bus. That\'s Kemal.'],
    after: ['Kemal trainiert zwölf Kinder und dreißig Schläger. Er sagt, die Kinder halten sich an die Regeln.', 'Kemal coaches twelve kids and thirty bruisers. He says the kids stick to the rules.'],
    steps: [
      talk('kotti', 'r_kemal', ['Triff Kemal am Kottbusser Tor', 'Meet Kemal at Kottbusser Tor'], [
        Y('Du stehst auf meinem Platz. Siehst du die Linie? Musst du dir denken.', 'You\'re standing on my pitch. See the line? You have to imagine it.'),
        ask(
          opt('Dann pfeif doch.', 'Go on, blow the whistle.', [Y('Mach ich nur einmal am Tag. Sonst wirkt es nicht. Heute war der Bus dran.', 'I only do it once a day. Otherwise it stops working. Today it was the bus\'s turn.')]),
          opt('Ich such einen Trainer.', 'I\'m looking for a coach.', [Y('Alle suchen einen. Zum Training kommt dann keiner.', 'Everyone is. Then nobody turns up to practice.')])
        ),
        Y('Mein Torwart ist neun und steht am Oranienplatz. Allein. Da sind heute die falschen Leute unterwegs. Holst du ihn?', 'My goalie is nine and he\'s at Oranienplatz. On his own. The wrong crowd is out there today. Will you fetch him?')
      ]),
      { type: 'escort', from: 'oranienplatz', at: 'kotti', who: 'r_torwart', waves: [0.5], enemies: { count: 2, hp: 55, weapon: 'none' }, text: ['Bring den Torwart sicher zum Kotti', 'Get the goalkeeper safely to Kotti'] },
      talk('kotti', 'r_kemal', ['Sprich mit Kemal', 'Talk to Kemal'], [
        says('r_torwart')('Ich hätte das auch allein geschafft.', 'I\'d have managed on my own.'),
        Y('Hätte er. Er hält alles. Nur nicht den Mund.', 'He would. He keeps everything out. Except his nose out of things.')
      ])
    ],
    reward: { dirty: 300, respect: 14, rel: { so36_erben: 10 } }
  },
  {
    title: ['Aufstieg', 'Promotion'],
    note: ['Kemals D-Jugend spielt um den Aufstieg. Der Schiedsrichter hat plötzlich ein neues Auto.', 'Kemal\'s under-13s are playing for promotion. The referee suddenly has a new car.'],
    after: ['Vier zu drei. Kemal hat geweint und behauptet, das sei der Staub vom Aschenplatz.', 'Four–three. Kemal cried and said it was dust from the cinder pitch.'],
    steps: [
      talk('goerli_nord', 'r_kemal', ['Triff Kemal am Görlitzer Park', 'Meet Kemal at Görlitzer Park'], [
        Y('Einer aus Rudow hat den Schiri gekauft. Für Kinderfußball. Weißt du, wie tief man da sinken muss?', 'Someone from Rudow has bought the ref. For kids\' football. Do you know how low you have to sink?'),
        ask(
          opt('Wir kaufen ihn zurück.', 'We\'ll buy him back.', [Y('Dann gewinnen wir, und ich kann den Kleinen nicht in die Augen sehen. Aber gut. Wir gewinnen.', 'Then we win and I can\'t look the kids in the eye. But fine. We win.')], { cost: 500, fx: { set: { kemal_schiri: 'gekauft' } } }),
          opt('Wir folgen ihm und reden mit ihm.', 'We follow him and have a word.', [Y('Reden. Wie Erwachsene. Verrückt. Machen wir.', 'A word. Like adults. Crazy. Let\'s do it.')], { fx: { set: { kemal_schiri: 'geredet' } } })
        )
      ]),
      { type: 'tail', if: flag('kemal_schiri', 'geredet'), from: 'oranienplatz', to: 'kotti', who: 'r_schiri', text: ['Folge dem Schiedsrichter zum Kotti', 'Follow the referee to Kotti'] },
      talk('kotti', 'r_schiri', ['Sprich mit dem Schiedsrichter', 'Talk to the referee'], [
        when(flag('kemal_schiri', 'geredet'), [says('r_schiri')('Sie wollen, dass ich… ehrlich pfeife? Das hat mir noch nie jemand gedroht.', 'You want me to… referee honestly? Nobody\'s ever threatened me with that before.')], [says('r_schiri')('Zwei Angebote für ein Kinderspiel. Ich glaube, ich höre auf damit.', 'Two offers for a children\'s match. I think I\'ll pack this in.')])
      ]),
      talk('goerli_nord', 'r_kemal', ['Sieh dir das Ende des Spiels an', 'Watch the end of the match'], [Y('Schlusspfiff! Hast du das gesehen? Der Kleine hat einen Elfmeter mit dem Gesicht gehalten!', 'Full time! Did you see that? The little one saved a penalty with his face!')])
    ],
    reward: { respect: 18, rel: { so36_erben: 10 } }
  },
  {
    title: ['Verlängerung', 'Extra Time'], need: { hours: [18, 24] },
    note: ['Kemal will das mit dem Kotti klären. Auf dem Platz. Ohne Zuschauer.', 'Kemal wants to settle things about Kotti. On the pitch. No spectators.'],
    after: nach('kemal',
      ['Kemal hat mir die Pfeife gegeben. Ich habe einmal reingepustet. Keiner ist stehen geblieben.', 'Kemal gave me the whistle. I blew it once. Nobody stopped.'],
      ['Am Kotti gilt jetzt: Heimspiel für beide. Kemal nennt es Spielgemeinschaft.', 'The rule at Kotti now: home game for both of us. Kemal calls it a joint team.'],
      ['Kemal steht jetzt bei mir an der Linie. Die Kinder trainieren weiter umsonst, das war seine Bedingung.', 'Kemal is on my touchline now. The kids still train for free, that was his condition.']),
    steps: ende({
      key: 'kemal', id: 'so36_erben', who: 'r_kemal', at: 'kotti', text: ['Entscheide, wie es mit Kemal weitergeht', 'Decide where you and Kemal go from here'],
      lines: [Y('Früher haben wir uns hier um jede Ecke geprügelt. Heute kostet die Ecke dreißig Euro der Quadratmeter, und verprügelt werden wir vom Vermieter.', 'We used to fight over every corner here. Now the corner costs thirty euros a square metre and it\'s the landlord who beats us up.'),
        Y('Also. Einzelkampf, Mannschaft oder Vereinswechsel?', 'So. One on one, same team, or a transfer?')],
      besiegt: { t: ['Einzelkampf. Wer liegt, hat verloren.', 'One on one. First one down loses.'], lines: [Y('Anpfiff.', 'Kick-off.')] },
      bund: { t: ['Mannschaft. Der Kotti ist groß genug.', 'Same team. Kotti\'s big enough.'], lines: [Y('Dann lauf dich warm. Die Wolves haben Auswärtsspiel.', 'Then warm up. The Wolves are playing away.')] },
      eingebunden: { t: ['Vereinswechsel. Ich zahle die Ablöse.', 'A transfer. I\'ll pay the fee.'], cost: 10000, lines: [Y('Und die Kinder bekommen einen Rasen. Einen echten. Schreib das rein.', 'And the kids get a pitch. Real grass. Put that in.')] },
      kampf: { boss: 280, text: ['Gewinne gegen Kemal', 'Beat Kemal'] },
      danach: {
        gewonnen: [Y('Abpfiff… Fair. Ich such mir einen anderen Platz. Den Kleinen sagst du, ich hab gewonnen.', 'Full time… Fair enough. I\'ll find another pitch. Tell the kids I won.')],
        verloren: [Y('Rote Karte. Steh auf, ich ruf dir ein Taxi.', 'Red card. Get up, I\'ll call you a cab.')],
        bund: [Y('Samstag, zehn Uhr, Trikotwäsche. Bündnis heißt, du bist auch mal dran.', 'Saturday, ten o\'clock, washing the kit. An alliance means it\'s your turn too.')],
        eingebunden: [Y('Trainer war ich schon. Jetzt habe ich einen Präsidenten. Der Verein geht vor die Hunde.', 'I\'ve been a coach. Now I\'ve got a chairman. The club\'s going to the dogs.')]
      }
    }),
    reward: { respect: 15 }
  }
]);

// --- 3. Rocco Brenner: Rocker, hört schlecht und hasst Lärm ----------------------------------------------------
const rocco = arc('rocco', 'spree_wolves', 'r_rocco', ['Ruhezeiten', 'Quiet Hours'], 2, [
  {
    title: ['Leise, bitte', 'Quiet, Please'],
    note: ['Vor dem Clubhaus der Spree-Wolves schieben alle ihre Maschinen. Mit ausgeschaltetem Motor. Ich soll zu Rocco.', 'Outside the Spree-Wolves\' clubhouse everyone pushes their bikes. Engines off. I\'ve been called to see Rocco.'],
    after: ['Vierzig Jahre Motorrad, und jetzt pfeift es in Roccos Ohren. Das wissen drei Leute. Ich bin der dritte.', 'Forty years on motorbikes, and now Rocco\'s ears ring. Three people know. I\'m the third.'],
    steps: [
      talk('gesundbrunnen', 'r_rocco', ['Triff Rocco am Gesundbrunnen', 'Meet Rocco at Gesundbrunnen'], [
        B('Red deutlich. Nicht laut. Laut kann jeder.', 'Speak clearly. Not loudly. Anyone can do loud.'),
        ask(
          opt('Was ist mit deinen Ohren?', 'What\'s wrong with your ears?', [B('Nichts. Sie pfeifen. Immer denselben Ton. Ein Es.', 'Nothing. They ring. Always the same note. E flat.')], { fx: { set: { rocco_ohren: true } } }),
          opt('Warum schieben alle?', 'Why is everyone pushing?', [B('Lärmschutz. Steht im Mietvertrag. Offiziell.', 'Noise protection. It\'s in the lease. Officially.')])
        ),
        B('Da fährt einer nachts mit offenem Auspuff um den Block. Keiner von uns. Halt ihn an, bevor ich es tue.', 'Someone drives round the block at night with an open exhaust. Not one of ours. Stop him before I do.')
      ]),
      { type: 'chase', from: 'bernauer', to: 'leopoldplatz', who: 'r_knatterer', car: { type: 'hatch', color: '#d9922c' }, speed: 14, text: ['Stopp den Knatterer', 'Stop the noisy driver'] },
      talk('gesundbrunnen', 'r_rocco', ['Sprich mit Rocco', 'Talk to Rocco'], [B('Hörst du das?', 'Hear that?'), ICH('Nein.', 'No.'), B('Eben. Schön, oder?', 'Exactly. Lovely, isn\'t it?')])
    ],
    reward: { dirty: 700, respect: 14, rel: { spree_wolves: 12 } }
  },
  {
    title: ['Das Rennen, das keiner hört', 'The Race Nobody Hears'], need: { hours: [21, 5] },
    note: ['Rocco fährt jedes Jahr ein Rennen zum Andenken an seinen Bruder. Er will diesmal nicht allein fahren.', 'Every year Rocco rides a race in memory of his brother. This time he doesn\'t want to ride alone.'],
    after: ['An der Ziellinie hat Rocco die Hörgeräte herausgenommen. „Jetzt höre ich ihn besser“, hat er gesagt.', 'At the finish line Rocco took out his hearing aids. "I can hear him better now," he said.'],
    steps: [
      talk('gesundbrunnen', 'r_rocco', ['Triff Rocco am Gesundbrunnen', 'Meet Rocco at Gesundbrunnen'], [
        B('Olli ist vor zwölf Jahren hier losgefahren. Seitdem fahr ich die Strecke zu Ende. Einmal im Jahr, auf dem Fahrrad. Motor geht nicht mehr, wegen der Ohren.', 'Olli set off from here twelve years ago. Since then I finish the ride for him. Once a year, on a bicycle. Can\'t do engines any more, because of my ears.'),
        B('Wenn du das einem erzählst, bist du tot. Also das mit dem Fahrrad.', 'Tell anyone and you\'re dead. About the bicycle, I mean.'),
        ask(opt('Fahren wir um etwas?', 'Are we racing for anything?', [B('Um nichts. Das ist der Punkt.', 'For nothing. That\'s the point.')]), opt('Ich fahr mit.', 'I\'ll ride with you.', [B('Bleib neben mir. Vorne ist es zu still.', 'Stay beside me. It\'s too quiet out front.')]))
      ]),
      { type: 'race', flag: 'rocco_rennen', points: ['gesundbrunnen', 'bernauer'], rivals: [{ who: 'r_rocco', car: { type: 'bike', color: '#26292e' }, speed: 5.6 }], ride: { type: 'bike', color: '#4895ef', tough: 4 }, text: ['Fahr mit Rocco Ollis Strecke zu Ende', 'Finish Olli\'s ride with Rocco'] },
      talk('bernauer', 'r_rocco', ['Halte bei Rocco an', 'Stop next to Rocco'], [
        when(flag('rocco_rennen', 'gewonnen'), [B('Du warst schneller. Olli hätte dich gehasst. Dann hätte er dir ein Bier geholt.', 'You were faster. Olli would have hated you. Then he\'d have got you a beer.')], [B('Danke, dass du mich hast gewinnen lassen. Oder war das echt? Sag\'s nicht.', 'Thanks for letting me win. Or was that real? Don\'t tell me.')])
      ])
    ],
    reward: { respect: 20, rel: { spree_wolves: 12 } }
  },
  {
    title: ['Es-Dur', 'E Flat Major'],
    note: ['Die Wolves wollen in meine Kieze. Rocco hat mich vorher angerufen. Das muss er nicht.', 'The Wolves want my turf. Rocco rang me first. He didn\'t have to.'],
    after: nach('rocco',
      ['Rocco hat die Kutte ausgezogen und gefaltet, ganz ordentlich. Dann ist er gegangen. Zu Fuß.', 'Rocco took off his club vest and folded it, very neatly. Then he left. On foot.'],
      ['Die Wolves fahren jetzt an meinen Ecken vorbei und grüßen. Leise.', 'The Wolves ride past my corners now and nod. Quietly.'],
      ['Rocco leitet meine Werkstätten. Um acht ist Feierabend, wegen der Ohren. Die Leute lieben ihn dafür.', 'Rocco runs my garages. They close at eight because of his ears. The crew loves him for it.']),
    steps: ende({
      key: 'rocco', id: 'spree_wolves', who: 'r_rocco', at: 'gesundbrunnen', text: ['Entscheide, wie es mit Rocco weitergeht', 'Decide where you and Rocco go from here'],
      lines: [B('Meine Jungs wollen Krach. Ich will Ruhe. Rate, wer in der Mehrheit ist.', 'My lads want noise. I want quiet. Guess who\'s in the majority.'),
        when(flag('rocco_ohren'), [B('Du hast nie jemandem von den Ohren erzählt. Das habe ich gehört. Nämlich nichts.', 'You never told anyone about my ears. I heard that. Nothing, I mean.')])],
      besiegt: { t: ['Dann zeig deinen Jungs, wer der Lautere ist.', 'Then show your lads who\'s louder.'], lines: [B('Moment. Ich nehm die Dinger raus. Die waren teuer.', 'Hang on. I\'m taking these out. They were expensive.')] },
      bund: { t: ['Ruhe gibt es nur zu zweit.', 'It takes two to keep the peace.'], lines: [B('Das sag ich denen wörtlich. Klingt wie ein Tattoo.', 'I\'ll tell them that word for word. Sounds like a tattoo.')] },
      eingebunden: { t: ['Komm zu mir. Werkstatt, Feierabend um acht.', 'Come over to me. A garage, and home by eight.'], cost: 15000, lines: [B('Um acht. Schriftlich.', 'By eight. In writing.')] },
      kampf: { boss: 320, count: 2, text: ['Setz dich gegen Rocco durch', 'Stand your ground against Rocco'] },
      danach: {
        gewonnen: [B('Es pfeift nicht mehr. Du hast genau die Stelle getroffen. Danke, glaub ich.', 'The ringing\'s stopped. You hit exactly the right spot. Thanks, I think.')],
        verloren: [B('Hörst du das Pfeifen? Willkommen im Club.', 'Hear that ringing? Welcome to the club.')],
        bund: [B('Und wenn dich nachts einer stört: Ruf an. Lass lange klingeln.', 'And if anyone bothers you at night: ring me. Let it ring for a while.')],
        eingebunden: [B('Die Kutte bleibt an. Aber ich näh deinen Namen innen rein.', 'The vest stays on. But I\'ll sew your name on the inside.')]
      }
    }),
    reward: { respect: 15 }
  }
]);

// --- 4. Achim Kröger: altes West-Berlin, schreibt Briefe mit Füller ---------------------------------------------
const achim = arc('achim', 'kudamm_altmilieu', 'r_achim', ['Hochachtungsvoll', 'Yours Faithfully'], 3, [
  {
    title: ['Ein Brief mit Wachs', 'A Letter Sealed with Wax'],
    note: ['Ein Brief. Mit Füller, mit Siegel. „Hochachtungsvoll, A. Kröger.“ Er lädt zum Kegeln.', 'A letter. Fountain pen, wax seal. "Yours faithfully, A. Kröger." It\'s an invitation to go bowling.'],
    after: ['Kröger siezt jeden, den er bedroht. Mich hat er gesiezt. Zum Abschied hat er mir die Hand gegeben.', 'Kröger is formal with anyone he threatens. He was formal with me. He shook my hand when I left.'],
    steps: [
      talk('nollendorf', 'r_achim', ['Triff Achim Kröger am Nollendorfplatz', 'Meet Achim Kröger at Nollendorfplatz'], [
        K('Sie sind pünktlich. Das ist die halbe Miete. Die andere Hälfte kassiere ich.', 'You\'re punctual. That\'s half the rent. I collect the other half.'),
        ask(
          opt('Schönes Siegel.', 'Nice seal.', [K('Von meinem Vater. Er war Zahnarzt. Mit dem Bohrer war er gefürchteter als ich.', 'My father\'s. He was a dentist. With that drill he was more feared than I am.')]),
          opt('Warum nicht einfach anrufen?', 'Why not just ring?', [K('Weil man einen Brief nicht wegdrücken kann.', 'Because you can\'t hang up on a letter.')])
        ),
        K('Ein Brief an einen alten Freund ist nie angekommen. Der Bote behauptet, er wisse von nichts. Behaupten kann er das sonst gut.', 'A letter to an old friend never arrived. The courier claims he knows nothing. He is usually better at claiming things.')
      ]),
      { type: 'tail', from: 'nollendorf', to: 'nollendorf_sued', who: 'bote', text: ['Folge dem Boten', 'Follow the courier'] },
      talk('nollendorf', 'r_achim', ['Berichte Kröger', 'Report to Kröger'], [
        ICH('Er bringt deine Briefe zu einer alten Dame. Sie liest sie ihm vor. Er kann nicht lesen.', 'He takes your letters to an old lady. She reads them to him. He can\'t read.'),
        K('… Zwanzig Jahre trägt der Mann meine Post. Und schämt sich zwanzig Jahre lang. Das ist meine Schuld, nicht seine.', '… That man has carried my post for twenty years. And been ashamed for twenty years. That is my fault, not his.')
      ])
    ],
    reward: { dirty: 1200, respect: 18, rel: { kudamm_altmilieu: 10 } }
  },
  {
    title: ['Der Automat', 'The Slot Machine'],
    note: ['In Krögers Spielhalle gewinnt seit Wochen immer derselbe. Kröger hält das für unhöflich.', 'The same person has been winning in Kröger\'s arcade for weeks. Kröger considers it impolite.'],
    after: ['Der Gewinner war Krögers eigener Techniker. Er bekam eine Kündigung, vier Seiten, sehr herzlich.', 'The winner was Kröger\'s own technician. He got his notice, four pages, very warm.'],
    steps: [
      { type: 'search', at: 'suedkreuz', radius: 22, text: ['Durchsuch den Hof der Spielhalle', 'Search the yard behind the arcade'], spots: [
        { key: true, lines: [ERZ('Ein Schraubenzieher mit Krögers Monogramm. Er verleiht wohl nicht nur Geld.', 'A screwdriver with Kröger\'s monogram on it. Money isn\'t all he lends, then.')] },
        { key: true, lines: [ERZ('Ein Zettel mit Uhrzeiten. Daneben Beträge. Daneben ein kleines Herz.', 'A note with times on it. Sums next to them. A little heart next to those.')] }
      ] },
      talk('nollendorf', 'r_achim', ['Sprich mit Kröger', 'Talk to Kröger'], [
        K('Mein Techniker. Er spart auf einen Ring. Sagen Sie mir, was sich da gehört.', 'My technician. He is saving up for a ring. Tell me what the proper thing is.'),
        ask(
          opt('Rauswurf. Mit Ring.', 'Sack him. With the ring.', [K('Streng und großzügig. Mein Vater hätte Sie gemocht. Er mochte niemanden.', 'Strict and generous. My father would have liked you. He liked no one.')], { fx: { set: { achim_ring: 'ring' }, rel: { kudamm_altmilieu: 6 } } }),
          opt('Er arbeitet es ab.', 'He works it off.', [K('Vernünftig. Und langweilig. Beides unterschätzt man.', 'Sensible. And dull. People underrate both.')], { fx: { set: { achim_ring: 'arbeit' } } })
        )
      ])
    ],
    reward: { dirty: 1500, respect: 18, rel: { kudamm_altmilieu: 8 } }
  },
  {
    title: ['Mit freundlichen Grüßen', 'With Kind Regards'], need: { hours: [18, 2] },
    note: ['Der zweite Brief. Diesmal ohne „Hochachtungsvoll“. Da steht nur: Kommen Sie.', 'The second letter. No "Yours faithfully" this time. It just says: Come.'],
    after: nach('achim',
      ['Kröger hat mir das Siegel hingelegt. „Verwenden Sie es selten.“ Ich habe es noch nie verwendet.', 'Kröger laid the seal in front of me. "Use it rarely." I\'ve never used it.'],
      ['Wir duzen uns jetzt. Es hat ihn sichtlich Kraft gekostet.', 'We\'re on first-name terms. It visibly cost him.'],
      ['Kröger schreibt jetzt meine Mahnungen. Die Leute zahlen und heben sie auf.', 'Kröger writes my reminders now. People pay up and keep them.']),
    steps: ende({
      key: 'achim', id: 'kudamm_altmilieu', who: 'r_achim', at: 'nollendorf', text: ['Entscheide, wie es mit Kröger weitergeht', 'Decide where you and Kröger go from here'],
      lines: [K('Ich habe Schöneberg vierzig Jahre lang zusammengehalten. Mit Manieren und einem Schlagring. Den Schlagring habe ich fast nie gebraucht.', 'I held Schöneberg together for forty years. With manners and a knuckleduster. I hardly ever needed the knuckleduster.'),
        when(flag('achim_ring', 'ring'), [K('Der junge Mann hat geheiratet. Er hat Ihnen ein Stück Torte aufgehoben. Es ist jetzt sehr hart.', 'The young man got married. He kept you a slice of cake. It is very hard now.')])],
      besiegt: { t: ['Ihre Zeit ist um, Herr Kröger.', 'Your time is up, Herr Kröger.'], lines: [K('Dann bitte nach draußen. Drinnen steht Porzellan.', 'Outside, then, please. There\'s china in here.')] },
      bund: { t: ['Ich brauche jemanden mit Manieren.', 'I need someone with manners.'], lines: [K('Achim. … Nein, wirklich. Sag Achim.', 'Achim. … No, really. Call me Achim.')] },
      eingebunden: { t: ['Schreiben Sie künftig in meinem Namen.', 'From now on, write in my name.'], cost: 22000, lines: [K('Dann brauche ich besseres Papier. Ihr Name ist kürzer als meiner, das spart.', 'Then I\'ll need better paper. Your name is shorter than mine, that saves some.')] },
      kampf: { boss: 260, count: 3, text: ['Setz dich gegen Krögers Leute durch', 'Stand your ground against Kröger\'s people'] },
      danach: {
        gewonnen: [K('Sie haben den Porzellanschrank verschont. Das merke ich mir. Leben Sie wohl.', 'You spared the china cabinet. I shall remember that. Farewell.')],
        verloren: [K('Ich lasse Ihnen einen Wagen rufen. Und die Rechnung für den Aschenbecher.', 'I\'ll have a car called for you. And a bill for the ashtray.')],
        bund: [K('Donnerstags wird gekegelt. Wer absagt, tut es schriftlich.', 'We bowl on Thursdays. Anyone who can\'t come says so in writing.')],
        eingebunden: [K('Mit freundlichen Grüßen. So unterschreibe ich nur bei Leuten, die ich nicht mehr fürchte.', '"With kind regards." I only sign like that to people I no longer fear.')]
      }
    }),
    reward: { respect: 15 }
  }
]);

// --- 5. Viktor Morozov: zählt alles und hebt verlorene Pakete auf -------------------------------------------------
const viktor = arc('viktor', 'ost_logistik', 'r_viktor', ['Unzustellbar', 'Undeliverable'], 3, [
  {
    title: ['Halle vier', 'Warehouse Four'],
    note: ['In Viktors Halle vier lagert nichts, was etwas wert ist. Trotzdem ist sie als einzige beheizt.', 'There\'s nothing worth anything in Viktor\'s warehouse four. It\'s still the only one that\'s heated.'],
    after: ['Viktor sammelt verlorene Pakete. 4.112 Stück. Eins weniger, seit heute.', 'Viktor collects lost parcels. 4,112 of them. One fewer as of today.'],
    steps: [
      talk('herzbergstrasse', 'r_viktor', ['Triff Viktor vor Halle vier', 'Meet Viktor outside warehouse four'], [
        V('Siebenundzwanzig Schritte vom Tor. Du gehst zu schnell. Einundzwanzig.', 'Twenty-seven steps from the gate. You walk too fast. Twenty-one.'),
        V('Hier liegt alles, was nie angekommen ist. Ich stelle es zu, wenn ich Zeit habe. Ich habe nie Zeit.', 'This is everything that never arrived. I deliver it when I have time. I never have time.'),
        ask(
          opt('Warum wirfst du es nicht weg?', 'Why don\'t you throw it away?', [V('Weil jemand darauf wartet. Irgendjemand wartet immer.', 'Because someone is waiting for it. Someone always is.')]),
          opt('Gib mir eins. Ich fahr eh los.', 'Give me one. I\'m driving anyway.', [V('Paket 0017. Zerbrechlich. Neunzehn Jahre alt. Fahr langsam.', 'Parcel 0017. Fragile. Nineteen years old. Drive slowly.')])
        )
      ]),
      { type: 'deliver', at: 'marzahn', ride: { type: 'van', color: '#2f7f8a' }, fragile: 0.9, score: 'viktor_paket', cargo: ['Paket 0017', 'Parcel 0017'], text: ['Stell Paket 0017 in Marzahn zu', 'Deliver parcel 0017 in Marzahn'] },
      talk('herzbergstrasse', 'r_viktor', ['Berichte Viktor', 'Report to Viktor'], [
        ICH('Ein Mann hat aufgemacht. Es war eine Spieluhr. Für seine Tochter. Sie ist jetzt vierundzwanzig.', 'A man opened the door. It was a music box. For his daughter. She\'s twenty-four now.'),
        V('Und?', 'And?'), ICH('Sie spielt noch.', 'It still plays.'), V('… 4.111.', '… 4,111.')
      ])
    ],
    reward: { dirty: 1000, respect: 16, rel: { ost_logistik: 12 } }
  },
  {
    title: ['Inventur', 'Stocktaking'], need: { hours: [20, 6] },
    note: ['Jemand will Halle vier anzünden. Viktor hat ausgerechnet, wann. Er irrt sich selten.', 'Someone wants to burn down warehouse four. Viktor has worked out when. He\'s rarely wrong.'],
    after: ['Kein Paket verbrannt. Viktor hat dreimal gezählt und mir danach die Hand gegeben. Zwei Sekunden lang.', 'Not one parcel burned. Viktor counted three times and then shook my hand. For two seconds.'],
    steps: [
      { type: 'defend', at: 'herzbergstrasse', secs: 50, waves: 3, hp: 260, enemies: { count: 2, hp: 70, weapon: 'none' }, text: ['Verteidige Halle vier', 'Defend warehouse four'] },
      talk('herzbergstrasse', 'r_viktor', ['Sprich mit Viktor', 'Talk to Viktor'], [
        V('Sie kamen vier Minuten zu spät. Unzuverlässig.', 'They were four minutes late. Unreliable.'),
        ask(
          opt('Was ist in deinem Paket?', 'What\'s in your parcel?', [V('… Woher weißt du, dass eins davon meins ist. 0001. Ich mache es nicht auf.', '… How do you know one of them is mine. 0001. I don\'t open it.')], { fx: { set: { viktor_eins: true }, rel: { ost_logistik: 5 } } }),
          opt('Zähl mein Geld genauso gut.', 'Count my money that carefully.', [V('Es ist dreimal gezählt. Es fehlen vierzig Cent. Ich lege sie dazu.', 'It has been counted three times. Forty cents are missing. I\'m adding them.')], { fx: { dirty: 500 } })
        )
      ])
    ],
    reward: { dirty: 1500, respect: 20, rel: { ost_logistik: 10 } }
  },
  {
    title: ['Paket 0001', 'Parcel 0001'],
    note: ['Viktor hat ein Angebot. Er hat es ausgedruckt, dreifach, mit Durchschlag.', 'Viktor has an offer. He\'s printed it out, three copies, with carbon paper.'],
    after: nach('viktor',
      ['Die Hallen gehören mir. Viktor hat nur ein Paket mitgenommen. Nummer eins.', 'The warehouses are mine. Viktor took only one parcel with him. Number one.'],
      ['Seine Laster fahren meine Ware mit. Er berechnet mir nichts, aber er zählt mit.', 'His trucks carry my goods too. He doesn\'t charge me, but he does keep count.'],
      ['Viktor führt mein Lager. Paket 0001 hat er geöffnet. Er hat nicht gesagt, was drin war. Aber er heizt jetzt alle Hallen.', 'Viktor runs my storage. He opened parcel 0001. He didn\'t say what was in it. But he heats all the warehouses now.']),
    steps: ende({
      key: 'viktor', id: 'ost_logistik', who: 'r_viktor', at: 'herzbergstrasse', text: ['Entscheide, wie es mit Viktor weitergeht', 'Decide where you and Viktor go from here'],
      lines: [V('Drei Möglichkeiten. Ich habe sie durchgerechnet. Bei einer verlieren wir beide. Es ist trotzdem die beliebteste.', 'Three options. I\'ve run the numbers. In one of them we both lose. It\'s still the most popular.'),
        when(flag('viktor_eins'), [V('Und niemand vor dir hat nach 0001 gefragt. Das habe ich in keine Spalte bekommen.', 'And nobody before you ever asked about 0001. I couldn\'t find a column for that.')])],
      besiegt: { t: ['Die beliebteste.', 'The popular one.'], lines: [V('Statistisch vorhersehbar.', 'Statistically predictable.')] },
      bund: { t: ['Die, bei der wir beide gewinnen.', 'The one where we both win.'], lines: [V('Option zwei. Elf Prozent wählen sie. Willkommen bei den elf Prozent.', 'Option two. Eleven per cent choose it. Welcome to the eleven per cent.')] },
      eingebunden: { t: ['Rechne ab jetzt für mich.', 'Do your sums for me from now on.'], cost: 25000, lines: [V('Die Summe stimmt. Du hast sie vorher ausgerechnet. Das gefällt mir.', 'The amount is correct. You worked it out beforehand. I like that.')] },
      kampf: { boss: 300, count: 3, text: ['Setz dich gegen Viktors Leute durch', 'Stand your ground against Viktor\'s people'] },
      danach: {
        gewonnen: [V('4.111 Pakete. Stell sie zu. Das ist keine Bitte, das ist der Lagerbestand.', '4,111 parcels. Deliver them. That isn\'t a request, it\'s the inventory.')],
        verloren: [V('Zwei Komma sechs Sekunden. Ich hatte mit vier gerechnet. Geh nach Hause.', 'Two point six seconds. I had expected four. Go home.')],
        bund: [V('Unterschrift hier, hier und hier. Das dritte Blatt ist fürs Archiv. Oder für dich, falls du einsam bist.', 'Sign here, here and here. The third copy is for the archive. Or for you, if you\'re lonely.')],
        eingebunden: [V('Eine Bedingung: Jeden Freitag geht ein Paket raus. Egal, was ist.', 'One condition: every Friday a parcel goes out. No matter what.')]
      }
    }),
    reward: { respect: 15 }
  }
]);

// --- 6. Marek Kowalski: Bootsmann, redet höchstens fünf Wörter am Stück -------------------------------------------
const marek = arc('marek', 'havel_bruderschaft', 'r_marek', ['Fünf Wörter', 'Five Words'], 3, [
  {
    title: ['Wasserstand', 'Water Level'],
    note: ['Marek aus Spandau hat angerufen. Er hat „Komm“ gesagt und aufgelegt.', 'Marek from Spandau rang. He said "Come" and hung up.'],
    after: ['Marek baut Schiffe in Flaschen. Er sagt, da drin redet wenigstens keiner.', 'Marek builds ships in bottles. He says at least nobody talks in there.'],
    steps: [
      talk('spandau', 'r_marek', ['Triff Marek in Spandau', 'Meet Marek in Spandau'], [
        M('Da bist du.', 'You came.'),
        ask(opt('Worum geht es?', 'What\'s this about?', [M('Boot weg. Dieb da lang.', 'Boat gone. Thief went there.')]), opt('(Warten)', '(Wait)', [M('…', '…'), M('Du kannst schweigen. Gut.', 'You can keep quiet. Good.')], { fx: { set: { marek_still: true }, rel: { havel_bruderschaft: 6 } } }))
      ]),
      { type: 'chase', from: 'spandau', to: 'spandau_nord', who: 'r_bootsdieb', text: ['Schnapp den Bootsdieb', 'Catch the boat thief'] },
      talk('spandau', 'r_marek', ['Sprich mit Marek', 'Talk to Marek'], [says('r_bootsdieb')('Ich wollte nur einmal raus auf die Havel. Ein Mal!', 'I just wanted to go out on the Havel once. Just once!'), M('Sonntag. Neun Uhr. Schwimmweste.', 'Sunday. Nine o\'clock. Life jacket.')])
    ],
    reward: { dirty: 900, respect: 15, rel: { havel_bruderschaft: 12 } }
  },
  {
    title: ['Ladung unter Deck', 'Cargo Below Deck'],
    note: ['Marek braucht jemanden, der fährt und nicht fragt. Ich habe trotzdem gefragt. Er hat gelächelt, glaube ich.', 'Marek needs someone who drives and doesn\'t ask. I asked anyway. He smiled, I think.'],
    after: ['In den Kisten war ein ganzes Segelschiff in Einzelteilen. Er baut es seit elf Jahren. Diesmal ohne Flasche.', 'The crates held an entire sailing ship in pieces. He\'s been building it for eleven years. No bottle this time.'],
    steps: [
      { type: 'deliver', at: 'spandau', ride: { type: 'van', color: '#3a6b8a' }, fragile: 0.8, score: 'marek_holz', cargo: ['Kisten', 'Crates'], text: ['Fahr die Kisten nach Spandau', 'Take the crates to Spandau'] },
      talk('spandau', 'r_marek', ['Lade mit Marek ab', 'Unload with Marek'], [
        M('Mast. Ruder. Rest.', 'Mast. Rudder. Rest.'),
        ask(
          opt('Wie soll es heißen?', 'What will you call it?', [M('… Hat keiner gefragt. „Antwort“.', '… Nobody asked before. "Answer".')], { fx: { set: { marek_name: true }, rel: { havel_bruderschaft: 5 } } }),
          opt('Und wo fährst du hin?', 'And where will you sail?', [M('Weg. Dann zurück.', 'Away. Then back.')])
        )
      ])
    ],
    reward: { dirty: 1300, respect: 16, rel: { havel_bruderschaft: 8 } }
  },
  {
    title: ['Leinen los', 'Cast Off'],
    note: ['Marek hat mir geschrieben. Eine Karte, ein Wort: „Reden?“', 'Marek wrote to me. One card, one word: "Talk?"'],
    after: nach('marek',
      ['Marek ist auf sein Schiff gestiegen. Zum Abschied hat er sechs Wörter gesagt. Ich behalte sie für mich.', 'Marek boarded his ship. He said six words when he left. I\'m keeping them to myself.'],
      ['Die Havel gehört ihm, der Rest uns beiden. Der Vertrag passt auf einen Bierdeckel.', 'The Havel is his, the rest belongs to us both. The contract fits on a beer mat.'],
      ['Marek fährt jetzt für mich. Er meldet sich täglich. Mit einem Punkt.', 'Marek sails for me now. He checks in every day. With a full stop.']),
    steps: ende({
      key: 'marek', id: 'havel_bruderschaft', who: 'r_marek', at: 'spandau', text: ['Entscheide, wie es mit Marek weitergeht', 'Decide where you and Marek go from here'],
      lines: [M('Kampf. Bund. Chef.', 'Fight. Pact. Boss.'), when(flag('marek_still'), [M('Du durftest schweigen. Jetzt nicht.', 'You could stay quiet. Not now.')])],
      besiegt: { t: ['Kampf.', 'Fight.'], lines: [M('Hm.', 'Hm.')] },
      bund: { t: ['Bund.', 'Pact.'], lines: [M('Gut.', 'Good.')] },
      eingebunden: { t: ['Chef. Ich.', 'Boss. Me.'], cost: 18000, lines: [M('… Schiff bleibt meins.', '… Ship stays mine.')] },
      kampf: { boss: 300, text: ['Gewinne gegen Marek', 'Beat Marek'] },
      danach: {
        gewonnen: [M('Stark. Pass auf den Fluss auf.', 'Strong. Look after the river.')],
        verloren: [M('Eis. Fürs Auge.', 'Ice. For the eye.')],
        bund: [when(flag('marek_name'), [M('Komm mal mit raus. Auf der „Antwort“.', 'Come out sometime. On the "Answer".')], [M('Komm mal mit raus.', 'Come out sometime.')])],
        eingebunden: [M('Aye.', 'Aye.')]
      }
    }),
    reward: { respect: 15 }
  }
]);

// --- 7. Helena Lindner: Investorin, die in Feedback spricht --------------------------------------------------------
const helena = arc('helena', 'nordost_holding', 'r_helena', ['Auf Augenhöhe', 'At Eye Level'], 3, [
  {
    title: ['Kennenlernformat', 'Getting-to-Know-You Format'], need: { hours: [8, 20] },
    note: ['Eine Einladung zum „lockeren Austausch“ am Kollwitzplatz. Dreißig Minuten, mit Tagesordnung.', 'An invitation to an "informal chat" at Kollwitzplatz. Thirty minutes, with an agenda.'],
    after: ['Helena Lindner droht nicht. Sie „spiegelt Risiken“. Es dauert, bis man merkt, dass es dasselbe ist.', 'Helena Lindner doesn\'t threaten. She "reflects risks". It takes a while to notice it\'s the same thing.'],
    steps: [
      talk('kollwitzplatz', 'r_helena', ['Triff Helena Lindner am Kollwitzplatz', 'Meet Helena Lindner at Kollwitzplatz'], [
        H('Danke, dass du dir den Raum nimmst. Ich würde gern mit einer Wertschätzung beginnen: schöne Jacke.', 'Thank you for making space for this. I\'d like to open with some appreciation: nice jacket.'),
        ask(
          opt('Komm zur Sache.', 'Get to the point.', [H('Direkt. Das schätze ich. Es verletzt mich auch, aber das ist meine Arbeit.', 'Direct. I value that. It also hurts me, but that\'s mine to work on.')]),
          opt('Danke. Schöner Baum.', 'Thanks. Nice tree.', [H('Der ist gepachtet.', 'It\'s leased.')])
        ),
        H('Ein Mitbewerber verteilt Zettel gegen meine Häuser. Finde bitte heraus, wer. Ergebnisoffen.', 'A competitor is handing out flyers against my buildings. Please find out who. With an open mind.')
      ]),
      { type: 'search', at: 'eberswalder', radius: 26, text: ['Finde heraus, woher die Zettel kommen', 'Find out where the flyers come from'], spots: [
        { key: true, lines: [ERZ('„Hier wohnt Frau Albrecht seit 1961.“ Von Hand geschrieben, hundertmal.', '"Frau Albrecht has lived here since 1961." Handwritten, a hundred times.')] },
        { key: true, lines: [ERZ('Ein Klingelschild, frisch poliert: Albrecht. Alle anderen Schilder sind leer.', 'A doorbell plate, freshly polished: Albrecht. All the other plates are blank.')] }
      ] },
      talk('kollwitzplatz', 'r_helena', ['Berichte Helena', 'Report to Helena'], [
        ICH('Kein Mitbewerber. Eine Mieterin. Sie ist vierundachtzig.', 'No competitor. A tenant. She\'s eighty-four.'),
        H('Oh. … Das steht in keiner Präsentation.', 'Oh. … That isn\'t in any of the slides.'),
        ask(
          opt('Lass sie wohnen.', 'Let her stay.', [H('Ein Haus mit einer Frau Albrecht. Man könnte das ein Alleinstellungsmerkmal nennen. Oder anständig.', 'A building with a Frau Albrecht in it. You could call that a selling point. Or decent.')], { fx: { set: { helena_miete: 'bleibt' }, rel: { nordost_holding: 4 } } }),
          opt('Dein Haus, deine Sache.', 'Your building, your business.', [H('Ich nehme das mit. Es fühlt sich schwer an.', 'I\'ll take that away with me. It feels heavy.')], { fx: { set: { helena_miete: 'egal' } } })
        )
      ])
    ],
    reward: { dirty: 1800, respect: 14, rel: { nordost_holding: 10 } }
  },
  {
    title: ['Teambuilding', 'Team Building'],
    note: ['Helenas Leute wollen sie loswerden. Sie nennt das „einen Prozess“. Ich nenne es drei Männer mit Schlagstöcken.', 'Helena\'s people want her gone. She calls it "a process". I call it three men with batons.'],
    after: ['Sie hat nach dem Kampf eine Runde „Was nehmen wir mit?“ gemacht. Mit den Verletzten.', 'After the fight she held a round of "What are our takeaways?" With the injured.'],
    steps: [
      { type: 'escort', from: 'eberswalder', at: 'mauerpark', who: 'r_helena', waves: [0.35, 0.75], enemies: { count: 2, hp: 70, weapon: 'none' }, text: ['Bring Helena sicher zum Mauerpark', 'Get Helena safely to Mauerpark'] },
      talk('mauerpark', 'r_helena', ['Sprich mit Helena', 'Talk to Helena'], [
        H('Das waren meine Teilhaber. Mit denen war ich im Schweigekloster.', 'Those were my partners. I went on a silent retreat with them.'),
        ask(opt('Hat man da nichts geahnt?', 'You didn\'t suspect anything?', [H('Sie haben ja nichts gesagt.', 'Well, they didn\'t say anything.')]), opt('Alles in Ordnung?', 'Are you all right?', [H('Nein. … Danke. Das fragt sonst niemand ohne Fragebogen.', 'No. … Thanks. Nobody usually asks that without a questionnaire.')]))
      ])
    ],
    reward: { dirty: 2200, respect: 18, rel: { nordost_holding: 12 } }
  },
  {
    title: ['Feedbackgespräch', 'Performance Review'], need: { hours: [8, 21] },
    note: ['Helena bittet zum Gespräch. Betreff: „Wir“.', 'Helena would like a word. Subject: "Us".'],
    after: nach('helena',
      ['Sie hat mir zum Abschied eine Bewertung gegeben. Vier von fünf. Der fehlende Punkt war für den Umgangston.', 'She rated me when she left. Four out of five. I lost a point for tone.'],
      ['Wir haben eine Absichtserklärung. Sie wirkt erstaunlich gut gegen Schläger.', 'We have a letter of intent. It works surprisingly well against thugs.'],
      ['Helena leitet meine Häuser. Bei Frau Albrecht klingelt sie jeden Montag, mit Kuchen.', 'Helena manages my buildings. Every Monday she rings Frau Albrecht\'s bell, with cake.']),
    steps: ende({
      key: 'helena', id: 'nordost_holding', who: 'r_helena', at: 'kollwitzplatz', text: ['Entscheide, wie es mit Helena weitergeht', 'Decide where you and Helena go from here'],
      lines: [H('Ich nehme wahr, dass du wächst. In meine Richtung. Das macht etwas mit mir.', 'I notice that you\'re growing. In my direction. That does something to me.'),
        when(flag('helena_miete', 'bleibt'), [H('Frau Albrecht lässt grüßen. Sie nennt mich jetzt Kindchen. Das hat noch kein Investor geschafft.', 'Frau Albrecht sends her regards. She calls me "dear" now. No investor ever managed that.')])],
      besiegt: { t: ['Ich beende das Format.', 'I\'m closing this meeting.'], lines: [H('Dann müssen wir leider in die Umsetzung gehen. Jungs?', 'Then I\'m afraid we\'ll have to move to implementation. Boys?')] },
      bund: { t: ['Partnerschaft. Ohne Powerpoint-Gesicht.', 'A partnership. Without the slideshow smile.'], lines: [H('… Abgemacht. So kurz habe ich noch nie etwas abgemacht.', '… Deal. I\'ve never agreed to anything that quickly.')] },
      eingebunden: { t: ['Du leitest die Häuser. Ich leite dich.', 'You run the buildings. I run you.'], cost: 20000, lines: [H('Flache Hierarchie also. Mit dir obendrauf.', 'A flat hierarchy, then. With you on top of it.')] },
      kampf: { boss: 200, count: 4, text: ['Setz dich gegen Helenas Leute durch', 'Stand your ground against Helena\'s people'] },
      danach: {
        gewonnen: [H('Ich lasse das los. … Nein, tue ich nicht. Aber ich gehe.', 'I\'m letting go of this. … No, I\'m not. But I\'m leaving.')],
        verloren: [H('Was hättest du dir von dir selbst gewünscht? Denk im Liegen darüber nach.', 'What would you have wanted from yourself? Think about it while you\'re lying there.')],
        bund: [H('Und wenn du mich hintergehst, spreche ich das an. Offen. Mit Vorschlaghammer.', 'And if you betray me, I will address it. Openly. With a sledgehammer.')],
        eingebunden: [H('Ein Wunsch noch: Frau Albrecht zahlt weiter ihre alte Miete.', 'One more request: Frau Albrecht keeps paying her old rent.')]
      }
    }),
    reward: { respect: 15 }
  }
]);

// --- 8. Dr. Viktor Kahlert: sammelt Stühle, auf denen jemand Wichtiges saß --------------------------------------------
const kahlert = arc('kahlert', 'city_west', 'r_kahlert', ['Bitte nicht setzen', 'Please Do Not Sit'], 4, [
  {
    title: ['Die Fahrerin', 'The Chauffeur'],
    note: ['Dr. Kahlert empfängt nicht. Er lässt empfangen. Am Savignyplatz wartet seine Fahrerin.', 'Dr Kahlert doesn\'t receive visitors. He has them received. His chauffeur is waiting at Savignyplatz.'],
    after: ['Kahlert sammelt Stühle, auf denen jemand Wichtiges saß. Auf seinen eigenen setzt er sich nie.', 'Kahlert collects chairs on which someone important once sat. He never sits on his own.'],
    steps: [
      talk('savignyplatz', 'r_fahrerin', ['Triff Kahlerts Fahrerin', 'Meet Kahlert\'s chauffeur'], [
        W('Der Doktor möchte Sie prüfen. Er prüft alle. Ich bin seit neun Jahren in der Probezeit.', 'The doctor would like to test you. He tests everyone. I\'ve been on probation for nine years.'),
        ask(opt('Warum bleiben Sie?', 'Why do you stay?', [W('Der Wagen ist gut. Und irgendwer muss ihm ja sagen, wenn die Krawatte schief sitzt.', 'It\'s a good car. And someone has to tell him when his tie\'s crooked.')]), opt('Was soll ich tun?', 'What do I have to do?', [W('Einen Stuhl abholen. Klingt leicht. Alle sagen das.', 'Pick up a chair. Sounds easy. Everyone says that.')]))
      ]),
      { type: 'deliver', at: 'charlottenburg_schloss', ride: { type: 'van', color: '#26292e' }, fragile: 1.1, score: 'kahlert_stuhl', cargo: ['Der Stuhl', 'The chair'], text: ['Bring den Stuhl zum Schloss Charlottenburg', 'Take the chair to Charlottenburg Palace'] },
      talk('charlottenburg_schloss', 'r_kahlert', ['Triff Dr. Kahlert', 'Meet Dr Kahlert'], [
        when({ flag: 'kahlert_stuhl', min: 60 }, [C('Makellos. Auf diesem Stuhl wurde ein Kaiser fotografiert. Er war sehr unglücklich.', 'Flawless. An emperor was photographed on this chair. He was very unhappy.')], [C('Ein Bein ist lose. Wie bei allen, die lange an der Spitze waren.', 'One leg is loose. As with everyone who spent too long at the top.')]),
        C('Wissen Sie, was von Menschen übrig bleibt? Möbel.', 'Do you know what remains of people? Furniture.')
      ])
    ],
    reward: { dirty: 4000, respect: 25, rel: { city_west: 10 } }
  },
  {
    title: ['Der leere Rahmen', 'The Empty Frame'], need: { hours: [19, 4] },
    note: ['Bei Kahlert wurde eingebrochen. Gestohlen wurde ein Foto. Er will es zurück, und er sagt „bitte“.', 'Kahlert\'s been burgled. What they took was a photograph. He wants it back, and he says "please".'],
    after: ['Auf dem Foto ist Kahlert mit sieben. Er sitzt auf einem Küchenhocker. Neben ihm steht eine Frau im Kittel.', 'The photo shows Kahlert aged seven. He\'s sitting on a kitchen stool. Next to him stands a woman in an apron.'],
    steps: [
      { type: 'chase', from: 'savignyplatz', to: 'moabit', who: 'r_dieb', car: { type: 'sports', color: '#7f1d1d' }, speed: 17, text: ['Hol den Dieb ein', 'Catch up with the thief'] },
      talk('savignyplatz', 'r_kahlert', ['Gib Kahlert das Foto', 'Give Kahlert the photo'], [
        C('Haben Sie es angesehen?', 'Did you look at it?'),
        ask(
          opt('Ja. Wer ist die Frau?', 'Yes. Who\'s the woman?', [C('Meine Mutter. Sie hat Treppenhäuser geputzt. Eines davon habe ich später gekauft.', 'My mother. She cleaned stairwells. I later bought one of them.')], { fx: { set: { kahlert_foto: 'ja' }, rel: { city_west: 8 } } }),
          opt('Nein.', 'No.', [C('Sie lügen höflich. Das ist selten geworden.', 'You lie politely. That\'s become rare.')], { fx: { set: { kahlert_foto: 'nein' }, respect: 10 } })
        )
      ])
    ],
    reward: { dirty: 6000, respect: 28, rel: { city_west: 10 } }
  },
  {
    title: ['Der Küchenhocker', 'The Kitchen Stool'], need: { hours: [18, 2] },
    note: ['Kahlert lädt zu sich ein. In die Küche. Die Fahrerin sagt, dort war noch nie jemand.', 'Kahlert has invited me to his home. To the kitchen. His chauffeur says nobody has ever been in there.'],
    after: nach('kahlert',
      ['Das Konsortium ist zerfallen. Die Stühle wurden versteigert. Den Hocker hat die Fahrerin gekauft.', 'The consortium has fallen apart. The chairs were auctioned off. The chauffeur bought the stool.'],
      ['Kahlert und ich teilen uns den Westen. Er hat mir einen Stuhl angeboten. Ich durfte mich sogar setzen.', 'Kahlert and I share the west. He offered me a chair. I was even allowed to sit on it.'],
      ['Kahlert arbeitet für mich. Die Fahrerin ist aus der Probezeit. Er hat ihr die Tür aufgehalten.', 'Kahlert works for me. The chauffeur is off probation. He held the door for her.']),
    steps: ende({
      key: 'kahlert', id: 'city_west', who: 'r_kahlert', at: 'savignyplatz', text: ['Entscheide, wie es mit Kahlert weitergeht', 'Decide where you and Kahlert go from here'],
      lines: [C('Hundertvierzig Stühle, und keiner ist bequem. Ich dachte immer, das läge an den Stühlen.', 'A hundred and forty chairs, and not one of them is comfortable. I always thought it was the chairs.'),
        when(flag('kahlert_foto', 'ja'), [C('Sie haben nach meiner Mutter gefragt. Die Leute fragen sonst nach dem Kaiser.', 'You asked about my mother. People usually ask about the emperor.')])],
      besiegt: { t: ['Ihr Platz ist ab heute frei.', 'As of today, your seat is vacant.'], lines: [C('Dann holen Sie ihn sich. Alle meine Vorgänger waren sehr überrascht.', 'Then come and take it. All my predecessors were very surprised.')] },
      bund: { t: ['Zwei Stühle. Gleich hoch.', 'Two chairs. Same height.'], lines: [C('Gleich hoch. Das wird den Tischler freuen.', 'Same height. The joiner will be delighted.')] },
      eingebunden: { t: ['Sie sitzen künftig neben mir. Etwas tiefer.', 'From now on you sit next to me. A little lower.'], cost: 45000, lines: [C('Auf einem Hocker sieht man die Leute wenigstens an.', 'On a stool you do at least look people in the eye.')] },
      kampf: { boss: 340, count: 4, text: ['Setz dich gegen Kahlerts Leute durch', 'Stand your ground against Kahlert\'s people'] },
      danach: {
        gewonnen: [C('Nun. Setzen Sie sich. Es ist kälter hier oben, als man denkt.', 'Well. Take a seat. It\'s colder up here than you\'d think.')],
        verloren: [W('Der Doktor hat keine Zeit mehr. Kommen Sie, ich fahre Sie nach Hause.', 'The doctor has no more time. Come on, I\'ll drive you home.')],
        bund: [C('Und bitte: nicht kippeln.', 'And please: no tipping the chair back.')],
        eingebunden: [W('Er hat „danke“ gesagt. Zu mir. Was haben Sie mit ihm gemacht?', 'He said "thank you". To me. What did you do to him?')]
      }
    }),
    reward: { respect: 20 }
  }
]);

export const RIVALEN = [tariq, kemal, rocco, achim, viktor, marek, helena, kahlert];
export const rivalChoice = (key) => `riv_${key}`;
export const rivalTitle = (a) => tx(a.title);
