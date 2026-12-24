// Hassan, Kiosk an der Sonnenallee: „Anschreiben“. Muster für alle weiteren Geschichten (Aufbau: CONTRIBUTING.md).
import { says, ICH, ERZ, opt, ask, hub, when, flag, atLeast, NACHT } from './dsl.js';

const H = says('hassan'), K = says('frau_kowalke'), Y = says('yusuf'), B = says('herr_brandt'), M = says('moewes'), D = says('dieb');
const HOF = { count: 3, hp: 55, weapon: 'faust' };

export default {
  id: 'hassan', contact: 'kiosk_hassan', title: ['Anschreiben', 'On the Slate'],
  chapters: [
    {
      title: ['Drei Tüten', 'Three Bags'], when: { tier: 1 }, intro: true,
      note: ['Hassan hat drei Tüten gepackt. Bringen soll ich sie, reden wollen die Leute offenbar nicht mehr mit ihm.', 'Hassan packed three bags. I\'m to deliver them. Seems people aren\'t talking to him any more.'],
      after: [
        { t: ['Drei Türen, dreimal dieselbe Angst. Der Mann heißt Möwes und kauft Schulden.', 'Three doors, the same fear behind each. The man is called Möwes and he buys debts.'] },
        { if: atLeast('hassan_hilfe', 3), t: ['Alle drei haben mir beim Abschied in die Augen gesehen. Das ist mehr wert als Trinkgeld.', 'All three looked me in the eye when I left. That beats a tip.'] },
        { if: { flag: 'hassan_hilfe', max: 0 }, t: ['Freunde habe ich mir da keine gemacht.', 'I didn\'t make any friends there.'] }
      ],
      steps: [
        { type: 'talk', at: 'intro_hassan', who: 'hassan', text: ['Sprich mit Hassan', 'Talk to Hassan'], lines: [
          when({ away: true }, [
            H('Guck nicht so. Mein Kiosk steht in Neukölln, aber meine Leute wohnen inzwischen überall. Auch bei dir um die Ecke.', 'Don\'t look at me like that. My kiosk\'s in Neukölln, but my people live all over these days. Even round the corner from you.'),
            H('Drei Tüten. Kowalke, Yusuf, Brandt. Zehn Jahre lang kamen die jeden Morgen, auch nach dem Umzug noch. Seit zwei Wochen nicht mehr.', 'Three bags. Kowalke, Yusuf, Brandt. Ten years they came every morning, even after they moved. Not for two weeks now.')
          ], [
            H('Drei Tüten. Kowalke, Yusuf, Brandt. Die stehen seit zehn Jahren jeden Morgen am Kiosk. Seit zwei Wochen nicht mehr.', 'Three bags. Kowalke, Yusuf, Brandt. They\'ve stood at the kiosk every morning for ten years. Not for two weeks now.')
          ]),
          H('Milch, Brot, die Zeitung mit dem Kreuzworträtsel. Bring das hin und guck, ob sie noch leben.', 'Milk, bread, the paper with the crossword. Take it round and see if they\'re still alive.'),
          hub(
            opt('Haben die Schulden bei dir?', 'Do they owe you?', [H('Der halbe Kiez hat Schulden bei mir. Steht alles im Heft.', 'Half the neighbourhood owes me. It\'s all in the ledger.'), H('Aber wegen vierzig Euro hat sich hier noch keiner versteckt.', 'But nobody\'s ever hidden from me over forty euros.')]),
            opt('Warum schickst du mich?', 'Why send me?', [H('Weil du aussiehst wie jemand, dem man die Tür aufmacht. Oder nicht rechtzeitig zu.', 'Because you look like someone people open the door to. Or don\'t shut it on in time.')]),
            opt('Gib her.', 'Hand them over.', [H('Die Eier sind oben. Ich zähl die nach.', 'Eggs are on top. I\'ll count them.')], { exit: true })
          )
        ] },
        { type: 'talk', at: 'intro_kowalke', who: 'frau_kowalke', text: ['Bring Frau Kowalke ihre Tüte', 'Take Frau Kowalke her bag'], lines: [
          K('Sind Sie von dem? Ich hab gesagt, ich zahle am Ersten!', 'Did he send you? I said I\'d pay on the first!'),
          ICH('Ich bin vom Kiosk. Milch, Brot, Kreuzworträtsel.', 'I\'m from the kiosk. Milk, bread, crossword.'),
          K('Ach Gott, der Hassan. Ich trau mich da nicht mehr hin. Da wartet doch der Mann mit der Mappe.', 'Oh Lord, Hassan. I don\'t dare go there any more. That\'s where the man with the folder waits.'),
          ask(
            opt('Setzen Sie sich. Ich bring Ihnen die Tüte rein.', 'Sit down. I\'ll carry it in for you.', [K('Sieben waagerecht, Berliner Fluss mit fünf Buchstaben. Spree. Hat er extra leicht genommen, der Gute.', 'Seven across, Berlin river, five letters. Spree. He picked an easy one on purpose, bless him.')], { fx: { add: { hassan_hilfe: 1 } } }),
            opt('Wie viel wollte er? Ich leg das aus.', 'How much did he want? I\'ll cover it.', [K('Sechzig Euro. Junger Mensch, das kriegen Sie wieder. Und wenn ich stricken muss.', 'Sixty euros. You\'ll get it back, young thing. Even if I have to knit for it.')], { cost: 60, fx: { add: { hassan_hilfe: 1 }, respect: 4 } }),
            opt('Nicht mein Problem. Hier ist die Tüte.', 'Not my problem. Here\'s your bag.', [K('Nein. Ist es nie von jemandem.', 'No. It never is anyone\'s.')])
          ),
          K('Zu Yusuf laufen Sie sich ja die Hacken ab. Nehmen Sie den Wagen von meinem Heinz. Der steht nur noch rum, und der Heinz fährt nicht mehr.', 'You\'ll walk your heels off getting to Yusuf\'s. Take my Heinz\'s car. It only stands about, and Heinz doesn\'t drive any more.')
        ] },
        { type: 'drive', ride: { type: 'hatch', color: '#b9a36a', tough: 4 }, at: 'intro_yusuf', text: ['Fahr mit Heinz\' Wagen zu Yusuf', 'Drive Heinz\'s car to Yusuf\'s'] },
        { type: 'talk', at: 'intro_yusuf', who: 'yusuf', text: ['Bring Yusuf seine Tüte', 'Take Yusuf his bag'], lines: [
          Y('Leg hin und geh weiter. Tu, als ob du telefonierst.', 'Put it down and keep walking. Pretend you\'re on the phone.'),
          ICH('Wer guckt denn zu?', 'Who\'s watching?'),
          Y('Grauer Mantel, Brille, Aktenmappe. Meine Schulden bei Hassan waren achtunddreißig Euro. Jetzt sind es vierhundert, und sie gehören ihm.', 'Grey coat, glasses, briefcase. I owed Hassan thirty-eight euros. Now it\'s four hundred, and I owe it to him.'),
          ask(
            opt('Ich stell mich vor dich. Lauf hinten rum.', 'I\'ll stand in front of you. Go round the back.', [Y('Ehrenmann. Oder wie man bei dir sagt. Danke.', 'You\'re a good one. I mean it. Thanks.')], { fx: { add: { hassan_hilfe: 1 } } }),
            opt('Vierhundert? Dann verkauf dein Rad.', 'Four hundred? Sell your bike, then.', [Y('Mit dem Rad fahr ich das Geld ein, du Genie.', 'The bike is how I earn the money, genius.')])
          ),
          Y('Sag mal, ist das der Wagen vom alten Kowalke? Der ist seit drei Jahren abgemeldet. Und da vorn steht eine Streife, die lesen kann.', 'Hang on, is that old Kowalke\'s car? It\'s been off the books for three years. And there\'s a patrol over there that can read.')
        ] },
        { type: 'evade', wantedOnStart: 1.8, text: ['Häng die Streife ab', 'Lose the patrol'] },
        { type: 'talk', at: 'intro_brandt', who: 'herr_brandt', text: ['Bring Herrn Brandt seine Tüte', 'Take Herr Brandt his bag'], lines: [
          B('Ich brauch nichts. Ich hab nichts bestellt. Ich bin gar nicht da.', 'I don\'t need anything. I didn\'t order anything. I\'m not even here.'),
          ICH('Für jemanden, der nicht da ist, haben Sie eine laute Stimme.', 'For someone who isn\'t here, you\'re very loud.'),
          B('Vierzig Jahre Bühnenarbeiter, da spricht man so. Möwes heißt der Hund. Kauft Schulden wie andere Leute Schrippen.', 'Forty years a stagehand, that\'s how you talk. Möwes, that dog\'s called. Buys debts like other folk buy rolls.'),
          ask(
            opt('Wenn er wiederkommt, rufen Sie mich.', 'If he comes back, call me.', [B('Und dann? Kommen Sie mit der Kavallerie? Na schön. Ich schreib mir das auf.', 'And then what? You\'ll bring the cavalry? Fine. I\'ll write that down.')], { fx: { add: { hassan_hilfe: 1 } } }),
            opt('Dann zahlen Sie halt.', 'So pay him, then.', [B('Wovon? Von der Gage?', 'With what? My star\'s fee?')])
          )
        ] },
        { type: 'talk', at: 'intro_hassan', who: 'hassan', text: ['Zurück zu Hassan', 'Back to Hassan'], lines: [
          ICH('Sie leben. Aber sie haben Angst vor einem Möwes. Grauer Mantel, Mappe.', 'They\'re alive. But they\'re scared of someone called Möwes. Grey coat, briefcase.'),
          H('Der war am Kiosk. Wollte mein Heft kaufen. Fünf Prozent vom Wert. Ich hab ihm einen Kaffee gemacht und Salz reingetan.', 'He came to the kiosk. Wanted to buy my ledger. Five per cent of what it\'s worth. I made him a coffee and put salt in it.'),
          H('Der kommt wieder. Und du auch, ja?', 'He\'ll be back. And so will you, right?'),
          when({ away: true }, [H('Nächstes Mal kommst du zu mir an den Kiosk, Sonnenallee. Nimm dir ein Taxi, das ist ein Stück.', 'Next time you come to me, at the kiosk on Sonnenallee. Take a taxi, it\'s a fair way.')])
        ] }
      ],
      reward: { dirty: 180, respect: 10, trust: { kiosk_hassan: 1 } }
    },
    {
      title: ['Der Mann mit der Mappe', 'The Man with the Briefcase'], when: { jobs: 3 },
      note: ['Möwes dreht jeden Tag seine Runde. Irgendwohin muss er das Geld ja bringen.', 'Möwes does his rounds every day. He has to take the money somewhere.'],
      after: ['Ein Büro am Hermannplatz, drittes Klingelschild von oben, ohne Namen. Die Schulden wandern weiter, an jemanden, der größer ist als Möwes.', 'An office at Hermannplatz, third bell from the top, no name on it. The debts get passed on to someone bigger than Möwes.'],
      steps: [
        { type: 'talk', phone: true, text: ['Hassan ruft an', 'Hassan is calling'], lines: [
          H('Er steht an der Karl-Marx-Straße und zählt. Ganz langsam, damit es jeder sieht.', 'He\'s on Karl-Marx-Straße, counting. Nice and slow, so everyone can see.'),
          ICH('Ich geh hinterher.', 'I\'ll follow him.'),
          H('Hinterher, nicht drauf! Ich will wissen, wo er hingeht, nicht wo er blutet.', 'Follow him, don\'t flatten him! I want to know where he goes, not where he bleeds.')
        ] },
        { type: 'tail', from: 'karl_marx_nord', to: 'hermannplatz', who: 'moewes', text: ['Folge Möwes unauffällig', 'Follow Möwes without being noticed'] },
        { type: 'talk', at: 'hermannplatz', who: 'yusuf', text: ['Sieh dir das Klingelschild an', 'Have a look at the doorbell'], lines: [
          ERZ('Drittes Schild von oben. Kein Name, nur ein Aufkleber: Forderungen aller Art.', 'Third plate from the top. No name, just a sticker: Claims of all kinds.'),
          Y('Psst. Ich bin dir gefolgt, wie du ihm gefolgt bist. Du bist besser geworden, glaub ich.', 'Psst. I followed you following him. You\'re getting better, I think.'),
          Y('Ich hab hier letzten Monat Pizza geliefert. Drei Leute, zwölf Ordner. Auf einem stand Sonnenallee.', 'I delivered pizza here last month. Three people, twelve folders. One of them said Sonnenallee.'),
          ask(
            opt('Und auf den anderen elf?', 'And the other eleven?', [Y('Der Rest von Berlin.', 'The rest of Berlin.')]),
            opt('Hast du Trinkgeld bekommen?', 'Did they tip?', [Y('Nein. Daran hab ich gemerkt, dass sie gefährlich sind.', 'No. That\'s how I knew they were dangerous.')])
          ),
          ICH('Dann fehlt ihnen für die Sonnenallee nur noch eins: Hassans Heft.', 'Then there\'s only one thing they still need for Sonnenallee: Hassan\'s ledger.')
        ] }
      ],
      reward: { dirty: 260, respect: 12, trust: { kiosk_hassan: 1 } }
    },
    {
      title: ['Das Heft', 'The Ledger'], when: { jobs: 5 },
      note: ['Das Heft ist weg. Hassan hat zum ersten Mal, seit ich ihn kenne, den Laden zugemacht.', 'The ledger is gone. For the first time since I\'ve known him, Hassan has shut the shop.'],
      after: [
        { t: ['Das Heft ist wieder da, mit einem Fußabdruck auf dem Buchstaben K.', 'The ledger is back, with a footprint on the letter K.'] },
        { if: flag('hassan_dieb', 'laufen'), t: ['Den Jungen habe ich laufen lassen. Er schuldete Möwes auch etwas.', 'I let the boy go. He owed Möwes too.'] },
        { if: flag('hassan_dieb', 'angst'), t: ['Der Junge macht jetzt einen Bogen um die Sonnenallee. Und um mich.', 'The boy gives Sonnenallee a wide berth now. Me too.'] }
      ],
      steps: [
        { type: 'talk', at: 'hassan_kiosk', who: 'hassan', text: ['Hassan steht vor dem geschlossenen Kiosk', 'Hassan is standing outside the closed kiosk'], lines: [
          H('Zwanzig Jahre lag das unter der Kasse. Ich dreh mich um wegen einer Bockwurst, und weg ist es.', 'Twenty years it was under the till. I turn round for one sausage, and it\'s gone.'),
          H('Da stehen zweihundert Namen drin. Wer das Heft hat, hat die Straße.', 'There are two hundred names in it. Whoever has the ledger has the street.'),
          ICH('Durch welche Tür?', 'Which door?'),
          H('Hinten, zum Hof. Der Riegel war schon immer beleidigt.', 'The back, to the yard. That bolt\'s always been touchy.')
        ] },
        { type: 'search', at: 'hassan_hof', radius: 18, text: ['Suche im Hof nach Spuren', 'Search the yard for clues'], spots: [
          { key: true, lines: [ERZ('Der Riegel ist nicht aufgebrochen. Er wurde mit einer Fahrradspeiche hochgeschoben, ziemlich geschickt.', 'The bolt hasn\'t been forced. Someone lifted it with a bicycle spoke, quite neatly.')] },
          { key: true, lines: [ERZ('Ein Abdruck im Matsch, Turnschuh, Größe einundvierzig. Daneben eine halbe Bockwurst.', 'A print in the mud, trainers, size seven and a half. Next to it, half a sausage.'), ICH('Der hat sich auch noch bedient.', 'Helped himself to lunch as well.')] },
          { key: true, lines: [ERZ('Hinter der Tonne ein Zettel in ordentlicher Handschrift: Heft gegen Schuldschein. Weserstraße, heute.', 'Behind the bin, a note in tidy handwriting: ledger for your IOU. Weserstraße, today.')] },
          { lines: [ERZ('Eine Katze. Sie weiß alles und sagt nichts.', 'A cat. It knows everything and says nothing.')] }
        ] },
        { type: 'chase', from: 'weserstrasse', to: 'maybachufer', who: 'dieb', speed: 5.1, text: ['Hol den Jungen mit dem Heft ein', 'Catch the boy with the ledger'] },
        { type: 'choice', id: 'hassan_dieb', text: ['Rede mit dem Jungen', 'Talk to the boy'], lines: [
          D('Nicht schlagen! Der Möwes hat gesagt, dann sind wir quitt. Ich schuld dem zweihundert für ein Handy, das nicht mal ging!', 'Don\'t hit me! Möwes said that would make us even. I owe him two hundred for a phone that didn\'t even work!')
        ], options: [
          { id: 'laufen', t: ['Gib mir das Heft und geh nach Hause.', 'Give me the ledger and go home.'], lines: [D('Echt jetzt? Ich… sag Hassan, die Wurst war gut.', 'For real? I… tell Hassan the sausage was good.')], fx: { add: { hassan_hilfe: 1 } } },
          { id: 'angst', t: ['Wenn ich dich hier noch mal sehe, reden wir anders.', 'If I see you here again, we\'ll have a different kind of talk.'], lines: [ERZ('Er lässt das Heft fallen und rennt, als wäre die Straße heiß.', 'He drops the ledger and runs as if the street were hot.')], fx: { respect: 8 } }
        ] },
        { type: 'fight', text: ['Möwes\' Leute wollen das Heft. Wehr dich!', 'Möwes\' people want the ledger. Fight them off!'], enemies: HOF },
        { type: 'talk', at: 'hassan_kiosk', who: 'hassan', text: ['Bring Hassan das Heft zurück', 'Take the ledger back to Hassan'], lines: [
          H('Gib her. Mach nicht auf. Hast du reingeguckt?', 'Give it here. Don\'t open it. Did you look inside?'),
          ask(
            opt('Nein.', 'No.', [H('Gut. Du stehst nämlich auch drin.', 'Good. Because you\'re in there too.')], { fx: { trust: { kiosk_hassan: 1 } } }),
            opt('Nur bei mir. Zwei Euro achtzig?', 'Just my page. Two euros eighty?', [H('Für einen Kaffee und ein Croissant. Du hast gesagt: morgen.', 'One coffee and a croissant. You said: tomorrow.')])
          ),
          when(flag('hassan_dieb', 'laufen'), [H('Der Kleine war gerade hier und hat die Wurst bezahlt. Mit Münzen aus dem Sparschwein. Was hast du dem gesagt?', 'The kid was just here and paid for the sausage. Coins from a piggy bank. What did you say to him?')])
        ] }
      ],
      reward: { dirty: 320, respect: 16, trust: { kiosk_hassan: 1 } }
    },
    {
      title: ['Nachtöffnung', 'Open All Night'], when: { jobs: 8 }, need: NACHT,
      note: ['Möwes hat ausrichten lassen, dass der Kiosk heute Nacht Besuch bekommt. Hassan will trotzdem aufmachen.', 'Möwes sent word that the kiosk will be getting visitors tonight. Hassan means to open anyway.'],
      after: [
        { t: ['Der Laden steht. Die Scheibe nicht.', 'The shop is still standing. The window isn\'t.'] },
        { if: atLeast('hassan_hilfe', 2), t: ['Frau Kowalke hat mit dem Schirm zugeschlagen. Ich werde das nie vergessen und die andere Seite auch nicht.', 'Frau Kowalke swung her umbrella. I\'ll never forget it, and neither will the other side.'] },
        { if: { flag: 'hassan_hilfe', max: 0 }, t: ['Hinter den Fenstern brannte überall Licht. Runtergekommen ist keiner.', 'There were lights on in every window. Nobody came down.'] }
      ],
      steps: [
        { type: 'talk', at: 'hassan_kiosk', who: 'hassan', text: ['Halte mit Hassan die Nacht durch', 'See the night through with Hassan'], lines: [
          H('Zwanzig Jahre Nachtschicht, und heute hab ich zum ersten Mal Bauchweh.', 'Twenty years of night shifts, and tonight\'s the first time I\'ve had a stomach ache.'),
          when(atLeast('hassan_hilfe', 1), [
            H('Guck mal, wer da kommt. Ich hab keinen angerufen.', 'Look who\'s coming. I didn\'t call anyone.'),
            when(atLeast('hassan_hilfe', 3), [K('Ich hab den guten Schirm mitgebracht. Den mit der Spitze.', 'I\'ve brought the good umbrella. The one with the point.'), Y('Und ich die Jungs vom Fahrradladen. Also: mich.', 'And I\'ve brought the lads from the bike shop. That is: me.')], [B('Ich hab gehört, hier fehlt Kavallerie.', 'I heard you were short of cavalry.')])
          ], [H('Ich hab rumgefragt. Alle hatten etwas vor. Mitten in der Nacht.', 'I asked around. Everybody had plans. In the middle of the night.')]),
          ICH('Mach die Musik an. Und bleib hinter der Theke.', 'Put some music on. And stay behind the counter.')
        ] },
        { type: 'defend', at: 'hassan_kiosk', secs: 80, waves: 3, hp: 190, helpers: { flag: 'hassan_hilfe', max: 3, looks: ['yusuf', 'herr_brandt', 'frau_kowalke'] }, enemies: { count: 3, hp: 50, weapon: 'faust' }, text: ['Halte den Kiosk', 'Hold the kiosk'] },
        { type: 'talk', at: 'hassan_kiosk', who: 'hassan', text: ['Sieh nach Hassan', 'Check on Hassan'], lines: [
          ERZ('Es riecht nach verschüttetem Mate. Irgendwo tropft der Kühlschrank.', 'It smells of spilt mate. Somewhere the fridge is dripping.'),
          M('Das reicht. Ich bin ja nicht blöd. Ich gebe Ihnen die Forderungen zurück, alle, mit Stempel. Aber irgendwem müssen sie gehören.', 'That\'s enough. I\'m not stupid. You can have the claims back, all of them, stamped. But they have to belong to somebody.'),
          H('Darüber reden wir, wenn ich gefegt habe.', 'We\'ll talk about that when I\'ve swept up.')
        ] }
      ],
      reward: { dirty: 450, respect: 25, trust: { kiosk_hassan: 1 } }
    },
    {
      title: ['Was drinsteht', 'What It Says'], when: { jobs: 10 },
      note: ['Hassan hat das Heft auf die Theke gelegt und einen Aschenbecher daneben. Ich soll vorbeikommen.', 'Hassan has put the ledger on the counter with an ashtray beside it. He wants me to drop by.'],
      after: [
        { if: flag('hassan_heft', 'verbrannt'), t: ['Zweihundert Namen, und keiner schuldet mehr irgendwem irgendwas. Es hat zwanzig Minuten gebrannt.', 'Two hundred names, and nobody owes anybody anything. It burned for twenty minutes.'] },
        { if: flag('hassan_heft', 'uebernommen'), t: ['Das Heft liegt jetzt bei mir. Hassan hat „bitte sehr“ gesagt. Er hat mich früher anders verabschiedet.', 'I have the ledger now. Hassan said "will that be all" as if I were a stranger. He used to say goodbye differently.'] }
      ],
      steps: [
        { type: 'choice', id: 'hassan_heft', at: 'hassan_kiosk', who: 'hassan', text: ['Sprich mit Hassan über das Heft', 'Talk to Hassan about the ledger'], lines: [
          H('Alles wieder meins. Jeder Kaffee, jede Schachtel, seit zwei Jahrzehnten. Weißt du, was das macht? Elftausend Euro.', 'All mine again. Every coffee, every packet, two decades\' worth. Know what that comes to? Eleven thousand euros.'),
          H('Solange es das Heft gibt, kommt der nächste Möwes. Ich hab Streichhölzer da. Aber ich wollte dich vorher fragen.', 'As long as the ledger exists, there\'ll be another Möwes. I\'ve got matches here. But I wanted to ask you first.'),
          ICH('Warum mich?', 'Why me?'),
          H('Weil du die Tüten getragen hast.', 'Because you carried the bags.')
        ], options: [
          { id: 'verbrannt', t: ['Verbrenn es. Heute zahlt keiner.', 'Burn it. Nobody pays today.'], lines: [
            ERZ('Der Buchstabe K brennt am besten. Frau Kowalke hatte viel Milch.', 'The letter K burns best. Frau Kowalke got through a lot of milk.'),
            H('So. Jetzt bin ich arm und kann schlafen. Kaffee? Geht aufs Haus. Ich hab ja nichts mehr zum Aufschreiben.', 'There. Now I\'m poor and I can sleep. Coffee? On the house. I\'ve nothing left to write it in.')
          ], fx: { perk: 'neukoelln_schweigt', respect: 40, inf: ['neukoelln', 8], trust: { kiosk_hassan: 3 }, news: ['In Neukölln erzählt man sich, ein Kiosk habe über Nacht allen die Schulden erlassen. Das Amt kann dazu keine Angaben machen.', 'Word in Neukölln is that a kiosk wiped everyone\'s debts overnight. The authorities are unable to comment.'] } },
          { id: 'uebernommen', t: ['Gib mir das Heft. Ich treib das ein, mit Augenmaß.', 'Give me the ledger. I\'ll collect, within reason.'], lines: [
            H('Mit Augenmaß.', 'Within reason.'),
            ERZ('Er wischt mit dem Ärmel einmal über den Umschlag, bevor er ihn loslässt.', 'He wipes the cover once with his sleeve before letting go.'),
            H('Bitte sehr. Darf es sonst noch etwas für Sie sein?', 'There you are. Will there be anything else for you today?')
          ], fx: { perk: 'hassans_heft', dirty: 600, heat: 2, inf: ['neukoelln', 3], set: { hassan_siezt: true } } }
        ] }
      ],
      reward: { respect: 20 }
    }
  ]
};
