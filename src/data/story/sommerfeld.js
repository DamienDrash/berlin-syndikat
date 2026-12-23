// Dr. Sommerfeld, Anwalt: „Mandantengeheimnis“
import { says, ICH, ERZ, opt, ask, hub, when, flag, NACHT } from './dsl.js';

const S = says('sommerfeld'), R = says('ruediger'), W = says('waechter');

export default {
  id: 'sommerfeld', contact: 'anwalt_sommer', title: ['Mandantengeheimnis', 'Client Privilege'],
  chapters: [
    {
      title: ['Der Umschlag', 'The Envelope'], when: { tier: 3, jobs: 5 }, need: { hours: [8, 18] },
      note: ['Dr. Sommerfeld hat mich „kurz“ ins Landgericht gebeten. Er hat vergessen, das zu berechnen. Es muss ernst sein.', 'Dr. Sommerfeld asked me to "pop by" the regional court. He forgot to bill it. It must be serious.'],
      after: ['Im Umschlag lag kein Geld, das ich hätte zählen können, sondern ein altes Aktenzeichen. Sommerfeld ist beim Lesen weiß geworden. Er hat das Papier sehr ordentlich gefaltet.', 'There was no money to count in the envelope, only an old case number. Sommerfeld went white as he read it. He folded the paper very neatly.'],
      steps: [
        { type: 'talk', at: 'landgericht', who: 'sommerfeld', text: ['Triff Dr. Sommerfeld am Landgericht', 'Meet Dr. Sommerfeld at the regional court'], lines: [
          S('Rein hypothetisch: Jemand schreibt einem Anwalt Briefe. Der Anwalt zahlt. Die Briefe hören nicht auf.', 'Purely hypothetically: someone writes letters to a lawyer. The lawyer pays. The letters don\'t stop.'),
          hub(
            opt('Womit wird der hypothetische Anwalt erpresst?', 'What is the hypothetical lawyer being blackmailed with?', [S('Mit einem Urteil. Es ist neunzehn Jahre alt und rechtskräftig. Das ist nicht dasselbe wie richtig.', 'With a verdict. It is nineteen years old and final. That is not the same as correct.')]),
            opt('Warum nicht zur Polizei?', 'Why not go to the police?', [S('Weil die dann das Urteil lesen.', 'Because then they would read the verdict.')]),
            opt('Was soll ich tun?', 'What do you want me to do?', [S('Hinter der dritten Säule liegt um diese Zeit ein Umschlag. Nehmen Sie ihn, legen Sie meinen hin. Und lesen Sie nicht. Bitte.', 'At this hour there\'s an envelope behind the third pillar. Take it, leave mine. And don\'t read it. Please.')], { exit: true })
          )
        ] },
        { type: 'search', at: 'landgericht', radius: 20, guards: 2, text: ['Tausche die Umschläge, ohne aufzufallen', 'Swap the envelopes without being noticed'], spots: [
          { key: true, lines: [ERZ('Dritte Säule, Spinnweben, ein brauner Umschlag. Die Schrift ist gleichmäßig, wie von jemandem, der viel Zeit zum Üben hatte.', 'Third pillar, cobwebs, a brown envelope. The handwriting is even, like that of someone with a lot of time to practise.')] },
          { lines: [ERZ('Eine Justitia aus Stein. Jemand hat ihr eine Fahrkarte in die Waagschale gelegt.', 'A stone Lady Justice. Someone has put a train ticket in her scales.')] }
        ] },
        { type: 'talk', at: 'kanzlei', who: 'sommerfeld', text: ['Bring den Umschlag in die Kanzlei', 'Take the envelope to the law office'], lines: [
          S('Haben Sie gelesen?', 'Did you read it?'),
          ask(
            opt('Nein.', 'No.', [S('Sie sind höflicher als mein Berufsstand.', 'You\'re more polite than my profession.')], { fx: { set: { sommer_ehrlich: false } } }),
            opt('Ja. Ein Aktenzeichen und ein Name: Kahl.', 'Yes. A case number and a name: Kahl.', [S('…Danke für die Ehrlichkeit. Sie ist in diesem Raum ungewohnt.', '…Thank you for your honesty. It\'s unusual in this room.')], { fx: { set: { sommer_ehrlich: true }, respect: 5 } })
          ),
          S('Die Akte zu dieser Nummer liegt im Archiv am Eichborndamm. Ich brauche sie, bevor er sie findet.', 'The file with that number is in the archive on Eichborndamm. I need it before he finds it.')
        ] }
      ],
      reward: { dirty: 900, respect: 14, trust: { anwalt_sommer: 1 } }
    },
    {
      title: ['Regal 19', 'Shelf 19'], when: { jobs: 7 }, need: NACHT,
      note: ['Das Archiv am Eichborndamm. Nachts dreht ein Wächter seine Runde und redet mit den Akten.', 'The archive on Eichborndamm. At night a watchman does his rounds and talks to the files.'],
      after: ['Rüdiger Kahl, elf Jahre Haft für einen Überfall, den er nicht begangen hat. In der Akte steht ein Zeuge, den niemand gehört hat. Am Rand, mit Füller: „nicht erwähnen, S.“', 'Rüdiger Kahl, eleven years inside for a robbery he didn\'t commit. The file names a witness nobody ever called. In the margin, in fountain pen: "do not mention, S."'],
      steps: [
        { type: 'search', at: 'archiv', radius: 24, guards: 2, guardLook: 'waechter', text: ['Finde die Akte Kahl, ohne gesehen zu werden', 'Find the Kahl file without being seen'], spots: [
          { key: true, lines: [ERZ('Regal 17: Nachbarschaftsstreit wegen eines Hahns, vier Bände. Der Hahn hat gewonnen.', 'Shelf 17: neighbours\' dispute over a cockerel, four volumes. The cockerel won.')] },
          { key: true, lines: [ERZ('Der Schlüssel zum Gitter hängt am Haken, daran ein Schild: Schlüssel zum Gitter.', 'The key to the cage is hanging on a hook, labelled: key to the cage.')] },
          { key: true, lines: [ERZ('Regal 19: Kahl, Rüdiger. Die Akte ist dünn. Zu dünn für elf Jahre.', 'Shelf 19: Kahl, Rüdiger. It\'s a thin file. Too thin for eleven years.')] },
          { lines: [W('Na, ihr zwei? Schön trocken geblieben?', 'Well, you two? Nice and dry?'), ERZ('Er redet mit zwei Aktenordnern. Du atmest nicht.', 'He\'s talking to two folders. You don\'t breathe.')] }
        ] },
        { type: 'talk', phone: true, who: 'sommerfeld', text: ['Ruf Sommerfeld an', 'Call Sommerfeld'], lines: [
          ICH('Ich hab sie. Es gibt einen Zeugen, den keiner gehört hat. Und eine Randnotiz mit S.', 'I\'ve got it. There\'s a witness nobody called. And a note in the margin, signed S.'),
          S('Ich war vierunddreißig. Der Zeuge war betrunken. Ich dachte, er schadet uns.', 'I was thirty-four. The witness was drunk. I thought he would hurt our case.'),
          ask(
            opt('Sie waren sein Verteidiger?', 'You were his defence lawyer?', [S('Ja. Das ist es ja.', 'Yes. That\'s just it.')]),
            opt('Und danach?', 'And afterwards?', [S('Danach habe ich gewonnen. Jeden Prozess. Neunzehn Jahre lang. Man kann sehr fleißig sein, wenn man nicht nachdenken will.', 'Afterwards I won. Every trial. For nineteen years. You can be very industrious when you don\'t want to think.')])
          )
        ] }
      ],
      reward: { dirty: 800, respect: 14, trust: { anwalt_sommer: 1 }, xp: { knacken: 30 } }
    },
    {
      title: ['Tiergarten, Nebel', 'Tiergarten, Fog'], when: { jobs: 10 }, need: { weather: ['nebel'] },
      note: ['Der Erpresser holt sein Geld nur bei Nebel, im Tiergarten. Entweder er ist vorsichtig oder sentimental.', 'The blackmailer only collects in fog, in the Tiergarten. He\'s either careful or sentimental.'],
      after: ['Er ist nicht gerannt wie einer, der etwas gestohlen hat. Er ist gerannt wie einer, der nie wieder eingesperrt werden will.', 'He didn\'t run like someone who had stolen something. He ran like someone who never wants to be locked up again.'],
      steps: [
        { type: 'talk', at: 'neuer_see', who: 'sommerfeld', text: ['Triff Sommerfeld am Neuen See', 'Meet Sommerfeld at Neuer See'], lines: [
          S('Er kommt immer zu Fuß. Er geht sehr langsam, als hätte er dafür bezahlt.', 'He always comes on foot. He walks very slowly, as if he had paid for it.'),
          S('Tun Sie ihm nichts. Das ist keine juristische Bitte.', 'Don\'t hurt him. That isn\'t a legal request.')
        ] },
        { type: 'tail', from: 'tiergarten_weg', to: 'grosser_stern', who: 'ruediger', text: ['Folge dem Mann durch den Nebel', 'Follow the man through the fog'] },
        { type: 'chase', from: 'grosser_stern', to: 'tiergarten_sued', who: 'ruediger', text: ['Er hat dich bemerkt. Hol ihn ein', 'He\'s noticed you. Catch him'] },
        { type: 'talk', who: 'ruediger', text: ['Sprich mit dem Mann', 'Speak to the man'], lines: [
          R('Nicht anfassen! Bitte. Nicht an den Armen.', 'Don\'t touch me! Please. Not my arms.'),
          ICH('Ich fasse Sie nicht an. Rüdiger Kahl?', 'I\'m not touching you. Rüdiger Kahl?'),
          R('Den Namen hat neun Jahre lang keiner gesagt. Drinnen war ich die 4417.', 'Nobody has said that name for nine years. Inside I was 4417.'),
          R('Kommen Sie morgen an den Neuen See. Ohne ihn. Ich laufe nicht mehr weg, ich bin zu müde.', 'Come to Neuer See tomorrow. Without him. I won\'t run again, I\'m too tired.')
        ] }
      ],
      reward: { dirty: 700, respect: 16, trust: { anwalt_sommer: 1 } }
    },
    {
      title: ['4417', '4417'], when: { jobs: 12 }, need: { hours: [9, 18] },
      note: ['Kahl wartet auf einer Bank am Neuen See. Er sagt, er sitzt gern, wenn er jederzeit aufstehen kann.', 'Kahl is waiting on a bench at Neuer See. He says he likes sitting down when he can get up any time.'],
      after: [
        { if: flag('sommer_kahl', 'zugehoert'), t: ['Ich habe eine Stunde zugehört und fast nichts gesagt. Beim Abschied hat er mir die Hand gegeben. Er hat vorher kurz überlegt, wie das geht.', 'I listened for an hour and said almost nothing. When we parted he shook my hand. First he had to think how it\'s done.'] },
        { t: ['Er will das Geld gar nicht. Es liegt alles noch da, in einer Keksdose, jeder Schein. Er wollte nur, dass Sommerfeld jeden Monat an ihn denkt.', 'He doesn\'t even want the money. It\'s all still there in a biscuit tin, every note. He just wanted Sommerfeld to think of him once a month.'] }
      ],
      steps: [
        { type: 'talk', at: 'neuer_see', who: 'ruediger', text: ['Setz dich zu Rüdiger Kahl', 'Sit down with Rüdiger Kahl'], lines: [
          R('Elf Jahre. Die Enten sind dieselben geblieben. Oder sehen so aus.', 'Eleven years. The ducks are the same. Or they look it.'),
          ask(
            opt('Erzählen Sie. Ich hab Zeit.', 'Tell me. I\'ve got time.', [R('Das hat damals auch einer gesagt. Aber er hat dabei auf die Uhr gesehen. Sie nicht.', 'Someone said that to me back then too. But he looked at his watch. You didn\'t.')], { fx: { set: { sommer_kahl: 'zugehoert' }, respect: 5 } }),
            opt('Was wollen Sie von Sommerfeld?', 'What do you want from Sommerfeld?', [R('Direkt. Gut. Dann muss ich nicht so tun, als ginge es um Enten.', 'Straight to it. Good. Then I needn\'t pretend this is about ducks.')], { fx: { set: { sommer_kahl: 'gefragt' } } })
          ),
          hub(
            opt('Wer war der Zeuge?', 'Who was the witness?', [R('Ein Mann, der mit mir in der Kneipe saß. Den ganzen Abend. Er hat sich gemeldet. Mein Anwalt hat gesagt, das lassen wir weg.', 'A man who sat with me in the pub. All evening. He came forward. My lawyer said we\'d leave that out.')]),
            opt('Was hat das mit Ihnen gemacht?', 'What did it do to you?', [R('Meine Tochter war vier. Jetzt ist sie dreiundzwanzig und siezt mich.', 'My daughter was four. Now she\'s twenty-three and calls me Herr Kahl.')]),
            opt('Warum das Geld?', 'Why the money?', [R('Eine Rechnung liest er. Einen Brief hätte er abgeheftet.', 'He reads an invoice. A letter he would have filed.')]),
            opt('Was wäre genug?', 'What would be enough?', [R('Dass es einer laut sagt. In einem Raum mit einem Protokoll.', 'For someone to say it out loud. In a room where it\'s taken down.')], { exit: true })
          )
        ] }
      ],
      reward: { respect: 14, xp: { charisma: 35 } }
    },
    {
      title: ['Im Namen des Volkes', 'In the Name of the People'], when: { jobs: 15 },
      note: ['Die Akte liegt bei mir. Sommerfeld sitzt in der Kanzlei, Kahl am See. Beide warten darauf, was ich damit mache.', 'I have the file. Sommerfeld is at his office, Kahl at the lake. Both are waiting to see what I do with it.'],
      after: [
        { if: flag('sommer_akte', 'aufgerollt'), t: ['„Freispruch.“ Der Richter hat es zweimal gesagt, weil Kahl beim ersten Mal nicht reagiert hat. In der letzten Reihe saß eine junge Frau. Sommerfeld hat seine Robe über den Stuhl gehängt und ist gegangen.', '"Not guilty." The judge said it twice, because Kahl didn\'t react the first time. A young woman sat in the back row. Sommerfeld hung his robe over the chair and left.'] },
        { if: flag('sommer_akte', 'verschwunden'), t: ['Papier brennt schnell. Sommerfeld hat mir versichert, dass er mir nie wieder eine Rechnung stellt. Kahl sitzt weiter am See. Ich nehme jetzt einen anderen Weg.', 'Paper burns quickly. Sommerfeld assured me he\'ll never send me another bill. Kahl still sits by the lake. I take a different path now.'] }
      ],
      steps: [
        { type: 'choice', id: 'sommer_akte', at: 'kanzlei', who: 'sommerfeld', text: ['Entscheide, was mit der Akte geschieht', 'Decide what happens to the file'], lines: [
          S('Wenn Sie das einreichen, bin ich in drei Monaten kein Anwalt mehr. Das ist keine Drohung. Das ist die Berufsordnung.', 'If you submit that, I\'ll no longer be a lawyer in three months. That\'s not a threat. It\'s the code of conduct.'),
          S('Wenn Sie es nicht tun, verteidige ich Sie, solange ich atme. Umsonst. Beides ist mein Ernst.', 'If you don\'t, I\'ll defend you for as long as I breathe. For free. I mean both of those things.'),
          ICH('Und was wollen Sie?', 'And what do you want?'),
          S('Das hat mich lange keiner gefragt.', 'Nobody has asked me that in a long time.')
        ], options: [
          { id: 'aufgerollt', t: ['Die Akte geht ans Gericht. Mit der Randnotiz.', 'The file goes to the court. With the note in the margin.'], lines: [
            S('Gut.', 'Good.'), ERZ('Er sagt es so leise, dass man es für ein Ausatmen halten könnte.', 'He says it so quietly you might take it for a breath.')
          ], fx: { perk: 'wiederaufnahme', respect: 60, trust: { anwalt_sommer: -5 } } },
          { id: 'verschwunden', t: ['Welche Akte?', 'What file?'], lines: [
            S('Ich danke Ihnen.', 'Thank you.'), ERZ('Er dreht den Füller auf, um etwas zu unterschreiben, und legt ihn wieder weg. Es ist derselbe Füller.', 'He uncaps his fountain pen to sign something, then puts it down again. It\'s the same pen.')
          ], fx: { perk: 'sommerfelds_schuld', trust: { anwalt_sommer: 4 } } }
        ] },
        { type: 'talk', at: 'neuer_see', who: 'ruediger', text: ['Geh noch einmal zu Rüdiger Kahl', 'Go and see Rüdiger Kahl once more'], lines: [
          when(flag('sommer_akte', 'aufgerollt'), [
            R('Montag, neun Uhr, Saal zwei. Ich hab mir ein Hemd gekauft.', 'Monday, nine o\'clock, courtroom two. I\'ve bought a shirt.'), ICH('Steht Ihnen.', 'Suits you.'), R('Meine Tochter hat es ausgesucht.', 'My daughter picked it.')
          ], [
            R('Sie haben die Akte gar nicht mehr. Oder?', 'You don\'t have the file any more. Do you?'),
            ask(opt('Nein.', 'No.', [R('Na ja. Die Enten sind ja noch da.', 'Oh well. The ducks are still here.')]), opt('Es tut mir leid.', 'I\'m sorry.', [R('Das ist mehr, als er je gesagt hat. Es reicht nur nicht.', 'That\'s more than he ever said. It just isn\'t enough.')]))
          ])
        ] }
      ],
      reward: { respect: 15 }
    }
  ]
};
