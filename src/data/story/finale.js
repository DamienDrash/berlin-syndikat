// KK Reimann und die letzten sieben Tage.
// reimann: vier Begegnungen ab Stufe 2. sieben_tage: eine Woche Spielzeit nach Stufe 5, vier Enden.
// Die Woche zählt ab dem Merker finale_tag (fx.mark), need.since wartet auf den nächsten Kalendertag.
import { says, ICH, ERZ, opt, ask, hub, when, flag, not, any, fx } from './dsl.js';

const R = says('kollegin'), W = says('wieland'), HA = says('hassan'), ME = says('mehmet'), DR = says('dragan'), KA = says('kalle'), L = says('leyla'), O = says('overbeck'), SO = says('sommerfeld'), N = says('nele'), CR = says('crew');
const talk = (at, who, text, lines, extra = {}) => ({ type: 'talk', at, who, text, lines, ...extra });

const reimann = {
  id: 'reimann', who: 'kollegin', title: ['Wer nicht angerufen hat', 'Who Didn\'t Call'],
  chapters: [
    {
      title: ['Elf Leute', 'Eleven People'], when: { tier: 2, jobs: 0 }, need: { hours: [8, 22] },
      note: ['Eine Frau steht bei Hassan und trinkt Tee. Sie hat ihn bezahlt. Mit Beleg.', 'A woman is standing at Hassan\'s drinking tea. She paid for it. And asked for a receipt.'],
      after: ['KK Reimann, LKA. Sie sammelt keine Beweise. Sie sammelt Leute, die nicht angerufen haben.', 'Detective Reimann, state police. She doesn\'t collect evidence. She collects people who didn\'t call.'],
      steps: [
        talk('hassan_kiosk', 'kollegin', ['Sprich mit der Frau an Hassans Kiosk', 'Talk to the woman at Hassan\'s kiosk'], [
          R('Reimann, LKA. Keine Sorge, ich nehme heute niemanden mit. Ich wollte wissen, wie Sie aussehen, wenn Sie nicht rennen.', 'Reimann, state police. Don\'t worry, I\'m not taking anyone in today. I wanted to know what you look like when you\'re not running.'),
          hub(
            opt('Haben Sie etwas gegen mich?', 'Do you have anything on me?', [R('Elf Leute. In dieser Straße, in dieser Woche. Alle haben etwas gesehen, und keiner hat angerufen. Das ist das Einzige, was ich habe. Es ist viel.', 'Eleven people. On this street, this week. They all saw something and none of them called. That\'s all I have. It\'s a lot.')]),
            opt('Was kostet es, dass Sie gehen?', 'What would it cost for you to leave?', [R('Einen Euro achtzig. Für den Tee. Den habe ich aber schon bezahlt.', 'One euro eighty. For the tea. But I\'ve already paid for that.')]),
            opt('Schönen Tag noch.', 'Have a nice day.', [R('Den hatte ich schon. Um halb sieben, für zehn Minuten.', 'I had one. At half past six, for ten minutes.')], { exit: true })
          ),
          R('Ein Tipp, umsonst: Sie wiederholen sich. Das tun alle. Davon lebe ich.', 'Some free advice: you repeat yourself. Everyone does. That\'s how I make my living.')
        ])
      ],
      reward: { respect: 6 }
    },
    {
      title: ['Eisenwaren Wieland', 'Wieland\'s Hardware'], when: { tier: 3, jobs: 0 }, gap: 4, need: { hours: [8, 19] },
      note: ['Reimann hat mir eine Adresse aufgeschrieben. Kein Wort dazu. Ein Laden am Richardplatz.', 'Reimann wrote an address down for me. Not a word with it. A shop on Richardplatz.'],
      after: [
        { if: flag('reimann_wieland', 'geholfen'), t: ['Wieland hat wieder geöffnet. Er verkauft Schrauben einzeln, zu sieben Cent. Ich kaufe manchmal eine.', 'Wieland has opened up again. He sells screws one at a time, seven cents each. Sometimes I buy one.'] },
        { if: flag('reimann_wieland', 'gelassen'), t: ['Der Laden steht noch leer. Ich gehe jetzt immer auf der anderen Seite vorbei.', 'The shop\'s still empty. I always walk past on the other side now.'] }
      ],
      steps: [
        talk('richardplatz', 'wieland', ['Geh zum Laden am Richardplatz', 'Go to the shop on Richardplatz'], [
          W('Wir haben zu. Seit März. Ich komme nur noch zum Fegen.', 'We\'re closed. Since March. I only come in to sweep.'),
          ask(
            opt('Warum haben Sie zugemacht?', 'Why did you close?', [W('Drei junge Leute, jeden Freitag, die Hand auf der Kasse. Ich habe Anzeige erstattet. Dann habe ich sie zurückgezogen. Dann kam keiner mehr. Auch keine Kunden.', 'Three young people, every Friday, with a hand on the till. I reported it. Then I withdrew the report. After that nobody came any more. No customers either.')]),
            opt('Wer hat Sie bedroht?', 'Who threatened you?', [W('Ach, wissen Sie. Die sahen aus wie Sie. Nicht im Gesicht. In den Schuhen.', 'Oh, you know. They looked like you. Not in the face. In the shoes.')])
          ),
          W('Die Kommissarin kommt jeden Monat und kauft eine Schraube. Ich glaube nicht, dass sie etwas baut.', 'The detective comes every month and buys a screw. I don\'t think she\'s building anything.')
        ]),
        { type: 'choice', id: 'reimann_wieland', at: 'richardplatz', who: 'wieland', text: ['Entscheide, was mit dem Laden geschieht', 'Decide what happens to the shop'], lines: [W('Zweitausend, und ich könnte morgen aufmachen. Aber wer gibt einem alten Mann Geld für Schrauben.', 'Two thousand and I could open tomorrow. But who gives an old man money for screws.')], options: [
          { id: 'geholfen', t: ['Ich. Und freitags kommt niemand mehr.', 'I do. And nobody\'s coming on Fridays any more.'], cost: 2000, lines: [W('Von welcher Straßenseite kommen Sie eigentlich? … Nein. Sagen Sie es nicht.', 'Which side of the street are you from, actually? … No. Don\'t tell me.')], fx: { fall: -20, inf: ['neukoelln', 8] } },
          { id: 'gelassen', t: ['Das ist nicht mein Laden.', 'It\'s not my shop.'], lines: [W('Nein. Das sagen alle elf.', 'No. That\'s what all eleven of them say.')], fx: { respect: 4 } }
        ] }
      ],
      reward: { respect: 8 }
    },
    {
      title: ['Allein im Dienst', 'On Duty Alone'], when: { tier: 4, jobs: 0 }, gap: 4, need: { hours: [20, 5] },
      note: ['Jemand aus Moabit hat herumerzählt, dass Reimann heute Nacht ohne Kollegen unterwegs ist. Das wissen jetzt zu viele.', 'Someone from Moabit has been telling people Reimann is out without a partner tonight. Too many people know by now.'],
      after: [
        { if: flag('reimann_hilfe', 'geholfen'), t: ['Ich habe einer Polizistin geholfen. Sie hat sich nicht bedankt. Sie hat mich nur gefragt, warum.', 'I helped a police officer. She didn\'t thank me. She just asked why.'] },
        { if: flag('reimann_hilfe', 'weg'), t: ['Ich bin gegangen. Am nächsten Morgen saß Reimann mit einem Gips im Büro und tippte links.', 'I left. The next morning Reimann was at her desk with her arm in plaster, typing with her left hand.'] }
      ],
      steps: [
        { type: 'choice', id: 'reimann_hilfe', at: 'moabit', who: 'kollegin', text: ['Sieh nach, was in Moabit los ist', 'See what\'s happening in Moabit'], lines: [ERZ('Drei Männer warten neben einer blauen Limousine. Reimann kommt um die Ecke, eine Tüte Brötchen in der Hand. Sie hat dich gesehen. Sie ruft nicht.', 'Three men are waiting beside a blue saloon. Reimann comes round the corner with a bag of rolls in her hand. She\'s seen you. She doesn\'t call out.')], options: [
          { id: 'geholfen', t: ['Dazwischengehen', 'Step in'], lines: [ICH('Heute nicht, Leute.', 'Not tonight, folks.')], fx: { fall: -15 } },
          { id: 'weg', t: ['Umdrehen und gehen', 'Turn round and leave'], lines: [ERZ('Hinter dir fällt eine Tüte Brötchen auf den Gehweg.', 'Behind you a bag of rolls lands on the pavement.')], fx: { fall: -30, heat: 6 } }
        ] },
        { type: 'fight', if: flag('reimann_hilfe', 'geholfen'), at: 'moabit', enemies: { count: 3, hp: 85, weapon: 'none' }, text: ['Halte die drei Männer auf', 'Stop the three men'] },
        talk('moabit', 'kollegin', ['Sprich mit Reimann', 'Talk to Reimann'], [
          R('Zwölf.', 'Twelve.'), ICH('Was?', 'What?'), R('Zwölf Leute haben heute etwas gesehen. Und einer hat etwas getan. Das bringt meine Tabelle durcheinander.', 'Twelve people saw something today. And one of them did something. That messes up my spreadsheet.'),
          ask(
            opt('Warum machen Sie das eigentlich?', 'Why do you do this, anyway?', [R('Weil Herr Wieland freitags zugemacht hat. Man merkt es einer Straße nicht an. Erst fehlt ein Licht.', 'Because Herr Wieland closed on Fridays. You can\'t tell by looking at a street. First there\'s one light missing.')], { fx: { set: { reimann_grund: true } } }),
            opt('Sie sind mir nichts schuldig.', 'You don\'t owe me anything.', [R('Das weiß ich. Ich wollte es nur von Ihnen hören. Brötchen?', 'I know. I just wanted to hear you say it. Bread roll?')])
          )
        ], { if: flag('reimann_hilfe', 'geholfen') })
      ],
      reward: { respect: 12 }
    },
    {
      title: ['Die Wand', 'The Wall'], when: { tier: 4, jobs: 0 }, gap: 4,
      note: ['Eine Vorladung. Handschriftlich steht darunter: „Bringen Sie nichts mit. Ich habe Kaffee.“', 'A summons. Underneath, handwritten: "Don\'t bring anything. I\'ve got coffee."'],
      after: ['Auf ihrer Wand hänge nicht ich. Da hängen die Straßen, mit den Lichtern, die fehlen.', 'I\'m not on her wall. The streets are, with the lights that are missing.'],
      steps: [
        talk('gewahrsam', 'kollegin', ['Geh zu Reimanns Büro', 'Go to Reimann\'s office'], [
          ERZ('Eine Wand voller Fotos. Kein einziges von dir. Nur Schaufenster, bei Nacht.', 'A wall full of photographs. Not a single one of you. Just shop windows, at night.'),
          R('Jeder denkt, er hängt hier. Das ist fast rührend. Das da sind Läden. Hell ist offen. Dunkel ist zu.', 'Everyone thinks they\'re up here. It\'s almost touching. These are shops. Light means open. Dark means closed.'),
          when(flag('reimann_wieland', 'geholfen'), [R('Eins ist wieder angegangen. Richardplatz. Ich habe zweimal nachgesehen.', 'One has come back on. Richardplatz. I checked twice.')]),
          hub(
            opt('Und wie viele davon sind meine Schuld?', 'And how many of those are my fault?', [R('Das ist die erste gute Frage, die hier jemand stellt. Vier. Vielleicht fünf.', 'That\'s the first good question anyone\'s asked in here. Four. Maybe five.')], { fx: { set: { reimann_frage: true } } }),
            opt('Andere sind schlimmer als ich.', 'Others are worse than me.', [R('Ja. Die sagen dasselbe.', 'Yes. They say the same.')]),
            opt('Was wollen Sie von mir?', 'What do you want from me?', [R('Dass Sie am Ende selbst kommen. Ich habe Zeit. Und einen sehr bequemen Stuhl.', 'For you to come in by yourself, in the end. I\'ve got time. And a very comfortable chair.')], { exit: true })
          )
        ])
      ],
      reward: { respect: 10 }
    }
  ]
};

