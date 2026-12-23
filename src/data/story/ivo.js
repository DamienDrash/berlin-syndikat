// Ivo, Waffen: „Zählappell“
import { says, ICH, ERZ, opt, ask, hub, when, flag, not, NACHT } from './dsl.js';

const V = says('ivo'), H = says('kaeufer_hintz'), M = says('kaeufer_marlies'), B = says('kaeufer_bruno'), T = says('timo');

export default {
  id: 'ivo', contact: 'ivo_waffen', title: ['Zählappell', 'Roll Call'],
  chapters: [
    {
      title: ['Hundertvierundsechzig', 'A Hundred and Sixty-Four'], when: { tier: 2, jobs: 4 }, need: { hours: [9, 19] },
      note: ['Ivo hat mich zum Schießstand bestellt. Er wollte nicht sagen, warum. Er hat gesagt: Es fehlt eine.', 'Ivo asked me to come to the range. He wouldn\'t say why. He said: one is missing.'],
      after: ['Ivo zählt jeden Abend, was er verkauft hat und wo es liegt. Seit Montag kommt er auf eine zu wenig.', 'Every night Ivo counts what he has sold and where it is. Since Monday he\'s been one short.'],
      steps: [
        { type: 'talk', at: 'ivo_stand', who: 'ivo', text: ['Triff Ivo am Schießstand', 'Meet Ivo at the range'], lines: [
          V('Erst schießen, dann reden. Wer zittert, dem erzähle ich nichts.', 'Shoot first, talk after. I don\'t tell things to people who shake.')
        ] },
        { type: 'fight', at: 'ivo_stand', alone: true, giveWeapon: 'pistole', text: ['Triff die Zielscheiben', 'Hit the targets'], enemies: { count: 5, hp: 24, weapon: 'none', dummy: true } },
        { type: 'talk', at: 'ivo_stand', who: 'ivo', save: true, text: ['Hör Ivo zu', 'Listen to Ivo'], lines: [
          V('Gut. Du atmest vorher aus. Das hat mir meiner auch beigebracht.', 'Good. You breathe out first. Mine taught me that too.'),
          hub(
            opt('Wer war deiner?', 'Who was yours?', [V('Ein Feldwebel, der Gedichte las. Er hat uns jeden Morgen gezählt. An einem Morgen hat er aufgehört zu zählen.', 'A sergeant who read poems. He counted us every morning. One morning he stopped counting.')]),
            opt('Warum verkaufst du dann Waffen?', 'So why do you sell guns?', [V('Weil ich nichts anderes kann. Und weil ich dachte, wenn ich es mache, weiß wenigstens einer, wo sie sind.', 'Because I can\'t do anything else. And because I thought if I do it, at least someone knows where they are.')]),
            opt('Und jetzt fehlt eine.', 'And now one\'s missing.', [V('Hundertvierundsechzig verkauft. Hundertdreiundsechzig weiß ich. Die letzten drei Käufer lügen nicht alle. Einer schon.', 'A hundred and sixty-four sold. A hundred and sixty-three I can place. The last three buyers aren\'t all lying. One of them is.')], { exit: true })
          )
        ] }
      ],
      reward: { dirty: 300, respect: 12, trust: { ivo_waffen: 1 }, xp: { schiessen: 35 } }
    },
    {
      title: ['Drei Käufer', 'Three Buyers'], when: { jobs: 6 },
      note: ['Hintz in Hohenschönhausen, Marlies in Weißensee, Bruno in Spandau. Alle drei haben am selben Dienstag gekauft. Ivo sagt, es hat geregnet, er hat nach dem Kauf die Matte gewechselt.', 'Hintz in Hohenschönhausen, Marlies in Weißensee, Bruno in Spandau. All three bought on the same Tuesday. Ivo says it was raining, he changed the mat afterwards.'],
      after: [
        { if: flag('ivo_verdacht', 'bruno'), t: ['Bruno hat in der Sonne auf dem Balkon gesessen. An einem Tag, an dem es bis abends geschüttet hat. Er hat sie weiterverkauft.', 'Bruno sat on his balcony in the sun. On a day when it poured until evening. He sold it on.'] },
        { if: not(flag('ivo_verdacht', 'bruno')), t: ['Ich habe den Falschen beschuldigt. Ivo hat nur gefragt, wie das Wetter war, an dem Dienstag. Da fiel es mir ein: Bruno und seine Sonne.', 'I accused the wrong person. All Ivo asked was what the weather had been like that Tuesday. Then it hit me: Bruno and his sunshine.'] }
      ],
      steps: [
        { type: 'talk', at: 'hohenschoenhausen', who: 'kaeufer_hintz', text: ['Befrage Hintz', 'Question Hintz'], lines: [
          H('Meine liegt im Tresor. Da liegt auch mein Testament, falls Sie das auch sehen wollen.', 'Mine\'s in the safe. So is my will, if you want to see that too.'),
          hub(
            opt('Was war an dem Dienstag?', 'What do you remember of that Tuesday?', [H('Nass bis auf die Socken war ich. Ivo hat mir eine Zeitung unter die Schuhe gelegt.', 'I was soaked to my socks. Ivo put newspaper under my shoes.')]),
            opt('Wozu brauchen Sie das Ding?', 'What do you need it for?', [H('Bei mir ist dreimal eingebrochen worden. Beim vierten Mal wollte ich nicht mehr nur im Schrank stehen. Jetzt steh ich im Schrank und hab zusätzlich Angst vor dem Tresor.', 'I\'ve been burgled three times. The fourth time I didn\'t want to just hide in the wardrobe. Now I hide in the wardrobe and I\'m scared of the safe as well.')]),
            opt('Danke. Bleiben Sie trocken.', 'Thanks. Stay dry.', [H('In meinem Alter kein leichtes Versprechen.', 'Not an easy promise at my age.')], { exit: true })
          )
        ] },
        { type: 'talk', at: 'weissensee', who: 'kaeufer_marlies', save: true, text: ['Befrage Marlies', 'Question Marlies'], lines: [
          M('Ich hab sie noch, ich zeig sie nicht, und wenn Sie noch einen Schritt machen, zeig ich sie doch.', 'I\'ve still got it, I\'m not showing you, and one more step and I will show you after all.'),
          hub(
            opt('Was war an dem Dienstag?', 'What do you remember of that Tuesday?', [M('Mein Schirm ist auf dem Weg zerbrochen. Ivo hat ihn mit Klebeband repariert. Ist wieder kaputt.', 'My umbrella broke on the way. Ivo fixed it with tape. It\'s broken again.')]),
            opt('Sie wirken nervös.', 'You seem nervous.', [M('Ich fahre nachts Taxi in Hellersdorf. Ich bin nicht nervös, ich bin wach.', 'I drive a night cab in Hellersdorf. I\'m not nervous, I\'m awake.')]),
            opt('Schönen Abend noch.', 'Have a good evening.', [M('Wird sich zeigen.', 'We\'ll see.')], { exit: true })
          )
        ] },
        { type: 'talk', at: 'spandau', who: 'kaeufer_bruno', save: true, text: ['Befrage Bruno', 'Question Bruno'], lines: [
          B('Bruder! Klar hab ich die noch. Liegt bei meiner Mutter. Sag Ivo schöne Grüße.', 'Mate! Course I\'ve still got it. It\'s at my mum\'s. Give Ivo my best.'),
          hub(
            opt('Was war an dem Dienstag?', 'What do you remember of that Tuesday?', [B('Super Tag. Erst zu Ivo, dann den ganzen Nachmittag auf dem Balkon in der Sonne. Weiß ich noch genau.', 'Great day. First Ivo\'s, then all afternoon on the balcony in the sun. Remember it exactly.')]),
            opt('Wo wohnt deine Mutter?', 'Where does your mum live?', [B('In… der Nähe. Sie mag keinen Besuch. Sie ist sehr… Mutter.', 'Near… here. She doesn\'t like visitors. She\'s very… mum.')]),
            opt('Das reicht mir.', 'That\'ll do.', [B('Dir auch!', 'You too!')], { exit: true })
          )
        ] },
        { type: 'talk', at: 'ivo_stand', who: 'ivo', save: true, text: ['Sag Ivo, wer lügt', 'Tell Ivo who\'s lying'], lines: [
          V('Also. Wer?', 'So. Who?'),
          ask(
            opt('Hintz.', 'Hintz.', [V('Hintz hat meine Matte ruiniert. Er war nass wie ein Hund. Wie war denn das Wetter bei den anderen?', 'Hintz ruined my mat. He was wet as a dog. What was the weather like for the others?')], { fx: { set: { ivo_verdacht: 'hintz' } } }),
            opt('Marlies.', 'Marlies.', [V('Den Schirm habe ich selbst geklebt. Wie war denn das Wetter bei den anderen?', 'I taped that umbrella myself. What was the weather like for the others?')], { fx: { set: { ivo_verdacht: 'marlies' } } }),
            opt('Bruno. Er saß angeblich in der Sonne.', 'Bruno. He claims he sat in the sun.', [V('An dem Tag ist mir der Keller vollgelaufen. Sonne.', 'My cellar flooded that day. Sun.')], { fx: { set: { ivo_verdacht: 'bruno' }, respect: 8 } })
          ),
          V('Bruno. Er hat sie weitergegeben. Für mehr Geld und ohne zu fragen, an wen.', 'Bruno. He passed it on. For more money, and without asking who to.')
        ] }
      ],
      reward: { dirty: 450, respect: 14, trust: { ivo_waffen: 1 }, xp: { charisma: 25 } }
    },
    {
      title: ['Stadtgrenze', 'City Limits'], when: { jobs: 9 },
      note: ['Bruno redet nur, wenn Ivo ihm eine Kiste zurücknimmt, die er loswerden will. Sie steht in Staaken. Auf dem Weg stehen Streifen.', 'Bruno will only talk if Ivo takes back a crate he wants rid of. It\'s in Staaken. There are patrols on the way.'],
      after: ['Die Kiste ist zurück, zugenagelt und nachgezählt. Bruno hat einen Namen genannt: Timo, Märkisches Viertel. Und dann ein Alter. Sechzehn.', 'The crate is back, nailed shut and recounted. Bruno gave a name: Timo, Märkisches Viertel. And then an age. Sixteen.'],
      steps: [
        { type: 'talk', at: 'staaken', who: 'kaeufer_bruno', text: ['Triff Bruno an der Stadtgrenze', 'Meet Bruno at the city limits'], lines: [
          B('Nimm das Ding mit, dann sag ich dir den Namen. Ich schlaf nicht mehr, seit es in meiner Garage steht.', 'Take the thing with you and I\'ll give you the name. I haven\'t slept since it\'s been in my garage.'),
          ask(
            opt('Und die Waffe, die du verkauft hast? Schläfst du damit?', 'And the gun you sold? Do you sleep with that?', [B('…Das war ein Junge. Der hat gesagt, sie ist für einen Film.', '…It was a kid. He said it was for a film.')]),
            opt('Erst den Namen.', 'The name first.', [B('Erst die Kiste. Bitte. Meine Mutter gibt es wirklich, sie wohnt über der Garage.', 'Crate first. Please. My mum\'s real, she lives over the garage.')])
          ),
          V('Fahr durch kleine Straßen. Wenn du eine Streife siehst, bist du ein Umzug.', 'Take the small streets. If you see a patrol, you\'re moving house.')
        ] },
        { type: 'deliver', at: 'heerstrasse', ride: { type: 'van', color: '#56603a' }, cargo: ['Kiste', 'Crate'], fragile: 0.5, text: ['Fahr die Kiste über die Heerstraße, meide Streifen', 'Drive the crate along Heerstraße, avoid patrols'] },
        { type: 'deliver', at: 'ivo_stand', ride: { type: 'van', color: '#56603a' }, cargo: ['Kiste', 'Crate'], fragile: 0.5, consume: true, save: true, text: ['Bring die Kiste zu Ivo', 'Take the crate to Ivo'] },
        { type: 'talk', at: 'ivo_stand', who: 'ivo', text: ['Übergib Ivo die Kiste', 'Hand Ivo the crate'], lines: [
          ERZ('Ivo öffnet die Kiste, zählt, schließt sie, öffnet sie wieder und zählt noch einmal.', 'Ivo opens the crate, counts, closes it, opens it again and counts once more.'),
          V('Vollzählig. Und der Name?', 'All present. And the name?'),
          ICH('Timo. Märkisches Viertel. Sechzehn.', 'Timo. Märkisches Viertel. Sixteen.'),
          ERZ('Ivo setzt sich auf die Kiste. Zum ersten Mal sieht er so alt aus, wie er ist.', 'Ivo sits down on the crate. For the first time he looks as old as he is.')
        ] }
      ],
      reward: { dirty: 800, respect: 14, trust: { ivo_waffen: 1 }, xp: { fahren: 30 } }
    },
    {
      title: ['Timo', 'Timo'], when: { jobs: 11 },
      note: ['Märkisches Viertel. Ivo hat gesagt: Lass deine Waffe hier. Er hat es nicht als Bitte gesagt.', 'Märkisches Viertel. Ivo said: leave your gun here. He didn\'t say it as a request.'],
      after: ['Sie lag in einer Brotdose. Timo hat sie mir gegeben und dann eine halbe Stunde nicht geredet. Ich auch nicht. Ivo zählt jetzt hundertvierundsechzig.', 'It was in a lunchbox. Timo gave it to me and then didn\'t speak for half an hour. Neither did I. Ivo now counts a hundred and sixty-four.'],
      steps: [
        { type: 'search', at: 'mv', radius: 24, text: ['Finde Timos Spur im Märkischen Viertel', 'Pick up Timo\'s trail in Märkisches Viertel'], spots: [
          { key: true, lines: [ERZ('Ein Aushang am Kiosk: Rad gestohlen, blau, Finderlohn. Unterschrift Timo. Jemand hat „Heul doch“ daruntergeschrieben.', 'A notice at the kiosk: bike stolen, blue, reward. Signed Timo. Someone has written "cry about it" underneath.')] },
          { key: true, lines: [ERZ('Auf der Bank eingeritzt: TIMO + eine Liste mit drei Namen. Zwei sind durchgestrichen und wieder nachgezogen.', 'Carved into the bench: TIMO + a list of three names. Two are crossed out, then scratched in again.')] },
          { lines: [ERZ('Ein Fußball auf einem Vordach. Er liegt da vermutlich seit 1998.', 'A football on a porch roof. It\'s probably been there since 1998.')] }
        ] },
        { type: 'talk', at: 'mv_hof', who: 'timo', text: ['Sprich mit Timo, ohne ihn zu erschrecken', 'Talk to Timo without frightening him'], lines: [
          ERZ('Er sitzt auf der Tischtennisplatte, den Rucksack auf dem Schoß, beide Arme darum.', 'He\'s sitting on the ping-pong table, rucksack on his lap, both arms round it.'),
          T('Bleib da stehen.', 'Stay there.'),
          ask(
            opt('Ich setz mich. Hier, auf den Boden. Gut?', 'I\'m sitting down. Here, on the ground. OK?', [T('…Der ist nass.', '…It\'s wet.'), ICH('Merk ich gerade.', 'So I\'m noticing.')]),
            opt('Dein Rad war blau, oder?', 'Your bike was blue, right?', [T('Woher weißt du das?', 'How do you know that?'), ICH('Du hast es gesucht. Das ist mehr, als die meisten machen.', 'You went looking for it. That\'s more than most people do.')])
          ),
          ask(
            opt('Wer sind die drei auf der Bank?', 'Who are the three on the bench?', [T('Die warten jeden Tag. Jeden. Ich wollte nur, dass sie einmal Angst haben.', 'They wait for me every day. Every single day. I just wanted them to be scared for once.')]),
            opt('Hast du sie schon mal rausgeholt?', 'Have you ever taken it out?', [T('Einmal, zu Hause. Sie ist so schwer. In Filmen ist die nie schwer.', 'Once, at home. It\'s so heavy. It\'s never heavy in films.')])
          ),
          ask(
            opt('Der Mann, dem sie fehlt, zählt jeden Abend. Er kann nicht schlafen, wegen dir.', 'The man it belongs to counts every night. He can\'t sleep because of you.', [T('Wegen mir? Der kennt mich gar nicht.', 'Because of me? He doesn\'t even know me.'), ICH('Er kennt welche, die so alt waren wie du.', 'He knew some who were your age.')]),
            opt('Gib sie mir, und die drei reden morgen mit mir.', 'Give it to me, and tomorrow those three talk to me.', [T('Du haust die nicht, oder?', 'You\'re not going to hit them, are you?'), ICH('Ich stell mich nur daneben. Das reicht meistens.', 'I\'ll just stand there. That usually does it.')], { fx: { respect: 6 } })
          ),
          ERZ('Er öffnet den Rucksack. Eine Brotdose mit Dinosauriern.', 'He opens the rucksack. A lunchbox with dinosaurs on it.')
        ] },
        { type: 'talk', at: 'ivo_stand', who: 'ivo', text: ['Bring Ivo die Waffe zurück', 'Take the gun back to Ivo'], lines: [
          V('Ist er…?', 'Is he…?'),
          ICH('Ihm geht es gut. Er will die Brotdose zurück.', 'He\'s fine. He wants the lunchbox back.'),
          V('Hundertvierundsechzig.', 'A hundred and sixty-four.'),
          ERZ('Er sagt die Zahl so, wie andere Amen sagen.', 'He says the number the way others say amen.')
        ] }
      ],
      reward: { dirty: 300, respect: 25, trust: { ivo_waffen: 2 } }
    },
    {
      title: ['Abtreten', 'Dismissed'], when: { jobs: 14 }, need: NACHT,
      note: ['Ivo will reden. Er hat das Lager aufgeräumt, das macht er sonst nur vor Inspektionen.', 'Ivo wants to talk. He has tidied the stockroom, which he only does before inspections.'],
      after: [
        { if: flag('ivo_kisten', 'aufgeloest'), t: ['Drei Fahrten zum Schrotthändler, eine Presse, viel Lärm. Danach hat Ivo gefragt, ob Schafe zählen wirklich hilft.', 'Three trips to the scrap dealer, one press, a lot of noise. Afterwards Ivo asked whether counting sheep really helps.'] },
        { if: flag('ivo_kisten', 'uebernommen'), t: ['Das Lager gehört mir. Ivo hat mir die Liste gegeben, alle Namen. Ich habe gestern Abend angefangen zu zählen.', 'The stockroom is mine. Ivo gave me the list, every name. Last night I started counting.'] }
      ],
      steps: [
        { type: 'choice', id: 'ivo_kisten', at: 'ivo_stand', who: 'ivo', text: ['Entscheide mit Ivo über das Lager', 'Decide about the stockroom with Ivo'], lines: [
          V('Ich höre auf. Einundvierzig Kisten. Entweder ich gebe sie dir, oder es gibt sie nicht mehr.', 'I\'m stopping. Forty-one crates. Either I give them to you, or they cease to exist.'),
          V('Wenn du sie nimmst, nimmst du auch das Zählen.', 'If you take them, you take the counting too.')
        ], options: [
          { id: 'aufgeloest', t: ['Weg damit. Alle.', 'Get rid of them. All of them.'], lines: [
            V('Dann hast du bei mir keinen Rabatt mehr. Es gibt nichts mehr, worauf.', 'Then you\'ve lost your discount with me. There\'s nothing left to discount.'), ICH('Ich werd es verkraften.', 'I\'ll cope.')
          ], fx: { perk: 'leere_kisten', heat: -30, discount: -0.4, respect: 20, trust: { ivo_waffen: 3 } } },
          { id: 'uebernommen', t: ['Ich nehme das Lager. Und die Liste.', 'I\'ll take the stockroom. And the list.'], lines: [
            V('Jeden Abend. Auch an Feiertagen. Vor allem an Feiertagen.', 'Every night. Holidays too. Holidays especially.')
          ], fx: { perk: 'ivos_lager', heat: 12, discount: 0.1, trust: { ivo_waffen: 1 } } }
        ] },
        { type: 'deliver', if: flag('ivo_kisten', 'aufgeloest'), ride: { type: 'van', color: '#56603a' }, at: 'westhafen', cargo: ['Kisten', 'Crates'], fragile: 0.4, consume: true, text: ['Fahr die Kisten zur Presse am Westhafen', 'Drive the crates to the press at Westhafen'] },
        { type: 'talk', phone: true, who: 'ivo', text: ['Ivo ruft an', 'Ivo is calling'], lines: [
          when(flag('ivo_kisten', 'aufgeloest'), [V('Null. Ich habe heute Abend null gezählt. Das ging sehr schnell.', 'Zero. I counted zero tonight. It went very quickly.')], [V('Wie viele?', 'How many?'), ICH('Zweihundertfünf.', 'Two hundred and five.'), V('Noch mal. Beim ersten Mal stimmt es nie.', 'Again. It\'s never right the first time.')])
        ] }
      ],
      reward: { respect: 15 }
    }
  ]
};
