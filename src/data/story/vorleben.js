// Vorleben: je ein kurzer Auftakt und eine spätere Begegnung, die darauf zurückkommt
import { says, ICH, ERZ, opt, ask, when, flag } from './dsl.js';

const S = says('alte_kundin'), J = says('jugendfreund'), B = says('trainerin'), F = says('kamerad'), K = says('schwester'), L = says('geprellter'), M = says('tuergast');
const arc = (bg, who, title, chapters) => ({ id: `vorleben_${bg}`, who, if: { bg }, title, chapters });
const wahl = (key, value, extra = {}) => ({ fx: { set: { [key]: value }, ...extra } });

export default [
  arc('taxifahrer', 'alte_kundin', ['Die letzte Fahrt', 'The Last Fare'], [
    {
      title: ['Zähler aus', 'Meter Off'], when: { tier: 1 },
      note: ['Frau Sobek hat noch meine alte Nummer. Sie braucht ein Taxi. Ich bin keins mehr, aber das ist ihr egal.', 'Frau Sobek still has my old number. She needs a taxi. I\'m not one any more, but she doesn\'t mind.'],
      after: ['Zwölf Jahre lang habe ich sie jeden Donnerstag gefahren. Ich hatte vergessen, wie leise man fahren kann.', 'I drove her every Thursday for twelve years. I\'d forgotten how quietly a car can be driven.'],
      steps: [
        { type: 'talk', at: 'schoeneberg_rathaus', who: 'alte_kundin', text: ['Hol Frau Sobek in Schöneberg ab', 'Pick up Frau Sobek in Schöneberg'], lines: [
          S('Pünktlich. Die Neuen kommen alle nach Gerät. Sie sind immer nach mir gekommen.', 'On time. The new ones all go by a gadget. You always went by me.'),
          S('Heute zum Südkreuz. Ich ziehe zu meiner Schwester. Vier Treppen gehen nicht mehr.', 'Südkreuz today. I\'m moving in with my sister. I can\'t manage four flights any more.'),
          ask(
            opt('Die Fahrt geht auf mich.', 'This one\'s on me.', [S('Unsinn. Doch? Na dann. Danke.', 'Nonsense. Really? Well then. Thank you.')], wahl('vor_taxi', 'geschenkt', { respect: 4 })),
            opt('Zähler läuft, wie immer.', 'Meter\'s running, as always.', [S('Gott sei Dank. Mitleid hätte ich nicht vertragen.', 'Thank goodness. I couldn\'t have stood pity.')], wahl('vor_taxi', 'bezahlt', { dirty: 60 }))
          )
        ] },
        { type: 'drive', ride: { type: 'taxi', color: '#ece3c6' }, at: 'suedkreuz', text: ['Fahr Frau Sobek zum Südkreuz', 'Drive Frau Sobek to Südkreuz'] }
      ],
      reward: { dirty: 120, respect: 5, xp: { fahren: 15 } }
    },
    {
      title: ['Donnerstag', 'Thursday'], when: { tier: 3, jobs: 12 },
      note: ['Eine Karte aus Friedrichshagen. Frau Sobek schreibt, sie hätte donnerstags noch nichts vor.', 'A card from Friedrichshagen. Frau Sobek writes that she still has nothing on on Thursdays.'],
      after: ['Wir haben auf den See geguckt. Sie wusste alles über mich, aus der Zeitung. Gefragt hat sie, ob ich genug esse.', 'We looked at the lake. She knew all about me from the papers. What she asked was whether I was eating properly.'],
      steps: [
        { type: 'talk', at: 'mueggelsee', who: 'alte_kundin', text: ['Besuch Frau Sobek am Müggelsee', 'Visit Frau Sobek at Müggelsee'], lines: [
          when(flag('vor_taxi', 'geschenkt'), [S('Ich schulde Ihnen noch eine Fahrt. Hier. Vierzehn achtzig. Ich habe sie die ganze Zeit in der Manteltasche getragen.', 'I still owe you for a ride. Here. Fourteen eighty. I\'ve carried it in my coat pocket all this time.')], [S('Sie haben mir damals zwanzig Cent zu viel berechnet. Ich habe es genossen, das zwei Jahre lang zu wissen.', 'You overcharged me twenty cents back then. I\'ve enjoyed knowing that for two years.')]),
          S('In der Zeitung nennen sie Sie gefährlich. Ich habe meiner Schwester gesagt: Der bremst für Tauben.', 'The papers call you dangerous. I told my sister: that one brakes for pigeons.'),
          ask(
            opt('Nicht mehr immer.', 'Not always any more.', [S('Dann fangen Sie wieder an.', 'Then start again.')]),
            opt('Immer noch.', 'I still do.', [S('Wusste ich doch.', 'I knew it.')])
          )
        ] }
      ],
      reward: { respect: 20, dirty: 15 }
    }
  ]),
  arc('dealer', 'jugendfreund', ['Rico', 'Rico'], [
    {
      title: ['Alte Ecke', 'The Old Corner'], when: { tier: 1 },
      note: ['Rico steht noch an unserer alten Ecke am Görlitzer Park. Er sagt, er steht da nur so.', 'Rico still stands on our old corner by Görlitzer Park. He says he\'s just standing there.'],
      after: [{ if: flag('vor_dealer', 'geld'), t: ['Ich habe ihm Geld gegeben. Ich weiß, wofür er es ausgibt. Er weiß, dass ich es weiß.', 'I gave him money. I know what he\'ll spend it on. He knows I know.'] }, { if: flag('vor_dealer', 'platz'), t: ['Ich habe in der Klinik angerufen. Er hat geflucht und ist eingestiegen.', 'I rang the clinic. He swore, and got into the car.'] }],
      steps: [
        { type: 'talk', at: 'goerli_nord', who: 'jugendfreund', text: ['Triff Rico am Görlitzer Park', 'Meet Rico at Görlitzer Park'], lines: [
          J('Guck an! Du siehst gut aus. Ich seh… auch aus.', 'Look at you! You look good. I look… like something.'),
          J('Weißt du noch, wie wir gesagt haben, wir fassen das Zeug nie selbst an?', 'Remember how we said we\'d never touch the stuff ourselves?'),
          ICH('Weiß ich noch.', 'I remember.'),
          ask(
            opt('Hier sind hundert. Kauf dir was zu essen.', 'Here\'s a hundred. Get something to eat.', [J('Klar. Essen. Du bist der Beste.', 'Sure. Food. You\'re the best.')], { cost: 100, ...wahl('vor_dealer', 'geld') }),
            opt('Steig ein. Ich kenne einen Arzt, der nicht fragt.', 'Get in. I know a doctor who doesn\'t ask questions.', [J('Ich hasse dich.', 'I hate you.'), ICH('Anschnallen.', 'Seat belt.')], wahl('vor_dealer', 'platz', { respect: 5 }))
          )
        ] },
        { type: 'drive', if: flag('vor_dealer', 'platz'), ride: { type: 'hatch', color: '#8a8f94' }, at: 'charite', text: ['Fahr Rico zur Charité', 'Drive Rico to the Charité'] }
      ],
      reward: { dirty: 100, respect: 5 }
    },
    {
      title: ['Was aus Rico wurde', 'What Became of Rico'], when: { tier: 3, jobs: 12 },
      note: ['Jemand hat bei Hassan nach mir gefragt. Ein Rico. Er hat Kaugummi gekauft und passend bezahlt.', 'Someone asked after me at Hassan\'s. A Rico. He bought chewing gum and paid the exact money.'],
      after: ['An manche Ecken sollte man zurückgehen. Nicht um dort zu stehen.', 'Some corners you should go back to. Just not to stand there.'],
      steps: [
        { type: 'talk', at: 'goerli_nord', who: 'jugendfreund', text: ['Triff Rico noch einmal', 'Meet Rico once more'], lines: [
          when(flag('vor_dealer', 'platz'), [
            J('Vierhundertelf Tage. Ich hab einen Schlüssel. Zu einer Wohnung! Ich mach ihn manchmal nur so auf und zu.', 'Four hundred and eleven days. I\'ve got a key. To a flat! Sometimes I lock and unlock it just because.'),
            J('Ich rede jetzt mit den Jungs am Park. Sie hören nicht zu. Ich hab ja auch nie zugehört.', 'I talk to the kids at the park now. They don\'t listen. Then again, I never did.')
          ], [
            J('Ich brauch nichts. Echt nicht. Ich wollte nur fragen, ob du damals gewusst hast, wofür die hundert waren.', 'I don\'t need anything. Really. I just wanted to ask if you knew what that hundred was for.'),
            ICH('Ja.', 'Yes.'), J('Gut. Dann war wenigstens einer von uns ehrlich.', 'Good. Then at least one of us was honest.')
          ]),
          ask(
            opt('Komm mal zum Essen vorbei.', 'Come round for dinner some time.', [J('Mit Nachtisch?', 'With pudding?')]),
            opt('Pass auf dich auf.', 'Look after yourself.', [J('Ich üb das.', 'I\'m practising.')])
          )
        ] }
      ],
      reward: { respect: 20 }
    }
  ]),
  arc('schlaeger', 'trainerin', ['Biggis Halle', 'Biggi\'s Gym'], [
    {
      title: ['Kaputte Hände', 'Broken Hands'], when: { tier: 1 },
      note: ['Biggi hat mir mit vierzehn beigebracht zuzuschlagen. Sie will wissen, was ich daraus gemacht habe.', 'Biggi taught me to throw a punch when I was fourteen. She wants to know what I\'ve made of it.'],
      after: ['Drei Minuten Pratzen. Danach hat sie meine Hände angesehen und gesagt: Die haben zu viele Leute kennengelernt.', 'Three minutes on the pads. Then she looked at my hands and said: they\'ve met too many people.'],
      steps: [
        { type: 'talk', at: 'moabit', who: 'trainerin', text: ['Besuch Biggi in Moabit', 'Visit Biggi in Moabit'], lines: [
          B('Zeig die Hände. Oh je. Für wen haust du inzwischen?', 'Show me your hands. Oh dear. Who do you hit people for these days?'),
          ask(
            opt('Für den, der zahlt. Bis jetzt.', 'Whoever pays. Until now.', [B('Das „bis jetzt“ gefällt mir.', 'I like the "until now".')], wahl('vor_schlaeger', 'ehrlich', { respect: 4 })),
            opt('Für niemanden. Ich hab mich gestoßen.', 'Nobody. I bumped into something.', [B('Zwanzigmal. An Gesichtern.', 'Twenty times. Into faces.')], wahl('vor_schlaeger', 'gelogen'))
          ),
          B('Eine Runde, komm. Ich bin einundsechzig, also streng dich an.', 'One round, come on. I\'m sixty-one, so make an effort.')
        ] },
        { type: 'fight', at: 'moabit', duel: 'vor_biggi', text: ['Eine Runde mit Biggi', 'One round with Biggi'], enemies: { count: 0, boss: 'Biggi', bossWho: 'trainerin', hp: 90, bossWeapon: 'faust' } }
      ],
      reward: { dirty: 100, respect: 5, xp: { kampf: 20 } }
    },
    {
      title: ['Licht aus', 'Lights Out'], when: { tier: 3, jobs: 12 },
      note: ['Biggi hört auf. Sie räumt den Spind aus und hat etwas gefunden, das mir gehört.', 'Biggi is retiring. She\'s clearing out her locker and has found something of mine.'],
      after: ['Meine ersten Bandagen. Sie hat meinen Namen draufgeschrieben, mit vierzehn war er noch falsch geschrieben. Ich habe sie behalten.', 'My first hand wraps. She\'d written my name on them, misspelled, back when I was fourteen. I kept them.'],
      steps: [
        { type: 'talk', at: 'moabit', who: 'trainerin', text: ['Geh noch einmal zu Biggi', 'Go and see Biggi again'], lines: [
          when(flag('vor_schlaeger', 'ehrlich'), [B('Du hast mir damals die Wahrheit gesagt. Darum sag ich dir jetzt auch eine: Du hättest auch Trainer werden können.', 'You told me the truth back then. So here\'s one for you: you could have been a coach.')], [B('Du hast dich also weiter „gestoßen“. Steht jede Woche in der Zeitung.', 'So you kept "bumping into things". It\'s in the paper every week.')]),
          when(flag('vor_biggi', 'gewonnen'), [B('Und du hast mich umgehauen. Mich! Ich hab drei Wochen damit angegeben.', 'And you floored me. Me! I bragged about it for three weeks.')], [B('Und ich hab dich stehen lassen, in deiner besten Zeit. Das nehm ich mit in die Rente.', 'And I beat you in your prime. I\'m taking that with me into retirement.')]),
          B('Hier. Deine ersten Bandagen. Riechen noch nach Angst.', 'Here. Your first hand wraps. They still smell of fear.')
        ] }
      ],
      reward: { respect: 20, crewLoyal: 4 }
    }
  ]),
  arc('autoknacker', 'jugendfreund', ['Das erste Schloss', 'The First Lock'], [
    {
      title: ['Dreizehn Sekunden', 'Thirteen Seconds'], when: { tier: 1 },
      note: ['Rico und ich haben zusammen angefangen. Er behauptet, er sei immer noch schneller.', 'Rico and I started out together. He claims he\'s still faster.'],
      after: ['Es war derselbe Parkplatz wie damals. Wir haben den Wagen hinterher zurückgestellt, gerade eingeparkt. Der Besitzer wird sich wundern.', 'It was the same car park as back then. Afterwards we put the car back, neatly parked. The owner will be puzzled.'],
      steps: [
        { type: 'talk', at: 'plaenterwald', who: 'jugendfreund', text: ['Triff Rico am Plänterwald', 'Meet Rico at Plänterwald'], lines: [
          J('Dreizehn Sekunden. Mein Rekord von damals. Und du hast die Alarmanlage angelassen.', 'Thirteen seconds. My record from back then. And you set off the alarm.'),
          ICH('Das war deine Hupe.', 'That was your horn.'),
          ask(
            opt('Eine Runde, wie früher. Aber wir bringen ihn zurück.', 'One spin, like old times. But we bring it back.', [J('Zurück? Bist du krank? …Na gut. Zurück.', 'Back? Are you ill? …Fine. Back.')], wahl('vor_knacker', 'zurueck', { respect: 4 })),
            opt('Eine Runde. Und dann zu Dragan.', 'One spin. Then to Dragan.', [J('Jetzt klingst du wieder wie du.', 'Now you sound like yourself again.')], wahl('vor_knacker', 'verkauft', { dirty: 250 }))
          )
        ] },
        { type: 'deliver', ride: { type: 'hatch', color: '#b8473a' }, at: 'treptow_ufer', fragile: 0.8, consume: true, cargo: ['Wagen', 'Car'], text: ['Dreh eine Runde bis zum Treptower Park', 'Take a spin to Treptower Park'] }
      ],
      reward: { dirty: 120, respect: 5, xp: { knacken: 20 } }
    },
    {
      title: ['Der Besitzer', 'The Owner'], when: { tier: 3, jobs: 12 },
      note: ['Rico arbeitet jetzt in einer Autowerkstatt. In einer echten. Er will mir etwas zeigen.', 'Rico works in a garage now. A real one. He wants to show me something.'],
      after: ['Derselbe rote Kleinwagen. Rico hat ihm die Bremsen gemacht, für umsonst, und dem Besitzer nichts erklärt.', 'The same little red car. Rico had done its brakes for free and explained nothing to the owner.'],
      steps: [
        { type: 'talk', at: 'treptow_ufer', who: 'jugendfreund', text: ['Triff Rico am Treptower Park', 'Meet Rico at Treptower Park'], lines: [
          when(flag('vor_knacker', 'zurueck'), [J('Kommt der rote Kleine rein. Sagt der Besitzer: Mir hat mal jemand den Wagen besser eingeparkt, als ich es kann. Ich hab mich hinter der Hebebühne totgelacht.', 'In comes the little red one. The owner says: someone once parked my car better than I can. I nearly died laughing behind the lift.')], [J('Der Besitzer von dem roten Kleinen war da. Sucht ihn immer noch. Er hat damit seine Mutter zum Arzt gefahren.', 'The owner of that little red car came in. Still looking for it. He used to drive his mother to the doctor in it.'), ICH('Schick ihm einen anderen. Auf meine Rechnung.', 'Send him another one. On my account.')]),
          J('Dreizehn Sekunden, übrigens. Mein Rekord steht. Nur mach ich die Dinger jetzt zu.', 'Thirteen seconds, by the way. My record stands. Only now I lock them up.')
        ] }
      ],
      reward: { respect: 20 }
    }
  ]),
  arc('ex_soldat', 'kamerad', ['Feld', 'Feld'], [
    {
      title: ['Antreten', 'Fall In'], when: { tier: 1 },
      note: ['Feld ist in der Stadt. Wir haben uns seit der Entlassung nicht gesehen. Er hat geschrieben: Keine Fragen, nur Bier.', 'Feld is in town. We haven\'t met since the discharge. He wrote: no questions, just beer.'],
      after: ['Wir haben über alles geredet, nur nicht darüber. Beim Gehen hat er sich mit dem Rücken zur Wand hingestellt. Ich auch.', 'We talked about everything except that. When we left he stood with his back to the wall. So did I.'],
      steps: [
        { type: 'talk', at: 'hasenheide', who: 'kamerad', text: ['Triff Feld in der Hasenheide', 'Meet Feld in Hasenheide'], lines: [
          F('Du sitzt auch immer noch so, dass du den Ausgang siehst.', 'You still sit where you can see the exit too.'),
          ask(
            opt('Schläfst du?', 'Do you sleep?', [F('Dienstags. Du?', 'Tuesdays. You?'), ICH('Donnerstags.', 'Thursdays.')], wahl('vor_soldat', 'gefragt', { respect: 4 })),
            opt('Was machst du jetzt so?', 'What do you do these days?', [F('Wachdienst. Ich bewache nachts einen Baumarkt. Es hat noch nie jemand versucht, ihn einzunehmen.', 'Security. I guard a DIY store at night. Nobody has ever tried to capture it.')], wahl('vor_soldat', 'geplaudert'))
          ),
          F('Wenn mal was ist. Egal wann. Ich bin eh wach.', 'If anything ever comes up. Any time. I\'m awake anyway.')
        ] }
      ],
      reward: { dirty: 100, respect: 6, xp: { schiessen: 15 } }
    },
    {
      title: ['Egal wann', 'Any Time'], when: { tier: 3, jobs: 12 }, need: { hours: [22, 5] },
      note: ['Drei Uhr nachts. Feld ruft an und sagt nur: Hasenheide. Dieselbe Bank.', 'Three in the morning. Feld rings and just says: Hasenheide. Same bench.'],
      after: ['Es war nichts passiert. Er wollte nur nicht allein sein. Wir haben den Sonnenaufgang bewacht. Niemand hat versucht, ihn einzunehmen.', 'Nothing had happened. He just didn\'t want to be alone. We guarded the sunrise. Nobody tried to capture it.'],
      steps: [
        { type: 'talk', at: 'hasenheide', who: 'kamerad', text: ['Geh zu Feld in die Hasenheide', 'Go to Feld in Hasenheide'], lines: [
          when(flag('vor_soldat', 'gefragt'), [F('Du hast mich damals gefragt, ob ich schlafe. Das hatte vorher keiner gefragt. Heute ist wieder so eine Nacht.', 'You asked me back then whether I sleep. Nobody had asked before. It\'s one of those nights again.')], [F('Ich wollte dir damals was sagen und hab über einen Baumarkt geredet.', 'I wanted to tell you something back then and talked about a DIY store instead.')]),
          ask(
            opt('Rutsch rüber.', 'Shove over.', [F('Danke.', 'Thanks.')]),
            opt('Ich hab Kaffee mitgebracht.', 'I brought coffee.', [F('Um drei?', 'At three?'), ICH('Wir schlafen doch eh nicht.', 'We don\'t sleep anyway.')])
          ),
          ERZ('Ihr sitzt so, dass jeder den Ausgang des anderen sieht.', 'You sit so that each of you can see the other\'s exit.')
        ] }
      ],
      reward: { respect: 22, crewLoyal: 4 }
    }
  ]),
  arc('betrueger', 'geprellter', ['Herr Lindow', 'Herr Lindow'], [
    {
      title: ['Mahnung', 'Reminder'], when: { tier: 1 },
      note: ['Ein Herr Lindow sucht mich. Ich habe ihm vor Jahren eine Brücke verkauft. Also, einen Anteil daran.', 'A Herr Lindow is looking for me. Years ago I sold him a bridge. Well, a share of one.'],
      after: [{ if: flag('vor_betrug', 'bezahlt'), t: ['Ich habe ihm das Geld zurückgegeben. Er hat nachgezählt und mir eine Quittung geschrieben. Eine echte.', 'I gave him his money back. He counted it and wrote me a receipt. A real one.'] }, { if: flag('vor_betrug', 'vertroestet'), t: ['Ich habe ihm die Dividende für nächstes Jahr versprochen. Er hat genickt. Ich bin sehr gut in meinem Beruf.', 'I promised him a dividend next year. He nodded. I am very good at my job.'] }],
      steps: [
        { type: 'talk', at: 'oberbaum_west', who: 'geprellter', text: ['Triff Herrn Lindow an der Oberbaumbrücke', 'Meet Herr Lindow at Oberbaumbrücke'], lines: [
          L('Ich komme jeden Sonntag her und sehe mir meinen Anteil an. Der vierte Pfeiler, nicht wahr?', 'I come here every Sunday to look at my share. The fourth pillar, isn\'t it?'),
          ask(
            opt('Es gibt keinen Anteil. Hier ist Ihr Geld.', 'There is no share. Here\'s your money.', [L('Das wusste ich. Seit dem zweiten Sonntag. Ich wollte sehen, ob Sie es auch wissen.', 'I knew that. Since the second Sunday. I wanted to see if you knew it too.')], { cost: 300, ...wahl('vor_betrug', 'bezahlt', { respect: 8 }) }),
            opt('Der vierte Pfeiler, genau. Dividende kommt.', 'The fourth pillar, exactly. The dividend\'s coming.', [L('Ich habe Zeit.', 'I have time.')], wahl('vor_betrug', 'vertroestet'))
          )
        ] }
      ],
      reward: { dirty: 100, respect: 4, xp: { charisma: 20 } }
    },
    {
      title: ['Der vierte Pfeiler', 'The Fourth Pillar'], when: { tier: 3, jobs: 12 },
      note: ['Lindow steht wieder an der Brücke. Er hat einen Klappstuhl dabei und einen zweiten für mich.', 'Lindow is back at the bridge. He\'s brought a folding chair, and a second one for me.'],
      after: ['Er verkauft jetzt selbst Anteile. An Kinder, für ein Bonbon das Stück. Jedes bekommt eine Urkunde. Der vierte Pfeiler gehört inzwischen dreißig Leuten.', 'He sells shares himself now. To children, for a sweet apiece. Each gets a certificate. Thirty people own the fourth pillar by now.'],
      steps: [
        { type: 'talk', at: 'oberbaum_west', who: 'geprellter', text: ['Setz dich zu Herrn Lindow', 'Sit down with Herr Lindow'], lines: [
          when(flag('vor_betrug', 'bezahlt'), [L('Sie haben zurückgezahlt. Das hat mich so durcheinandergebracht, dass ich weiter hergekommen bin. Ohne Grund ist es hier viel schöner.', 'You paid me back. It confused me so much that I kept coming. It\'s much nicer here without a reason.')], [L('Keine Dividende, wie? Macht nichts. Sie haben mir einen Grund verkauft, sonntags rauszugehen. Der war sein Geld wert.', 'No dividend, eh? Never mind. You sold me a reason to go out on Sundays. It was worth the money.')]),
          L('Möchten Sie einen Anteil? Kostet ein Bonbon.', 'Would you like a share? It costs a sweet.'),
          ask(
            opt('Ich nehme zwei.', 'I\'ll take two.', [L('Spekulant.', 'Speculator.')]),
            opt('Ist das nicht Betrug?', 'Isn\'t that fraud?', [L('Ich hatte einen guten Lehrer.', 'I had a good teacher.')])
          )
        ] }
      ],
      reward: { respect: 20 }
    }
  ]),
  arc('tuersteher', 'tuergast', ['Mandy', 'Mandy'], [
    {
      title: ['Nicht auf der Liste', 'Not on the List'], when: { tier: 1 }, need: { hours: [20, 5] },
      note: ['Mandy habe ich drei Jahre lang jeden Samstag nicht reingelassen. Jetzt will sie wissen, warum.', 'I turned Mandy away every Saturday for three years. Now she wants to know why.'],
      after: ['Man merkt sich an der Tür Tausende Gesichter. Man vergisst nur, dass die sich auch deins merken.', 'You remember thousands of faces on the door. You just forget that they remember yours too.'],
      steps: [
        { type: 'talk', at: 'warschauer', who: 'tuergast', text: ['Triff Mandy an der Warschauer Straße', 'Meet Mandy on Warschauer Straße'], lines: [
          M('Hundertvierzig Samstage. Ich hab mitgezählt. Warum nie?', 'A hundred and forty Saturdays. I kept count. Why never?'),
          ask(
            opt('Drinnen war jemand, der dir wehgetan hätte.', 'There was someone in there who would have hurt you.', [M('Der mit dem Ring? …Das hättest du sagen können.', 'The one with the ring? …You could have said.'), ICH('Du wärst trotzdem rein.', 'You\'d have gone in anyway.'), M('Ja. Stimmt.', 'Yes. True.')], wahl('vor_tuer', 'geschuetzt', { respect: 4 })),
            opt('Schlechte Laune. Meine.', 'Bad mood. Mine.', [M('Hundertvierzigmal?', 'A hundred and forty times?'), ICH('Es waren schwere Jahre.', 'They were hard years.')], wahl('vor_tuer', 'laune'))
          ),
          M('Ich mach jetzt meinen eigenen Laden auf. Rat mal, wer nicht reinkommt.', 'I\'m opening my own place. Guess who\'s not getting in.')
        ] }
      ],
      reward: { dirty: 100, respect: 5, xp: { charisma: 15 } }
    },
    {
      title: ['Samstag hunderteinundvierzig', 'Saturday One Hundred and Forty-One'], when: { tier: 3, jobs: 12 }, need: { hours: [20, 5] },
      note: ['Mandys Laden läuft. Vor der Tür steht eine Schlange. Ich soll mich hinten anstellen, hat sie geschrieben.', 'Mandy\'s place is doing well. There\'s a queue outside. She wrote that I should join the back of it.'],
      after: ['Ich habe vierzig Minuten gewartet. Drinnen gab es ein reserviertes Glas mit meinem Namen. Und eine Rechnung.', 'I waited forty minutes. Inside there was a glass with my name on it. And a bill.'],
      steps: [
        { type: 'hold', at: 'warschauer', secs: 8, text: ['Stell dich in Mandys Schlange an', 'Join Mandy\'s queue'] },
        { type: 'talk', at: 'warschauer', who: 'tuergast', text: ['Sprich mit Mandy an der Tür', 'Talk to Mandy at the door'], lines: [
          when(flag('vor_tuer', 'geschuetzt'), [M('Der mit dem Ring stand gestern hier. Ich hab ihn weggeschickt. Jetzt weiß ich, wie sich das von deiner Seite anfühlt.', 'The one with the ring was here yesterday. I turned him away. Now I know what it feels like from your side.')], [M('Heute hab ich schlechte Laune.', 'I\'m in a bad mood tonight.'), ICH('Verstehe.', 'I understand.'), M('…Nee. Geht nicht. Ich bin nicht du. Komm rein.', '…No. Can\'t do it. I\'m not you. Come in.')]),
          ask(
            opt('Danke. Schöner Laden.', 'Thanks. Lovely place.', [M('Ja, nicht? Und alle Fluchtwege sind frei.', 'Isn\'t it? And all the fire exits are clear.')]),
            opt('Steh ich auf der Liste?', 'Am I on the list?', [M('Du bist die Liste.', 'You are the list.')])
          )
        ] }
      ],
      reward: { respect: 20, crewLoyal: 3 }
    }
  ])
];