const TAG = (n) => ({ since: ['finale_tag', n] });
const FRIEDE = any(flag('aziz_erbe', 'frieden'), { allies: 3 });
const RAUS = [{ clean: 60000 }, { nachfolge: 70 }];

const sieben = {
  id: 'sieben_tage', who: 'hassan', title: ['Sieben Tage', 'Seven Days'], week: true,
  chapters: [
    {
      title: ['Tag eins: Die Vorladung', 'Day One: The Summons'], when: { tier: 5, jobs: 0 },
      note: ['Hassan hat den Kiosk zugemacht. Am helllichten Tag. Das hat er noch nie getan.', 'Hassan has closed the kiosk. In broad daylight. He\'s never done that.'],
      after: ['In sieben Tagen kommt der Haftbefehl. Reimann hat es mir selbst sagen lassen. Sie will, dass ich mich entscheide, nicht dass ich renne.', 'The arrest warrant comes in seven days. Reimann made sure I knew. She wants me to choose, not to run.'],
      steps: [
        talk('hassan_kiosk', 'hassan', ['Geh zu Hassan', 'Go to Hassan'], [
          HA('Setz dich auf die Kiste. Nein, die andere. Die da ist Tomaten.', 'Sit on the crate. No, the other one. That one\'s tomatoes.'),
          HA('Die Kommissarin war da. Sie hat einen Tee getrunken und einen Zettel hingelegt. Sieben Tage, dann unterschreibt der Richter.', 'The detective was here. She had a tea and left a note. Seven days, then the judge signs.'),
          ask(
            opt('Warum warnt sie mich?', 'Why is she warning me?', [HA('Habe ich auch gefragt. Sie hat gesagt: Wer wegrennt, macht noch mehr Lichter aus.', 'I asked that too. She said: people who run switch off even more lights.')]),
            opt('Wer weiß noch davon?', 'Who else knows?', [HA('Alle. Ich habe es keinem gesagt. Deshalb wissen es alle.', 'Everyone. I didn\'t tell a soul. That\'s why everyone knows.')])
          ),
          when(flag('hassan_heft', 'verbrannt'), [HA('Du hast damals das Heft verbrannt. Die halbe Straße weiß das. Die schuldet dir nichts. Deshalb wird sie kommen.', 'You burned the ledger back then. Half the street knows. They owe you nothing. That\'s why they\'ll come.')], [HA('Die Straße guckt, was du machst. Wie immer. Nur diesmal lange.', 'The street is watching what you do. As always. Just for longer this time.')]),
          fx({ mark: 'finale_tag', news: ['Vor dem Landgericht wird umgebaut. Man rechnet offenbar mit Besuch.', 'They\'re rearranging things outside the district court. Apparently they\'re expecting visitors.'] })
        ])
      ],
      reward: { respect: 10 }
    },
    {
      title: ['Tag zwei: Der Stuhl', 'Day Two: The Chair'], when: { tier: 5, jobs: 0 }, gap: 0, need: { ...TAG(1), hours: [10, 23] },
      note: ['Leyla will mich sprechen. Am Tisch ihres Onkels.', 'Leyla wants to talk to me. At her uncle\'s table.'],
      after: [
        { if: flag('aziz_erbe', 'frieden'), t: ['Der alte Friede hält noch. Leyla hat das Papier laminieren lassen. Sie sagt, Tee sei der größte Feind des Vertrags.', 'The old peace still holds. Leyla had the paper laminated. She says tea is a contract\'s worst enemy.'] },
        { t: ['Der Stuhl ist noch da. Es sitzt nur niemand mehr gegenüber.', 'The chair\'s still there. There\'s just nobody sitting across from it any more.'] }
      ],
      steps: [
        talk('aziz_lokal', 'leyla', ['Triff Leyla im Lokal', 'Meet Leyla at the restaurant'], [
          when(flag('aziz_erbe', 'frieden'), [
            L('Er fragt jeden Morgen, ob das Papier noch gilt. Ich sage ja. Dann frühstückt er.', 'Every morning he asks whether the paper still stands. I say yes. Then he has breakfast.'),
            L('Wenn du willst, rufe ich alle an einen Tisch. Einmal kann ich das noch. Dann ist mein Adressbuch leer.', 'If you want, I\'ll call everyone to one table. I can do that once more. After that my address book is empty.')
          ], [when(flag('aziz_erbe', 'bruch'), [
            L('Ich habe gesagt, du sollst nicht mehr zum Tee kommen. Das gilt. Das hier ist Kaffee.', 'I told you not to come for tea any more. That stands. This is coffee.'),
            L('Du hast das Papier zerrissen. Frag dich, wer dich jetzt anruft, bevor er schießt.', 'You tore up the paper. Ask yourself who\'ll ring you now before they shoot.')
          ], [
            L('Mein Onkel hat früher acht Leute an diesen Tisch bekommen. Mit einem Blatt Papier und Baklava.', 'My uncle once got eight people round this table. With a sheet of paper and baklava.'),
            L('Du hast ihn nie gefragt, wie. Er hätte es dir gern erklärt.', 'You never asked him how. He\'d have liked to explain.')
          ])]),
          ask(
            opt('Was würde er tun?', 'What would he do?', [L('Erst Tee trinken. Dann nachgeben. Dann gewinnen. In der Reihenfolge.', 'First drink tea. Then give way. Then win. In that order.')], { fx: { rel: { all: 6 }, set: { finale_rat: 'nachgeben' } } }),
            opt('Er ist nicht hier. Ich schon.', 'He isn\'t here. I am.', [L('Das hat er mit dreißig auch gesagt. Er hat mir die Narbe gezeigt.', 'He said that too, at thirty. He showed me the scar.')], { fx: { respect: 15, strength: { all: -3 }, set: { finale_rat: 'haerte' } } })
          )
        ])
      ],
      reward: { respect: 10 }
    },
    {
      title: ['Tag drei: Die Akte', 'Day Three: The File'], when: { tier: 5, jobs: 0 }, gap: 0, need: { ...TAG(2), hours: [19, 5] },
      note: ['Reimanns Akte liegt im Archiv in Moabit. Ein Karton, ein Exemplar. Heute Nacht hat dort niemand Dienst, der seinen Namen buchstabieren kann.', 'Reimann\'s file is in the archive in Moabit. One box, one copy. Nobody\'s on duty there tonight who can spell his own name.'],
      after: [
        { if: flag('finale_akte', 'gelesen'), t: ['Ich habe die Akte gelesen und zurückgestellt. Auf der letzten Seite steht: „Kann aufhören. Will vielleicht.“', 'I read the file and put it back. On the last page it says: "Could stop. Might want to."'] },
        { if: flag('finale_akte', 'verbrannt'), t: ['Der Karton brennt nicht gut. Vierhundert Seiten. Reimann wird neu anfangen. Sie hat Übung darin.', 'The box doesn\'t burn well. Four hundred pages. Reimann will start again. She\'s had practice.'] }
      ],
      steps: [
        talk('archiv', 'overbeck', ['Triff Overbeck vor dem Archiv', 'Meet Overbeck outside the archive'], [
          when(flag('overbeck_ende', 'gedeckt'), [O('Ich rufe an, bevor es klingelt. War abgemacht. Zweiter Gang, Karton elf.', 'I ring before they knock. That was the deal. Second aisle, box eleven.')], [
            when(flag('overbeck_ende', 'leine'), [O('Sie haben meinen Ordner, ich habe den Schlüssel. Ein trauriger Tausch. Zweiter Gang, Karton elf.', 'You have my folder, I have the key. A sad sort of trade. Second aisle, box eleven.')], [O('Eigentlich dürfte ich gar nicht hier sein. Horst glaubt, ich hole Dünger. Zweiter Gang, Karton elf.', 'I shouldn\'t be here at all. Horst thinks I\'m fetching fertiliser. Second aisle, box eleven.')])
          ])
        ]),
        { type: 'search', at: 'archiv', radius: 20, guards: 1, text: ['Finde Karton elf', 'Find box eleven'], spots: [
          { key: true, lines: [ERZ('Karton elf. Darauf ein Klebezettel: „Falls Sie das lesen: Bitte wieder zumachen. R.“', 'Box eleven. A sticky note on it: "If you\'re reading this: please close it again. R."')] },
          { lines: [ERZ('Karton zehn. Ein Fahrraddiebstahl von 1994. Vier Ordner. Ungelöst.', 'Box ten. A bicycle theft from 1994. Four folders. Unsolved.')] }
        ] },
        { type: 'choice', id: 'finale_akte', at: 'archiv', who: 'overbeck', text: ['Entscheide, was mit der Akte geschieht', 'Decide what happens to the file'], lines: [O('Vierhundert Seiten. Wissen Sie, wer nicht drinsteht? Alle, die nicht angerufen haben. Die hat sie rausgelassen. Zum Schutz.', 'Four hundred pages. Do you know who isn\'t in there? Everyone who didn\'t call. She left them out. To protect them.')], options: [
          { id: 'gelesen', t: ['Lesen und zurückstellen', 'Read it and put it back'], lines: [O('… Das hätte ich nicht erwartet. Ich hatte schon Streichhölzer gekauft.', '… I didn\'t expect that. I\'d already bought matches.')], fx: { fall: -10 } },
          { id: 'verbrannt', t: ['Verbrennen', 'Burn it'], lines: [O('Dann hat sie morgen einen leeren Karton. Und sehr viel Wut.', 'Then tomorrow she\'ll have an empty box. And a great deal of anger.')], fx: { heat: -25, set: { finale_wut: true } } }
        ] }
      ],
      reward: { respect: 15 }
    },
    {
      title: ['Tag vier: Besuch', 'Day Four: Visitors'], when: { tier: 5, jobs: 0 }, gap: 0, need: { ...TAG(3), hours: [18, 4] },
      note: ['Wer sieben Tage hat, bekommt Besuch von allen, die auf den achten warten.', 'If you\'ve got seven days, you get visits from everyone who\'s waiting for the eighth.'],
      after: [
        { if: { allies: 2 }, t: ['Als sie kamen, stand ich nicht allein vor dem Kiosk. Nachher hat jemand Tee gekocht. Für alle.', 'When they came I wasn\'t standing outside the kiosk alone. Afterwards someone made tea. For everyone.'] },
        { t: ['Der Kiosk steht noch. Hassan hat eine Delle im Rollladen und sagt, die sei schon immer da gewesen.', 'The kiosk\'s still standing. Hassan has a dent in his shutter and says it was always there.'] }
      ],
      steps: [
        talk('hassan_kiosk', 'nele', ['Triff Nele an Hassans Kiosk', 'Meet Nele at Hassan\'s kiosk'], [
          N('Zwei Wagen an der Ecke, Motor läuft. Die wollen sehen, ob hier noch jemand wohnt.', 'Two cars on the corner, engines running. They want to see whether anyone still lives here.'),
          when({ allies: 2 }, [N('Und hinter dir stehen auch welche. Keine Panik. Das sind deine. Einer hat Kuchen dabei.', 'There are some behind you as well. Don\'t panic. They\'re yours. One of them brought cake.'), fx({ set: { finale_helfer: 3 } })], [N('Und hinter dir steht: ich. Ich hoffe, das reicht dir.', 'And behind you there\'s: me. I hope that\'ll do.')])
        ]),
        { type: 'defend', if: { allies: 2 }, at: 'hassan_kiosk', secs: 45, waves: 2, hp: 320, helpers: { flag: 'finale_helfer', max: 3, looks: ['crew', 'r_fahrerin', 'samir'] }, enemies: { count: 3, hp: 90, weapon: 'none' }, text: ['Verteidige den Kiosk mit deinen Verbündeten', 'Defend the kiosk with your allies'] },
        { type: 'defend', if: not({ allies: 2 }), at: 'hassan_kiosk', secs: 60, waves: 3, hp: 300, enemies: { count: 3, hp: 90, weapon: 'none' }, text: ['Verteidige den Kiosk', 'Defend the kiosk'] },
        talk('hassan_kiosk', 'hassan', ['Sieh nach Hassan', 'Check on Hassan'], [
          HA('Mir geht es gut! Dem Kaugummiautomaten nicht.', 'I\'m fine! The gumball machine isn\'t.'),
          ask(
            opt('Es tut mir leid, Hassan.', 'I\'m sorry, Hassan.', [HA('Dir muss nichts leidtun. Du musst nur wissen, was du hier eigentlich verteidigst. Den Kiosk? Oder dich?', 'Nothing to be sorry for. You just need to know what you\'re defending here. The kiosk? Or yourself?')], { fx: { trust: { kiosk_hassan: 2 } } }),
            opt('Die kommen nicht wieder.', 'They won\'t be back.', [HA('Doch. Andere Gesichter, gleiche Schuhe.', 'They will. Different faces, same shoes.')])
          )
        ])
      ],
      reward: { respect: 25 }
    },
    {
      title: ['Tag fünf: Deine Leute', 'Day Five: Your People'], when: { tier: 5, jobs: 0 }, gap: 0, need: { ...TAG(4), hours: [17, 3] },
      note: ['Alle, die mir etwas bedeuten, passen in einen Hinterhof. Ich habe nachgezählt.', 'Everyone who means something to me fits into one back yard. I counted.'],
      after: ['Ich habe gefragt, wer weitermacht, falls ich gehe. Es war lange still. Dann hat jemand die Hand gehoben.', 'I asked who\'d carry on if I went. It was quiet for a long time. Then someone raised a hand.'],
      steps: [
        talk('hassan_hof', 'mehmet', ['Komm in Hassans Hof', 'Come to Hassan\'s yard'], [
          when({ arc: 'mehmet' }, [ME('Wagen 47 steht vor der Tür. Falls du ihn brauchst. Egal, in welche Richtung.', 'Car 47\'s outside. In case you need it. Whichever direction.')], [ME('Ich fahr dich, wohin du willst. Heute ohne Uhr.', 'I\'ll drive you wherever you want. No meter today.')]),
          when({ arc: 'dragan' }, [DR('Das Coupé war das letzte seiner Art. Du bist es nicht. Merk dir das, bevor du etwas Dummes machst.', 'The coupé was the last of its kind. You aren\'t. Remember that before you do something stupid.')]),
          when({ arc: 'kalle' }, [KA('Ich lass keinen rein, der hier nicht hingehört. Und keinen raus, der nicht will.', 'I let nobody in who doesn\'t belong here. And nobody out who doesn\'t want to go.')]),
          when({ arc: 'sommerfeld' }, [SO('Juristisch rate ich Ihnen zum Schweigen. Menschlich: Reden Sie endlich mal.', 'Legally, I advise you to stay silent. Personally: talk to someone for once.')]),
          ERZ('Sie reden durcheinander. Jemand hat Suppe mitgebracht. Für einen Moment ist es nur ein Hof mit Leuten.', 'They all talk at once. Someone\'s brought soup. For a moment it\'s just a yard with people in it.')
        ]),
        talk('hassan_hof', 'crew', ['Sprich mit deiner rechten Hand', 'Talk to your right hand'], [
          when({ nachfolge: 70 }, [CR('Wenn du gehst, mach ich weiter. Anders als du. Leiser. Freitags geht keiner mehr an eine Kasse.', 'If you go, I\'ll carry on. Not like you. Quieter. Nobody puts a hand in a till on Fridays any more.'), CR('Wenn du bleibst, bleib ich auch. Das ist der einfachere Teil.', 'If you stay, I\'ll stay too. That\'s the easier part.'), fx({ heir: true })],
            [CR('Ehrlich? Wenn du gehst, streiten wir uns drei Tage, und dann gehört alles jemand anderem.', 'Honestly? If you go we\'ll fight for three days and then it\'ll all belong to someone else.'), ERZ('Dir fehlt jemand, der das hier tragen würde. Treue kann man nicht an einem Abend nachholen. An zweien vielleicht.', 'There\'s nobody here who\'d carry this on. You can\'t make up for loyalty in one evening. In two, perhaps.')])
        ])
      ],
      reward: { respect: 15, crewLoyal: 6 }
    },
    {
      title: ['Tag sechs: Auf der Brücke', 'Day Six: On the Bridge'], when: { tier: 5, jobs: 0 }, gap: 0, need: { ...TAG(5), hours: [20, 6] },
      note: ['Reimann wartet auf der Oberbaumbrücke. Allein. Sie hat gesagt, sie bringt Brötchen mit.', 'Reimann is waiting on Oberbaumbrücke. Alone. She said she\'d bring rolls.'],
      after: ['Morgen läuft die Zeit ab. Sie hat mir die Hand gegeben. Ich weiß nicht, ob zum Abschied.', 'Time runs out tomorrow. She shook my hand. I don\'t know whether it was goodbye.'],
      steps: [
        talk('oberbaum_west', 'kollegin', ['Triff Reimann auf der Oberbaumbrücke', 'Meet Reimann on Oberbaumbrücke'], [
          when(flag('finale_wut'), [R('Karton elf ist leer. Ich habe heute Nacht vierhundert Seiten aus dem Kopf geschrieben. Es fehlen drei. Die fallen mir noch ein.', 'Box eleven is empty. I wrote four hundred pages from memory last night. Three are missing. They\'ll come back to me.')], [R('Sie haben die Akte wieder zugemacht. Ich habe den Klebezettel vor elf Jahren geschrieben. Sie sind der Erste.', 'You closed the file again. I wrote that sticky note eleven years ago. You\'re the first.')]),
          when(flag('reimann_hilfe', 'geholfen'), [R('Moabit steht auch in der Akte. Auf der Seite, auf der sonst nichts steht.', 'Moabit\'s in the file too. On the page that has nothing else on it.')]),
          hub(
            opt('Was passiert morgen?', 'What happens tomorrow?', [R('Sie entscheiden. Dann entscheide ich. Dann der Richter. Der ist der Einzige, der dafür eine Robe braucht.', 'You decide. Then I decide. Then the judge. He\'s the only one who needs a robe for it.')]),
            opt('Und wenn ich mich stelle?', 'And if I turn myself in?', [R('Dann sage ich aus, dass Sie von selbst gekommen sind. Das ist mehr wert, als Sie glauben. Und Herr Wieland macht freitags wieder auf.', 'Then I\'ll testify that you came of your own accord. That\'s worth more than you think. And Herr Wieland opens on Fridays again.')]),
            opt('Wären Sie enttäuscht, wenn ich gewinne?', 'Would you be disappointed if I won?', [R('Ich wäre am Montag wieder im Büro. Enttäuscht ist etwas für Leute mit Urlaub.', 'I\'d be back in the office on Monday. Disappointment is for people with holidays.')]),
            opt('Bis morgen.', 'See you tomorrow.', [R('Blinken Sie diesmal.', 'Indicate this time.')], { exit: true })
          )
        ])
      ],
      reward: { respect: 10 }
    },
    {
      title: ['Tag sieben', 'Day Seven'], when: { tier: 5, jobs: 0 }, gap: 0, need: TAG(6),
      note: ['Heute. Hassan hat den Tee schon aufgesetzt.', 'Today. Hassan\'s already got the tea on.'],
      after: [
        { if: flag('finale_ende', 'herrschaft'), t: ['Berlin gehört mir. Es fühlt sich an wie eine Wohnung nach dem Umzug. Groß, und jeder Schritt hallt.', 'Berlin is mine. It feels like a flat after you\'ve just moved in. Big, and every step echoes.'] },
        { if: flag('finale_ende', 'friede'), t: ['Neun Unterschriften. Eine davon ist ein Kaffeefleck, aber er zählt.', 'Nine signatures. One of them is a coffee stain, but it counts.'] },
        { if: flag('finale_ende', 'ausstieg'), t: ['Ich habe die Schlüssel übergeben. Danach habe ich dreimal nach ihnen getastet.', 'I handed over the keys. Afterwards I reached for them three times.'] },
        { if: flag('finale_ende', 'fall'), t: ['Der Stuhl war wirklich bequem.', 'The chair really was comfortable.'] }
      ],
      steps: [
        { type: 'choice', id: 'finale_ende', at: 'hassan_kiosk', who: 'hassan', text: ['Entscheide, wie es endet', 'Decide how it ends'], lines: [
          HA('Also. Sieben Tage. Ich habe nicht geschlafen, du hast nicht geschlafen, nur die Tomaten sind reif.', 'So. Seven days. I haven\'t slept, you haven\'t slept, only the tomatoes are ripe.'),
          when(not(FRIEDE), [ERZ('Für einen Frieden fehlt dir jemand, der die anderen an einen Tisch bringt: das Papier von Aziz oder drei Verbündete.', 'For peace you\'d need someone to bring the others to one table: Aziz\'s paper or three allies.')]),
          when(not(RAUS), [ERZ('Um auszusteigen, brauchst du 60.000 € sauberes Geld und jemanden mit mindestens 70 % Treue, der übernimmt.', 'To get out you need €60,000 in clean money and someone with at least 70% loyalty to take over.')]),
          HA('Was sage ich den Leuten, wenn sie nachher fragen?', 'What do I tell people when they ask later?')
        ], options: [
          { id: 'herrschaft', t: ['Dass die Stadt mir gehört.', 'That the city belongs to me.'], lines: [HA('Dann hol sie dir. Am Alex warten sie schon. Alle, die auch gern hätten.', 'Then go and get it. They\'re already waiting at Alex. Everyone else who\'d like it.')] },
          { id: 'friede', if: FRIEDE, t: ['Dass es einen Tisch gibt und Platz für alle.', 'That there\'s a table and room for everyone.'], lines: [HA('Dann brauchst du Baklava. Viel. Leyla weiß Bescheid.', 'Then you\'ll need baklava. A lot. Leyla knows.')] },
          { id: 'ausstieg', if: RAUS, t: ['Dass ich weg bin. Mit Gruß.', 'That I\'ve gone. With my regards.'], lines: [HA('… Gut. Geh, bevor ich etwas Dummes sage. Mehmets Neffe hat ein Boot am Westhafen.', '… Good. Go before I say something stupid. Mehmet\'s nephew has a boat at Westhafen.')] },
          { id: 'fall', t: ['Dass ich selbst hingegangen bin.', 'That I went there myself.'], lines: [HA('Nimm eine Tomate mit. Da drin gibt es keine guten.', 'Take a tomato with you. They don\'t have good ones in there.')] }
        ] },
        // Herrschaft
        { type: 'fight', if: flag('finale_ende', 'herrschaft'), at: 'alex', enemies: { count: 5, hp: 95, boss: 260, weapon: 'none' }, text: ['Setz dich am Alexanderplatz durch', 'Come out on top at Alexanderplatz'] },
        talk('alex', 'nele', ['Sieh dich um', 'Look around'], [N('Es ist keiner mehr da. … Hörst du das? Nichts. Herzlichen Glückwunsch.', 'There\'s nobody left. … Hear that? Nothing. Congratulations.'), fx({ ending: 'herrschaft' })], { if: flag('finale_ende', 'herrschaft') }),
        // Friede
        { type: 'defend', if: flag('finale_ende', 'friede'), at: 'aziz_lokal', secs: 45, waves: 2, hp: 320, enemies: { count: 3, hp: 85, weapon: 'none' }, text: ['Schütze das Treffen, bis alle unterschrieben haben', 'Protect the meeting until everyone has signed'] },
        talk('aziz_lokal', 'leyla', ['Geh zu Leyla an den Tisch', 'Join Leyla at the table'], [L('Alle da. Einer hat den Falschen umarmt, aber wir lassen das so.', 'Everyone\'s here. One of them hugged the wrong person, but we\'re leaving it at that.'), when(flag('aziz_erbe', 'frieden'), [L('Er hat heute früh gefragt, ob das Papier noch gilt. Ich habe gesagt: Es gilt wieder.', 'This morning he asked whether the paper still stands. I said: it stands again.')]), fx({ ending: 'friede' })], { if: flag('finale_ende', 'friede') }),
        // Ausstieg
        { type: 'drive', if: flag('finale_ende', 'ausstieg'), at: 'westhafen', ride: { type: 'taxi', color: '#e8cf8a', tough: 5 }, text: ['Fahr mit Wagen 47 zum Westhafen', 'Drive car 47 to Westhafen'] },
        talk('westhafen', 'crew', ['Übergib die Schlüssel', 'Hand over the keys'], [CR('Der kleine ist für den Tresor. Der große klemmt. Weiß ich alles. Geh.', 'The small one\'s for the safe. The big one sticks. I know all that. Go.'), ERZ('Das Boot riecht nach Diesel und Kaffee. Berlin wird langsam kleiner. Es dauert sehr lange.', 'The boat smells of diesel and coffee. Berlin gets smaller, slowly. It takes a very long time.'), fx({ ending: 'ausstieg' })], { if: flag('finale_ende', 'ausstieg') }),
        // Fall
        talk('landgericht', 'kollegin', ['Geh zum Landgericht', 'Go to the district court'], [R('Sie sind pünktlich.', 'You\'re on time.'), ICH('Ich habe geblinkt.', 'I indicated.'), when(flag('reimann_wieland', 'geholfen'), [R('Herr Wieland hat angerufen. Heute früh. Er wollte aussagen. Für Sie.', 'Herr Wieland called. This morning. He wanted to testify. For you.')], [R('Es hat jemand angerufen. Heute früh. Der Erste seit elf Monaten.', 'Someone called. This morning. The first in eleven months.')]), fx({ ending: 'fall' })], { if: flag('finale_ende', 'fall') })
      ],
      reward: { respect: 50 }
    }
  ]
};

