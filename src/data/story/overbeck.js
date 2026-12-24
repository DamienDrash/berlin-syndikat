// KHK Overbeck: „Zwei Akten“
import { says, ICH, ERZ, opt, ask, hub, when, flag, NACHT } from './dsl.js';

const O = says('overbeck'), R = says('kollegin'), G = says('gaertner');

export default {
  id: 'overbeck', contact: 'lka_maulwurf', title: ['Zwei Akten', 'Two Files'],
  chapters: [
    {
      title: ['Ebene minus zwei', 'Level Minus Two'], when: { tier: 4, jobs: 3 }, need: NACHT,
      note: ['Overbeck will sich im Parkhaus treffen. Er hat gesagt: Kommen Sie allein, und lösen Sie um Himmels willen ein Ticket.', 'Overbeck wants to meet in the car park. He said: come alone, and for heaven\'s sake pay for a ticket.'],
      after: ['Es gibt zwei Akten über mich. Die eine kennt das LKA. Die andere hat Overbeck geschrieben, um sich abzusichern. Und die zweite ist weg.', 'There are two files on me. The state police know about one. The other was written by Overbeck, as insurance. And the second one is missing.'],
      steps: [
        { type: 'talk', at: 'parkhaus', who: 'overbeck', text: ['Triff Overbeck am Parkhaus', 'Meet Overbeck at the car park'], lines: [
          O('Haben Sie ein Ticket gezogen?', 'Did you take a ticket?'),
          ask(
            opt('Ja.', 'Yes.', [O('Gut. Die meisten erwischt man wegen so etwas.', 'Good. That\'s what most people get caught for.')]),
            opt('Ich bin zu Fuß hier.', 'I came on foot.', [O('…Das ist verdächtiger, als Sie denken.', '…That\'s more suspicious than you think.')])
          ),
          O('Es gibt zwei Akten über Sie. Die offizielle ist langweilig. Dafür habe ich gesorgt.', 'There are two files on you. The official one is dull. I saw to that.'),
          hub(
            opt('Und die zweite?', 'And the second?', [O('Die ist nicht langweilig. Darin steht, was Sie getan haben. Und was ich nicht getan habe.', 'That one isn\'t dull. It says what you did. And what I didn\'t do.')]),
            opt('Warum schreiben Sie so etwas auf?', 'Why write something like that down?', [O('Damit mir jemand glaubt, falls ich eines Morgens nicht zum Dienst komme.', 'So someone believes me if I don\'t turn up for work one morning.')]),
            opt('Wo ist sie?', 'Where is it?', [O('In meinem Schreibtisch. Bis Dienstag. Seit Dienstag ist dort eine Tafel Schokolade. Ich mag keine Schokolade.', 'In my desk. Until Tuesday. Since Tuesday there\'s been a bar of chocolate there. I don\'t like chocolate.')], { exit: true })
          )
        ] },
        { type: 'hold', at: 'parkhaus', secs: 10, text: ['Eine Streife! Bleib im Schatten, bis sie weg ist', 'A patrol! Stay in the shadows until it\'s gone'] },
        { type: 'talk', who: 'overbeck', phone: true, text: ['Overbeck flüstert ins Telefon', 'Overbeck whispers down the phone'], lines: [
          O('Meine Kollegin Reimann mag Schokolade. Und sie geht neuerdings früher.', 'My colleague Reimann likes chocolate. And she\'s been leaving early lately.'),
          O('Ich kann ihr nicht folgen. Sie kennt meinen Wagen. Sie hat ihn schon zweimal abschleppen lassen.', 'I can\'t follow her. She knows my car. She\'s had it towed twice.')
        ] }
      ],
      reward: { dirty: 1200, respect: 16, trust: { lka_maulwurf: 1 } }
    },
    {
      title: ['Reimann', 'Reimann'], when: { jobs: 5 },
      note: ['Kriminalkommissarin Reimann verlässt um kurz nach fünf den Dienst. Blaue Limousine, fährt exakt fünfzig.', 'Detective Reimann leaves work just after five. Blue saloon, does exactly fifty.'],
      after: [
        { if: flag('overbeck_reimann', 'geredet'), t: ['Reimann hat die Akte nicht. Aber sie weiß, dass es sie gibt. Sie hat mich angesehen wie eine Rechnung, die sie noch prüfen will.', 'Reimann doesn\'t have the file. But she knows it exists. She looked at me like an invoice she still means to check.'] },
        { t: ['Sie sucht selbst danach. Und sie hat gesagt, wo Overbeck seine Sonntage verbringt: in einer Laube in Treptow.', 'She\'s looking for it herself. And she said where Overbeck spends his Sundays: in an allotment hut in Treptow.'] }
      ],
      steps: [
        { type: 'tail', from: 'kanzlei', to: 'schoeneberg_rathaus', who: 'kollegin', car: { type: 'sedan', color: '#2f4f7f' }, ride: { type: 'hatch', color: '#8a8f94' }, text: ['Folge Reimanns Wagen mit Abstand', 'Follow Reimann\'s car at a distance'] },
        { type: 'talk', at: 'schoeneberg_rathaus', who: 'kollegin', text: ['Reimann ist ausgestiegen', 'Reimann has got out'], lines: [
          R('Sie blinken zu früh.', 'You indicate too early.'),
          ICH('Wie bitte?', 'Pardon?'),
          R('Beim Verfolgen. Sie blinken, bevor ich blinke. Das macht nur, wer die Strecke kennt oder nervös ist.', 'When tailing someone. You indicate before I do. Only people who know the route or are nervous do that.'),
          ask(
            opt('Sie suchen auch eine Akte.', 'You\'re looking for a file too.', [R('Ich suche einen Kollegen, der noch weiß, auf welcher Seite er steht. Die Akte wäre ein Anfang.', 'I\'m looking for a colleague who still knows which side he\'s on. The file would be a start.')], { fx: { set: { overbeck_reimann: 'geredet' } } }),
            opt('Ich suche einen Parkplatz.', 'I\'m looking for a parking space.', [R('In Schöneberg? Dann sind Sie wirklich verzweifelt.', 'In Schöneberg? Then you really are desperate.')], { fx: { set: { overbeck_reimann: 'ausgewichen' } } })
          ),
          R('Grüßen Sie ihn. Und fragen Sie, wie es den Tomaten geht. Jeden Sonntag Treptow, seit fünfzehn Jahren, und nie eine mitgebracht.', 'Say hello to him. And ask how the tomatoes are. Every Sunday in Treptow for fifteen years, and he\'s never brought one in.')
        ] }
      ],
      reward: { dirty: 1000, respect: 16, trust: { lka_maulwurf: 1 }, xp: { fahren: 30 } }
    },
    {
      title: ['Kolonie Abendruh', 'Abendruh Allotments'], when: { jobs: 8 }, need: { hours: [7, 20] },
      note: ['Overbecks Laube in Treptow. Laut Reimann bringt er nie Tomaten mit. Laut Overbeck gibt es dort nichts zu sehen. Beides macht mich neugierig.', 'Overbeck\'s hut in Treptow. Reimann says he never brings any tomatoes in. Overbeck says there\'s nothing to see there. Both make me curious.'],
      after: ['Die Akte lag unter dem dritten Gartenzwerg. Overbeck hatte sie selbst versteckt und es dann vergessen wollen. Auf der letzten Seite steht mein Name neben seinem.', 'The file was under the third garden gnome. Overbeck had hidden it himself and then tried to forget. On the last page my name is next to his.'],
      steps: [
        { type: 'talk', at: 'treptow_laube', who: 'gaertner', text: ['Sprich mit dem Nachbarn der Laube', 'Talk to the neighbour at the allotments'], lines: [
          G('Hecke eins fünfundzwanzig! Eins fünfundzwanzig, nicht eins dreißig! Sind Sie vom Vorstand?', 'Hedges one metre twenty-five! Twenty-five, not thirty! Are you from the committee?'),
          ask(
            opt('Ja. Wir prüfen Zwerge.', 'Yes. We\'re inspecting gnomes.', [G('Endlich! Der Overbeck hat vier. Drei sind erlaubt. Den dritten rückt er jeden Sonntag. Wer rückt denn einen Zwerg?', 'At last! Overbeck has four. Three are allowed. He moves the third one every Sunday. Who moves a gnome?')], { fx: { respect: 4 } }),
            opt('Nein. Schöne Dahlien.', 'No. Lovely dahlias.', [G('Nicht wahr? Der Overbeck hat nur Zwerge. Und Tomaten, die keine werden. Und er rückt immer an dem dritten Zwerg herum.', 'Aren\'t they? Overbeck\'s only got gnomes. And tomatoes that never come to anything. And he\'s always moving that third gnome.')])
          )
        ] },
        { type: 'search', at: 'treptow_laube', radius: 20, text: ['Durchsuche Overbecks Garten', 'Search Overbeck\'s garden'], spots: [
          { key: true, lines: [ERZ('Erster Zwerg: Schubkarre. Darunter ein Zettel: „Nein.“', 'First gnome: wheelbarrow. Under it, a note: "No."')] },
          { key: true, lines: [ERZ('Zweiter Zwerg: Laterne. Darunter: „Auch nicht.“ Er hat also mit Besuch gerechnet.', 'Second gnome: lantern. Under it: "Not here either." So he was expecting visitors.')] },
          { key: true, lines: [ERZ('Dritter Zwerg: schlafend. Darunter eine Plastiktüte, darin ein grauer Ordner. Auf dem Etikett: Tomaten.', 'Third gnome: asleep. Under it a plastic bag, inside it a grey folder. The label says: Tomatoes.')] },
          { lines: [ERZ('Die Tomaten sind echt. Sie sind nur sehr, sehr klein.', 'The tomatoes are real. They\'re just very, very small.')] }
        ] },
        { type: 'talk', phone: true, who: 'overbeck', text: ['Ruf Overbeck an', 'Call Overbeck'], lines: [
          ICH('Dritter Zwerg.', 'Third gnome.'),
          O('…Ich hatte gehofft, ich hätte sie verbrannt.', '…I was hoping I\'d burned it.'),
          O('Behalten Sie sie. Vorerst. Ich muss Sie um etwas bitten, und es wird Ihnen nicht gefallen.', 'Hold on to it. For now. I have to ask you something, and you won\'t like it.')
        ] }
      ],
      reward: { dirty: 1000, respect: 16, kompromat: 1, trust: { lka_maulwurf: 1 } }
    },
    {
      title: ['Kollege Schmidt', 'Officer Schmidt'], when: { jobs: 11 }, need: { hours: [21, 4] },
      note: ['Heute Nacht gibt es eine Razzia. Overbeck braucht jemanden, der im Wagen sitzt und nichts sagt. Ich heiße Schmidt. Alle heißen Schmidt.', 'There\'s a raid tonight. Overbeck needs someone to sit in the car and say nothing. My name is Schmidt. Everyone\'s name is Schmidt.'],
      after: [
        { if: flag('overbeck_razzia', 'geschwiegen'), t: ['Ich habe den Mund gehalten und einen Karton getragen. Ein junger Polizist hat mir einen Müsliriegel angeboten. Ich denke öfter daran, als mir lieb ist.', 'I kept my mouth shut and carried a box. A young officer offered me a cereal bar. I think about it more than I\'d like.'] },
        { if: flag('overbeck_razzia', 'gewarnt'), t: ['Ein Anruf, zehn Minuten vorher. Als wir ankamen, war die Halle gefegt. Overbeck hat nichts gesagt. Er hat nur das Radio lauter gemacht.', 'One call, ten minutes earlier. When we arrived the warehouse had been swept clean. Overbeck said nothing. He just turned up the radio.'] }
      ],
      steps: [
        { type: 'talk', at: 'gewahrsam', who: 'overbeck', text: ['Melde dich bei Overbeck am Tempelhofer Damm', 'Report to Overbeck on Tempelhofer Damm'], lines: [
          O('Jacke. Mütze. Sie sind Schmidt, vom Abschnitt 44, und Sie haben Halsschmerzen.', 'Jacket. Cap. You\'re Schmidt from Station 44, and you\'ve got a sore throat.'),
          hub(
            opt('Warum ich?', 'Why me?', [O('Weil in der Halle ein Mann sitzt, der mich kennt. Wenn er redet, sind wir beide dran. Sie erkennen ihn, ich nicht.', 'Because there\'s a man in that warehouse who knows me. If he talks we\'re both finished. You\'d recognise him, I wouldn\'t.')]),
            opt('Und wenn mich jemand etwas fragt?', 'And if someone asks me something?', [O('Dann seufzen Sie. Das machen alle.', 'Then sigh. Everybody does.')]),
            opt('Fahren wir.', 'Let\'s go.', [O('Anschnallen. Wir sind die Polizei.', 'Seat belt. We\'re the police.')], { exit: true })
          ),
          ask(
            opt('(Unauffällig eine Nachricht schicken und die Halle warnen)', '(Quietly send a message and warn the warehouse)', [ERZ('Zwei Wörter. Gesendet. Overbeck sieht aus dem Fenster, sehr genau.', 'Two words. Sent. Overbeck looks out of the window, very intently.')], { fx: { set: { overbeck_razzia: 'gewarnt' }, dirty: 1500, rel: { ost_logistik: 15 } } }),
            opt('(Das Telefon ausschalten)', '(Switch off your phone)', [O('Danke.', 'Thank you.')], { fx: { set: { overbeck_razzia: 'geschwiegen' }, trust: { lka_maulwurf: 1 } } })
          )
        ] },
        { type: 'drive', ride: { type: 'police', color: '#dfe3e6' }, at: 'herzbergstrasse', text: ['Fahr mit im Einsatz zur Herzbergstraße', 'Drive with the convoy to Herzbergstraße'] },
        { type: 'search', at: 'herzbergstrasse', radius: 22, text: ['Finde den Mann, bevor er redet', 'Find the man before he talks'], spots: [
          { key: true, lines: [
            when(flag('overbeck_razzia', 'gewarnt'), [ERZ('Ein gefegter Boden, ein Besen, noch feucht. Und eine Kaffeekanne, sehr heiß.', 'A swept floor, a broom, still damp. And a coffee pot, very hot.')], [ERZ('Er sitzt hinter den Paletten, die Hände über dem Kopf. „Schmidt?“, fragt er. Du seufzt.', 'He\'s sitting behind the pallets, hands over his head. "Schmidt?" he asks. You sigh.')])
          ] },
          { key: true, lines: [ERZ('Ein Hinterausgang. Er quietscht, wenn man ihn langsam öffnet, und schweigt, wenn man es schnell tut.', 'A back door. It squeaks if you open it slowly and stays silent if you do it fast.')] }
        ] },
        { type: 'talk', at: 'herzbergstrasse', who: 'kollegin', text: ['Reimann kommt auf dich zu', 'Reimann is coming towards you'], lines: [
          R('Schmidt, ja? Abschnitt 44?', 'Schmidt, is it? Station 44?'),
          ask(
            opt('(Seufzen)', '(Sigh)', [R('Das machen da alle. Gute Besserung, Schmidt. Und blinken Sie später.', 'They all do that there. Get well soon, Schmidt. And indicate later.')]),
            opt('Halsschmerzen.', 'Sore throat.', [R('Schokolade hilft. Oder schweigen. Sie machen das ganz gut.', 'Chocolate helps. Or keeping quiet. You\'re quite good at it.')])
          )
        ] }
      ],
      reward: { dirty: 1400, respect: 20, trust: { lka_maulwurf: 1 } }
    },
    {
      title: ['Tomaten', 'Tomatoes'], when: { jobs: 15 },
      note: ['Reimann reicht morgen ihren Bericht ein. Overbeck wartet an der Laube. In meiner Tasche ist ein Ordner mit der Aufschrift Tomaten.', 'Reimann submits her report tomorrow. Overbeck is waiting at the allotments. In my bag is a folder labelled Tomatoes.'],
      after: [
        { if: flag('overbeck_ende', 'fallen'), t: ['Overbeck hat selbst angerufen und seinen Dienstgrad genannt, dann seinen Namen, dann alles. Meinen nicht. Der Ordner ist Asche. Horst gießt jetzt die Tomaten.', 'Overbeck made the call himself and gave his rank, then his name, then everything. Not my name. The folder is ash. Horst waters the tomatoes now.'] },
        { if: flag('overbeck_ende', 'gedeckt'), t: ['Reimann bekam eine Akte mit sechzig Seiten über Tomaten. Sie hat sie gelesen, alle. Sie wartet. Overbeck auch, aber jetzt auf meiner Seite.', 'Reimann received a sixty-page file on tomatoes. She read it, all of it. She\'s waiting. So is Overbeck, but on my side now.'] },
        { if: flag('overbeck_ende', 'leine'), t: ['Der Ordner liegt bei mir. Overbeck grüßt jetzt zuerst. Er sieht dabei auf meine Tasche, nicht in mein Gesicht.', 'I have the folder. Overbeck greets me first these days. He looks at my bag when he does it, not my face.'] }
      ],
      steps: [
        { type: 'choice', id: 'overbeck_ende', at: 'treptow_laube', who: 'overbeck', text: ['Entscheide, was mit Overbeck geschieht', 'Decide what happens to Overbeck'], lines: [
          O('Ich wollte immer nur bis zur Pension. Noch vier Jahre. Dann nur noch Tomaten.', 'I only ever wanted to make it to retirement. Four more years. Then nothing but tomatoes.'),
          O('Sie haben den Ordner. Also haben Sie mich. Sagen Sie mir, was Sie damit tun.', 'You have the folder. So you have me. Tell me what you\'re going to do with it.')
        ], options: [
          { id: 'fallen', t: ['Ich verbrenne ihn. Und du gehst zu Reimann.', 'I burn it. And you go to Reimann.'], lines: [
            O('…Das ist vermutlich das Anständigste, was mir in dreißig Jahren jemand vorgeschlagen hat.', '…That\'s probably the most decent thing anyone has suggested to me in thirty years.')
          ], fx: { perk: 'overbeck_frei', respect: 25, heat: -8, trust: { lka_maulwurf: -5 } } },
          { id: 'gedeckt', t: ['Reimann bekommt sechzig Seiten über Tomaten. Du bleibst.', 'Reimann gets sixty pages on tomatoes. You stay.'], lines: [
            O('Warum tun Sie das?', 'Why would you do that?'), ICH('Weil du anrufst, bevor es klingelt.', 'Because you ring before they knock.'), O('Dann rufe ich an.', 'Then I\'ll ring.')
          ], fx: { perk: 'overbeck_gedeckt', dirty: -4000, trust: { lka_maulwurf: 4 } } },
          { id: 'leine', t: ['Der Ordner bleibt bei mir. Und du tust, was ich sage.', 'I\'m keeping the folder. And you do as I say.'], lines: [
            O('Dann habe ich mir also nur einen anderen Vorgesetzten gesucht.', 'So all I\'ve done is find myself a different boss.')
          ], fx: { perk: 'overbeck_leine', kompromat: 4, trust: { lka_maulwurf: -2 } } }
        ] },
        { type: 'talk', at: 'treptow_laube', who: 'gaertner', text: ['Horst ruft dich an den Zaun', 'Horst calls you over to the fence'], lines: [
          G('Und? Was sagt der Vorstand zu den Zwergen?', 'Well? What does the committee say about the gnomes?'),
          ask(opt('Der dritte darf bleiben.', 'The third one can stay.', [G('Unfassbar. Aber die Hecke!', 'Unbelievable. But the hedge!')]), opt('Der dritte kommt weg.', 'The third one goes.', [G('Es gibt noch Gerechtigkeit.', 'There is still justice.')]))
        ] }
      ],
      reward: { respect: 25 }
    }
  ]
};
