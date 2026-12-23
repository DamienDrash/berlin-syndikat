// Kalle, Türsteher: „Letzte Runde“
import { says, ICH, ERZ, opt, ask, hub, when, flag, atLeast, NACHT } from './dsl.js';

const K = says('kalle'), D = says('deniz'), O = says('olga'), F = says('fiete'), S = says('samir'), R = says('rosi'), T = says('makler');
const GA = says('gast_a'), GB = says('gast_b'), GC = says('gast_c'), GD = says('gast_d');
// Anzahl der richtigen Einschätzungen an der Tür
const GUT = { add: { kalle_tuer_gut: 1 } }, SCHLECHT = { add: { kalle_tuer_schlecht: 1 } };

export default {
  id: 'kalle', contact: 'kalle_tuer', title: ['Letzte Runde', 'Final Round'],
  chapters: [
    {
      title: ['Vier Ecken', 'Four Corners'], when: { tier: 2, jobs: 2 },
      note: ['Kalles Boxkeller soll geräumt werden. Er will, dass ich mir ansehe, was da wegkommt. Handschuhe mitbringen.', 'Kalle\'s boxing basement is being cleared out. He wants me to see what would be lost. Bring gloves.'],
      after: [
        { if: flag('kalle_sparring', 'gewonnen'), t: ['Deniz ging zu Boden und hat gelacht. Kalle nicht. Er hat auf Deniz\' Fingerknöchel geguckt, die waren vorher schon offen.', 'Deniz went down and laughed. Kalle didn\'t. He was looking at Deniz\'s knuckles, which had been split before we started.'] },
        { if: { not: flag('kalle_sparring', 'gewonnen') }, t: ['Deniz ist gut. Zu gut für einen, der angeblich nur dienstags trainiert.', 'Deniz is good. Too good for someone who supposedly only trains on Tuesdays.'] },
        { t: ['Olga, Fiete, Samir, Rosi. Vier Leute, die sonst nirgends hinmüssen und genau deshalb herkommen.', 'Olga, Fiete, Samir, Rosi. Four people with nowhere else to be, which is exactly why they come.'] }
      ],
      steps: [
        { type: 'talk', at: 'boxkeller', who: 'kalle', text: ['Triff Kalle am Boxkeller', 'Meet Kalle at the boxing basement'], lines: [
          K('Zum Quartalsende ist Schluss. Der Neue will hier unten Fahrräder abstellen. Teure.', 'We\'re out at the end of the quarter. The new owner wants to park bikes down here. Expensive ones.'),
          hub(
            opt('Wie lange gibt es den Keller?', 'How long has the basement been here?', [K('Seit sechsundachtzig. Damals tropfte es von der Decke. Heute auch, aber da steht jetzt ein Eimer.', 'Since eighty-six. The ceiling dripped back then. Still does, but now there\'s a bucket.')]),
            opt('Und was soll ich tun?', 'And what do you want from me?', [K('Erst mal zugucken. Wer nur Zahlen sieht, macht Fahrradkeller.', 'Watch, for a start. People who only see figures build bike cellars.')]),
            opt('Wer ist noch da?', 'Who\'s left?', [K('Die, auf die es ankommt. Red mit ihnen. Und dann steigst du zu Deniz in den Ring.', 'The ones who matter. Talk to them. Then you\'re in the ring with Deniz.')], { exit: true })
          )
        ] },
        { type: 'talk', at: 'boxkeller', who: 'olga', text: ['Lern die Leute im Keller kennen', 'Get to know the people in the basement'], lines: [
          O('Olga. Nachtschwester. Ich komm nach der Schicht und hau auf was, das nicht klingelt.', 'Olga. Night nurse. I come after my shift and hit something that doesn\'t ring.'),
          F('Fiete. Ich lerne noch. Seit neun Jahren.', 'Fiete. I\'m still learning. Nine years now.'),
          S('Samir. Ich bin nur hier, weil es warm ist. Und wegen dem linken Haken.', 'Samir. I\'m only here because it\'s warm. And for the left hook.'),
          R('Rosi. Ich hab hier geputzt. Dann hab ich einen umgehauen, der den Eimer umgetreten hat. Seitdem trainier ich.', 'Rosi. I used to clean here. Then I floored a man who kicked over my bucket. I\'ve trained here ever since.'),
          ask(
            opt('Was macht ihr, wenn hier zu ist?', 'What will you do if this place shuts?', [O('Schlafen, nehme ich an. Schlecht.', 'Sleep, I suppose. Badly.')]),
            opt('Rosi, wo ist der Eimer jetzt?', 'Rosi, where\'s the bucket now?', [R('Unter dem Leck. Der hat Karriere gemacht.', 'Under the leak. It\'s moved up in the world.')], { fx: { respect: 3 } })
          )
        ] },
        { type: 'fight', at: 'boxkeller', duel: 'kalle_sparring', text: ['Sparring mit Deniz', 'Spar with Deniz'], enemies: { count: 0, boss: 'Deniz', bossWho: 'deniz', hp: 130, bossWeapon: 'faust' } },
        { type: 'talk', at: 'boxkeller', who: 'deniz', text: ['Sprich nach dem Sparring mit Deniz', 'Talk to Deniz after sparring'], lines: [
          when(flag('kalle_sparring', 'gewonnen'), [D('Sauber. Noch mal so einer, und ich ruf Olga.', 'Clean. One more like that and I\'m calling Olga.')], [D('Du stehst gut. Du stehst nur zu lange.', 'You stand well. You just stand there too long.')]),
          ICH('Deine Knöchel waren schon offen, bevor wir angefangen haben.', 'Your knuckles were split before we even started.'),
          D('Altbau. Raufaser.', 'Old building. Rough walls.'),
          ERZ('Kalle zählt Handtücher. Er zählt sie zweimal.', 'Kalle counts towels. He counts them twice.')
        ] }
      ],
      reward: { dirty: 350, respect: 12, trust: { kalle_tuer: 1 }, xp: { kampf: 30 } }
    },
    {
      title: ['Dienstags', 'Tuesdays'], when: { jobs: 5 }, need: NACHT,
      note: ['Deniz geht jeden Dienstagabend früher. Kalle fragt nicht. Er bittet mich zu fragen, ohne zu fragen.', 'Deniz leaves early every Tuesday night. Kalle won\'t ask. He\'s asking me to ask, without asking.'],
      after: ['Deniz kämpft für die Leute, die den Keller räumen lassen. Verabredet, bezahlt, dritte Runde fällt er um. Das Geld wollte er Kalle geben.', 'Deniz fights for the people clearing out the basement. Fixed, paid, and he goes down in the third. He meant to give the money to Kalle.'],
      steps: [
        { type: 'talk', phone: true, who: 'kalle', text: ['Kalle ruft an', 'Kalle is calling'], lines: [
          K('Er ist gerade raus, mit der Sporttasche. Zum Training geht man rein, nicht raus.', 'He\'s just left with his kit bag. You go in to train, not out.'),
          K('Bleib hinter ihm. Und wenn es eine Frau ist, sag mir nichts und freu dich.', 'Stay behind him. And if it\'s a woman, tell me nothing and be glad.')
        ] },
        { type: 'tail', from: 'boxkeller', to: 'seestrasse', who: 'deniz', text: ['Folge Deniz unauffällig', 'Follow Deniz without being noticed'] },
        { type: 'search', at: 'seestrasse', radius: 18, text: ['Finde heraus, was hier läuft', 'Find out what\'s going on here'], spots: [
          { key: true, lines: [ERZ('Hinter einem Lüftungsgitter: Jubel, eine Glocke, Schweigen, Jubel. Zu regelmäßig für echten Sport.', 'Behind a vent: cheering, a bell, silence, cheering. Too regular for real sport.')] },
          { key: true, lines: [ERZ('Ein Zettel mit Wetten. Bei Deniz steht: Runde drei, liegt. Der Kampf hat noch nicht angefangen.', 'A betting slip. Next to Deniz it says: round three, down. The fight hasn\'t started yet.')] },
          { lines: [ERZ('Ein Hund mit Schleife wartet vor der Tür. Er hat vermutlich auch gesetzt.', 'A dog in a bow is waiting by the door. It has probably placed a bet too.')] }
        ] },
        { type: 'talk', at: 'seestrasse', who: 'deniz', text: ['Stell Deniz zur Rede', 'Confront Deniz'], lines: [
          D('Hat er dich geschickt?', 'Did he send you?'),
          ICH('Er zählt Handtücher.', 'He\'s counting towels.'),
          D('Tilsner zahlt achthundert, wenn ich falle. Weißt du, wie viele Mieten das sind? Ich wollte ihm das in den Spind legen.', 'Tilsner pays eight hundred if I go down. Know how many rents that is? I was going to leave it in his locker.'),
          ask(
            opt('Tilsner lässt den Keller räumen.', 'Tilsner is the one clearing the basement.', [D('Was? Nein. Der hat gesagt, er kennt die Eigentümer.', 'What? No. He said he knows the owners.'), ICH('Sehr gut sogar. Er rasiert sie jeden Morgen.', 'Very well indeed. He shaves them every morning.')]),
            opt('Und wie oft fällt man, bis man liegen bleibt?', 'And how often can you fall before you stay down?', [D('Kommt drauf an, wer unten auf einen wartet.', 'Depends who\'s waiting for you down there.')])
          ),
          D('Sag ihm nichts. Bitte. Ich hab noch einen Kampf. Danach ist Schluss.', 'Don\'t tell him. Please. I\'ve got one more fight. After that I\'m done.')
        ] }
      ],
      reward: { dirty: 420, respect: 12, trust: { kalle_tuer: 1 } }
    },
    {
      title: ['Wer kommt rein', 'Who Gets In'], when: { jobs: 7 }, need: { hours: [21, 4] },
      note: ['Kalle fehlt an der Tür ein Mann, weil Deniz nicht kommt. Er sagt, gucken lernt man nur in der Schlange.', 'Kalle is a man short on the door because Deniz isn\'t coming. He says you only learn to look by watching a queue.'],
      after: [
        { if: atLeast('kalle_tuer_gut', 3), t: ['Eine ruhige Nacht. Kalle hat mir einen Kaugummi angeboten. Das macht er sonst nie.', 'A quiet night. Kalle offered me chewing gum. He never does that.'] },
        { if: atLeast('kalle_tuer_schlecht', 2), t: ['Ich habe die Falschen reingelassen und die Richtigen frieren lassen. Drinnen ging ein Spiegel kaputt, draußen ein Abend.', 'I let the wrong ones in and left the right ones freezing. A mirror broke inside, an evening broke outside.'] },
        { t: ['Tilsner stand auch in der Schlange. Er kommt hier überall rein, nur nicht an Kalle vorbei.', 'Tilsner was in the queue too. He can get in anywhere in this town, except past Kalle.'] }
      ],
      steps: [
        { type: 'talk', at: 'tuer_club', who: 'kalle', text: ['Stell dich zu Kalle an die Tür', 'Stand at the door with Kalle'], lines: [
          K('Du guckst nicht auf Schuhe. Du guckst, wer wen anguckt. Fertig ist die Kunst.', 'Don\'t look at shoes. Look at who is looking at whom. That\'s the whole art.'),
          ICH('Und wenn ich mich irre?', 'And if I\'m wrong?'),
          K('Dann haust du sie nachher selber raus.', 'Then you throw them out yourself later.')
        ] },
        { type: 'talk', at: 'tuer_club', who: 'gast_a', save: true, text: ['Entscheide, wer hineindarf', 'Decide who gets in'], lines: [
          GA('Guten Abend, die Herrschaften! Geburtstag! Ich hab was mitgebracht!', 'Good evening, good people! It\'s my birthday! I brought something!'),
          ERZ('Die Flasche ist noch zu. Er hält sie am Hals.', 'The bottle is still sealed. He\'s holding it by the neck.'),
          ask(
            opt('Flasche bleibt hier, du gehst rein.', 'Bottle stays here, you go in.', [GA('Passt mir gut auf sie auf. Sie heißt Renate.', 'Take good care of her. Her name\'s Renate.'), K('Gut. Der freut sich nur.', 'Good. That one\'s just happy.')], { fx: GUT }),
            opt('Heute nicht.', 'Not tonight.', [GA('An meinem Geburtstag? Na ja. Renate, wir gehen.', 'On my birthday? Oh well. Renate, we\'re leaving.'), K('Der hätte getanzt, bezahlt und geweint. Bester Gast.', 'He\'d have danced, paid and cried. The best kind of guest.')], { fx: SCHLECHT })
          ),
          GB('Ich warte auf niemanden, ich kenne niemanden, und ich gehe um zwei.', 'I\'m not waiting for anyone, I don\'t know anyone, and I\'m leaving at two.'),
          ERZ('Der Mann hinter ihr sieht auf den Boden, sobald sie sich umdreht.', 'The man behind her looks at the ground whenever she turns round.'),
          ask(
            opt('Sie gehen rein. Er da hinten nicht.', 'You go in. That one behind you doesn\'t.', [GB('Danke. Der läuft seit Ostkreuz hinter mir her.', 'Thanks. He\'s been following me since Ostkreuz.'), K('Siehst du. Wer wen anguckt.', 'See? Who\'s looking at whom.')], { fx: GUT }),
            opt('Beide rein, es ist kalt.', 'Both of you in, it\'s cold.', [K('Den hol ich gleich wieder raus. Merk dir sein Gesicht. Und ihres gerade eben.', 'I\'ll be fetching him back out in a minute. Remember his face. And hers just now.')], { fx: SCHLECHT })
          )
        ] },
        { type: 'talk', at: 'tuer_club', who: 'gast_c', save: true, text: ['Die Schlange wird länger', 'The queue is getting longer'], lines: [
          GC('Zwei. Wir sind auf der Liste.', 'Two. We\'re on the list.'),
          ERZ('Es gibt keine Liste. Der Rucksack hängt tief, und keiner von beiden sieht den anderen an.', 'There is no list. The rucksack hangs low, and neither of them looks at the other.'),
          ask(
            opt('Rucksack auf, dann reden wir.', 'Open the rucksack, then we\'ll talk.', [GC('…Falsche Tür.', '…Wrong door.'), K('Ganz falsche Tür.', 'Very wrong door.')], { fx: GUT }),
            opt('Liste stimmt. Rein mit euch.', 'You\'re on the list. In you go.', [K('Wir haben keine Liste. Ich sag das jetzt nur einmal ganz ruhig.', 'We don\'t have a list. I\'m going to say that calmly just the once.')], { fx: { ...SCHLECHT, set: { kalle_rucksack: true } } })
          ),
          GD('Jacke hab ich drinnen verloren. Also, in der Zukunft. Lass mich rein, dann such ich sie.', 'I lost my coat inside. In the future, I mean. Let me in and I\'ll look for it.'),
          ERZ('Er zittert nicht, obwohl es kalt ist. Seine Augen finden dich erst beim zweiten Versuch.', 'He isn\'t shivering, though it\'s cold. It takes his eyes two tries to find you.'),
          ask(
            opt('Setz dich. Hier ist Wasser. Ich ruf dir wen.', 'Sit down. Here\'s some water. I\'ll call someone.', [GD('Du bist nett. Du hast drei Köpfe, aber alle nett.', 'You\'re nice. You\'ve got three heads, but they\'re all nice.'), K('So macht man das.', 'That\'s how it\'s done.')], { fx: { ...GUT, respect: 4 } }),
            opt('Verschwinde.', 'Clear off.', [K('Geh ihm nach und setz ihn ins Warme. Los. Auch wer nicht reindarf, soll heimkommen.', 'Go after him and get him somewhere warm. Now. The ones who can\'t come in should still get home.')], { fx: SCHLECHT })
          ),
          T('Tilsner, Immobilien. Wir kennen uns, Karl-Heinz.', 'Tilsner, property. We know each other, Karl-Heinz.'),
          K('Eben drum.', 'That\'s why.')
        ] },
        { type: 'fight', if: flag('kalle_rucksack', true), text: ['Hol die beiden in Schwarz wieder raus', 'Get the two in black back out'], enemies: { count: 2, hp: 85, weapon: 'baseball', look: 'gast_c' } }
      ],
      reward: { dirty: 500, respect: 14, trust: { kalle_tuer: 1 }, xp: { charisma: 25 } }
    },
    {
      title: ['Dritte Runde', 'Round Three'], when: { jobs: 9 }, need: NACHT,
      note: ['Deniz\' letzter Kampf. Der Gegner hat abgesagt, Tilsner sucht Ersatz. Deniz hat meinen Namen genannt.', 'Deniz\'s last fight. His opponent pulled out and Tilsner needs a replacement. Deniz gave him my name.'],
      after: [
        { if: flag('kalle_kampf', 'gewonnen'), t: ['Deniz lag, aber erst in der fünften und nicht für Geld. Tilsner hat ein Vermögen verloren. Er hat uns beide angesehen wie eine undichte Leitung.', 'Deniz went down, but in the fifth, and not for money. Tilsner lost a fortune. He looked at us both like a leaking pipe.'] },
        { if: flag('kalle_kampf', 'verloren'), t: ['Deniz hat gewonnen. Er sollte verlieren und hat gewonnen. Ich habe selten so gern auf dem Boden gelegen.', 'Deniz won. He was meant to lose and he won. I\'ve rarely been so happy lying on the floor.'] },
        { if: flag('kalle_kampf', 'abgebrochen'), t: ['Ich habe die Hände runtergenommen und bin gegangen. Deniz auch. Zweihundert Leute haben gepfiffen, es klang wie Freiheit.', 'I dropped my hands and walked out. So did Deniz. Two hundred people booed, and it sounded like freedom.'] }
      ],
      steps: [
        { type: 'talk', at: 'gesundbrunnen', who: 'deniz', text: ['Triff Deniz vor dem Kampf', 'Meet Deniz before the fight'], lines: [
          D('Tilsner will, dass ich in der dritten falle. Ich hab gesagt, klar.', 'Tilsner wants me down in the third. I said sure.'),
          ICH('Und?', 'And?'),
          D('Und Kalle steht hinten an der Säule. Er denkt, ich seh ihn nicht.', 'And Kalle\'s at the back, by the pillar. He thinks I can\'t see him.'),
          ask(
            opt('Dann kämpfen wir richtig.', 'Then we fight for real.', [D('Tu mir nicht den Gefallen, mich zu schonen.', 'Don\'t do me the favour of going easy.')]),
            opt('Wir können auch einfach gehen.', 'We could also just walk away.', [D('Dann musst du zuerst gehen. Ich krieg die Füße nicht hoch.', 'Then you\'ll have to go first. I can\'t get my feet to move.')])
          )
        ] },
        { type: 'fight', at: 'gesundbrunnen', duel: 'kalle_kampf', text: ['Kämpfe gegen Deniz. Weggehen beendet den Kampf', 'Fight Deniz. Walking away ends it'], enemies: { count: 0, boss: 'Deniz', bossWho: 'deniz', hp: 190, bossWeapon: 'faust' } },
        { type: 'talk', at: 'gesundbrunnen', who: 'kalle', text: ['Kalle kommt zum Ring', 'Kalle comes to the ring'], lines: [
          when(flag('kalle_kampf', 'gewonnen'), [K('Fünf Runden. Der Junge hat fünf ehrliche Runden geboxt.', 'Five rounds. The kid boxed five honest rounds.')]),
          when(flag('kalle_kampf', 'verloren'), [K('Er sollte fallen. Und er ist stehen geblieben. Hast du das gesehen?', 'He was meant to fall. And he stayed up. Did you see that?')]),
          when(flag('kalle_kampf', 'abgebrochen'), [K('Weggehen. Vierzig Jahre bring ich Leuten bei zuzuschlagen, und die beste Runde ist die, wo zwei weggehen.', 'Walking away. Forty years I\'ve taught people to hit, and the best round is the one where two of them walk out.')]),
          D('Trainer, ich wollte dir das Geld…', 'Coach, I was going to give you the money…'),
          K('Handtuch. Schuhe aus. Morgen um sechs.', 'Towel. Shoes off. Tomorrow at six.'),
          ERZ('Das heißt: Ich hab dich lieb. Deniz hat es verstanden.', 'Which means: I love you. Deniz understood.')
        ] }
      ],
      reward: { dirty: 700, respect: 18, trust: { kalle_tuer: 1 }, xp: { kampf: 45 } }
    },
    {
      title: ['Der Schlüssel zum Keller', 'The Key to the Basement'], when: { jobs: 12 },
      note: ['Tilsner braucht nach dem Kampf dringend Geld. Er verkauft den Keller. Kalle sagt, er kann nicht rechnen, aber zählen: Es reicht nicht.', 'After that fight Tilsner urgently needs money. He\'s selling the basement. Kalle says he can\'t do maths but he can count: he\'s short.'],
      after: [
        { if: flag('kalle_keller', 'jugendtreff'), t: ['An der Tür hängt ein Schild: Erst Hausaufgaben. Der Eimer steht noch da, Samir hat ihn angemalt.', 'There\'s a sign on the door: Homework first. The bucket is still there. Samir has painted it.'] },
        { if: flag('kalle_keller', 'kampfgrube'), t: ['Kalle hat den Schlüssel auf den Ringboden gelegt und ist gegangen. Er hat nicht die Tür geknallt. Es wäre leichter gewesen.', 'Kalle laid the key on the canvas and left. He didn\'t slam the door. That would have been easier.'] }
      ],
      steps: [
        { type: 'talk', at: 'leopoldplatz', who: 'makler', text: ['Verhandle mit Tilsner', 'Negotiate with Tilsner'], lines: [
          T('Sie haben mich ein Vermögen gekostet. Zweitausend, und Sie haben Ihren Schimmelkeller.', 'You\'ve cost me a fortune. Two thousand and your mouldy basement is yours.'),
          ask(
            opt('Zweitausend. Und Sie grüßen Rosi.', 'Two thousand. And you say hello to Rosi.', [T('Wer ist Rosi?', 'Who\'s Rosi?'), ICH('Die Frau mit dem Eimer.', 'The woman with the bucket.')], { cost: 2000 }),
            opt('Umsonst. Dafür erfährt keiner, wer die Wetten geschrieben hat.', 'For nothing. And nobody finds out who wrote those betting slips.', [T('Das ist Erpressung.', 'That\'s blackmail.'), ICH('Das ist Mietrecht.', 'That\'s tenancy law.')], { fx: { heat: 3, respect: 6 } })
          )
        ] },
        { type: 'choice', id: 'kalle_keller', at: 'boxkeller', who: 'kalle', text: ['Entscheide, was aus dem Keller wird', 'Decide what becomes of the basement'], lines: [
          K('Dein Keller. Dein Name im Vertrag. Ich hab nur den Schlüssel.', 'Your basement. Your name on the contract. I only have the key.'),
          S('Können wir trotzdem dienstags kommen?', 'Can we still come on Tuesdays?')
        ], options: [
          { id: 'jugendtreff', t: ['Ein Treff für die Kleinen. Ich zahle.', 'A club for the kids. I\'ll pay.'], lines: [
            K('Das bringt dir keinen Cent.', 'You won\'t make a cent.'), ICH('Ich weiß. Es kostet sogar welche.', 'I know. It\'ll even cost me a few.'),
            ERZ('Kalle dreht sich zur Wand und kontrolliert sehr lange einen Haken.', 'Kalle turns to the wall and spends a long time checking a hook.')
          ], fx: { perk: 'jugendtreff', crewLoyal: 12, respect: 25, trust: { kalle_tuer: 3 } } },
          { id: 'kampfgrube', t: ['Kämpfe. Nachts, bar, ohne Fragen.', 'Fights. At night, cash, no questions.'], lines: [
            K('Dann hast du von Tilsner mehr gekauft als den Keller.', 'Then you bought more from Tilsner than the basement.'),
            K('Der Eimer gehört Rosi. Den nimmt sie mit.', 'The bucket is Rosi\'s. She\'s taking it with her.')
          ], fx: { perk: 'kampfgrube', dirty: 2500, crewLoyal: -6, trust: { kalle_tuer: -3 } } }
        ] }
      ],
      reward: { respect: 15 }
    }
  ]
};