export const FINALE = [reimann, sieben];

// Rückblick: Überschrift und Absätze je Ende, danach zählt ui/endingUi.js jede Entscheidung einzeln auf
export const EPILOG = {
  herrschaft: { title: ['Herrschaft', 'Dominion'], tint: '#b3262e', lines: [
    { t: ['Die Stadt gehört dir. Niemand ruft an, bevor er anklopft. Niemand klopft an.', 'The city is yours. Nobody rings before they knock. Nobody knocks.'] },
    { if: { allies: 1 }, t: ['Deine Verbündeten schicken Blumen. Auf den Karten steht nichts, nur die Uhrzeit, zu der sie abgegeben wurden.', 'Your allies send flowers. There\'s nothing on the cards, only the time they were delivered.'] },
    { t: ['Reimann ist am Montag wieder im Büro. Sie kauft im Eisenwarenladen eine Schraube.', 'Reimann is back in the office on Monday. She buys a screw at the hardware shop.'] }
  ] },
  friede: { title: ['Friede', 'Peace'], tint: '#3f8f86', lines: [
    { t: ['Acht Gruppen, ein Tisch, eine Hausordnung. Punkt eins: Schuhe abputzen.', 'Eight groups, one table, one set of house rules. Rule one: wipe your feet.'] },
    { if: flag('aziz_erbe', 'frieden'), t: ['Aziz hat beim Unterschreiben gefragt, wer du bist. Dann hat er gelacht. Es war ein Witz. Leyla ist sich ziemlich sicher.', 'While signing, Aziz asked who you were. Then he laughed. It was a joke. Leyla is fairly sure.'] },
    { t: ['In der Donaustraße gehen abends mehr Lichter an als aus. Reimann hat eine neue Reihe Fotos angefangen.', 'On Donaustraße more lights come on in the evenings than go off. Reimann has started a new row of photographs.'] }
  ] },
  ausstieg: { title: ['Ausstieg', 'Way Out'], tint: '#d9922c', lines: [
    { t: ['Du wachst auf, und niemand braucht etwas. Das übt man. Es dauert ungefähr ein Jahr.', 'You wake up and nobody needs anything. It takes practice. About a year.'] },
    { t: ['Hassan schickt jeden Monat ein Paket: Tomaten, ein Kassenzettel, kein Brief.', 'Hassan sends a parcel every month: tomatoes, a receipt, no letter.'] },
    { t: ['Dein Stuhl im Hinterzimmer ist besetzt. Wer jetzt darauf sitzt, macht freitags zu.', 'Your chair in the back room is taken. Whoever sits in it now closes on Fridays.'] }
  ] },
  fall: { title: ['Fall', 'Fall'], tint: '#3a659a', lines: [
    { t: ['Reimann hat ausgesagt, dass du von selbst gekommen bist. Der Richter hat zweimal nachgefragt.', 'Reimann testified that you came of your own accord. The judge asked her twice.'] },
    { if: flag('reimann_wieland', 'geholfen'), t: ['Herr Wieland hat dir eine Schraube geschickt. Sie liegt auf dem Fensterbrett. Sie hält nichts, aber sie glänzt.', 'Herr Wieland sent you a screw. It\'s on the windowsill. It holds nothing, but it shines.'] },
    { t: ['Am Tag deiner Entlassung steht Wagen 47 vor dem Tor. Mehmet hat die Uhr laufen lassen, aus Prinzip.', 'On the day you\'re released, car 47 is waiting at the gate. Mehmet left the meter running, on principle.'] }
  ] }
};
