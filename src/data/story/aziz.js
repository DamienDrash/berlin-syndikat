// Onkel Aziz: „Der letzte Friede“. Rückgrat der Haupthandlung; aziz_erbe bestimmt, wie das Endspiel beginnt.
import { says, ICH, ERZ, opt, ask, hub, when, flag, fx } from './dsl.js';

const A = says('aziz'), L = says('leyla'), B = says('borchert'), V = says('madame_vu'), K = says('kostja'), N = says('wirt');

export default {
  id: 'aziz', contact: 'onkel_aziz', title: ['Der letzte Friede', 'The Last Peace'],
  chapters: [
    {
      title: ['Tee und Schach', 'Tea and Chess'], when: { tier: 3, jobs: 4 }, need: { hours: [11, 22] },
      note: ['Onkel Aziz spielt Schach mit mir. Er vergisst manchmal, wer am Zug ist. Er vergisst nie, wer ihn belogen hat.', 'Uncle Aziz plays chess with me. Sometimes he forgets whose turn it is. He never forgets who lied to him.'],
      after: [
        { if: flag('aziz_wert', 'wort'), t: ['Ich habe gesagt, das Wort zählt am meisten. Aziz hat genickt und meinen Springer geschlagen.', 'I said a person\'s word counts most. Aziz nodded and took my knight.'] },
        { if: flag('aziz_wert', 'leute'), t: ['Ich habe gesagt, die eigenen Leute zählen am meisten. Aziz hat sehr lange auf seine Bauern geguckt.', 'I said your own people count most. Aziz looked at his pawns for a very long time.'] },
        { if: flag('aziz_wert', 'macht'), t: ['Ich habe gesagt, am Ende zählt die Macht. Aziz hat mir seinen König gegeben. „Hier. Und jetzt?“', 'I said in the end it\'s power that counts. Aziz handed me his king. "Here. Now what?"'] },
        { t: ['Vor dreißig Jahren hat er acht Gruppen an einen Tisch gesetzt. Dieser Friede hält, solange er sich an ihn erinnert.', 'Thirty years ago he sat eight crews down at one table. That peace will hold for as long as he remembers it.'] }
      ],
      steps: [
        { type: 'talk', at: 'aziz_lokal', who: 'aziz', text: ['Trink Tee mit Onkel Aziz', 'Have tea with Uncle Aziz'], lines: [
          A('Setz dich. Du spielst Weiß. Wer Weiß spielt, muss anfangen, das ist die ganze Strafe.', 'Sit. You play white. White has to begin, that\'s the whole punishment.'),
          ask(
            opt('(Bauer nach vorn)', '(Push a pawn)', [A('Vorsichtig. Gut. Vorsichtige Leute leben lang und langweilen sich.', 'Careful. Good. Careful people live long and get bored.')]),
            opt('(Springer heraus)', '(Bring out a knight)', [A('Aha. Einer, der über andere hinwegspringt.', 'Aha. One who jumps over others.')])
          ),
          A('Drei Fragen. Die erste: Was zählt am meisten?', 'Three questions. The first: what counts most?'),
          ask(
            opt('Das Wort, das man gibt.', 'The word you give.', [A('Dann gib es selten.', 'Then give it rarely.')], { fx: { set: { aziz_wert: 'wort' } } }),
            opt('Die Leute, die zu einem stehen.', 'The people who stand by you.', [A('Dann zähl sie oft.', 'Then count them often.')], { fx: { set: { aziz_wert: 'leute' } } }),
            opt('Macht. Der Rest ist Dekoration.', 'Power. The rest is decoration.', [A('Dann häng dir schöne Dekoration auf. Du wirst viel allein sein.', 'Then put up nice decorations. You\'ll be alone a lot.')], { fx: { set: { aziz_wert: 'macht' } } })
          ),
          A('Die zweite: Jemand hat dich betrogen und bereut es. Was tust du?', 'The second: someone cheated you and regrets it. What do you do?'),
          ask(
            opt('Ich verzeihe. Einmal.', 'I forgive. Once.', [A('Einmal ist eine gute Zahl.', 'Once is a good number.')], { fx: { set: { aziz_milde: 'milde' } } }),
            opt('Er bezahlt. Dann ist es gut.', 'They pay. Then we\'re even.', [A('So hält man Bücher. Und manchmal Frieden.', 'That\'s how you keep books. And sometimes peace.')], { fx: { set: { aziz_milde: 'haerte' } } })
          ),
          A('Die dritte… Moment. Wer war am Zug?', 'The third… one moment. Whose move was it?'),
          ask(
            opt('Du, Onkel.', 'Yours, Uncle.', [A('Ich weiß. Ich wollte sehen, ob du die Wahrheit sagst.', 'I know. I wanted to see if you\'d tell the truth.'), ERZ('Er weiß es nicht. Leyla, am Tresen, sieht kurz weg.', 'He doesn\'t know. Behind the counter, Leyla looks away for a moment.')], { fx: { respect: 6, set: { aziz_zug: 'ehrlich' } } }),
            opt('Ich.', 'Mine.', [A('So? Dann zieh.', 'Is it? Then move.'), ERZ('Er lächelt dabei nicht.', 'He isn\'t smiling.')], { fx: { set: { aziz_zug: 'gelogen' } } })
          )
        ] },
        { type: 'talk', at: 'aziz_lokal', who: 'leyla', text: ['Leyla will dich kurz sprechen', 'Leyla wants a quick word'], lines: [
          L('Seine Enkelin. Ich mach hier die Buchhaltung und seit einem Jahr auch sein Gedächtnis.', 'His granddaughter. I do the books here, and for the past year his memory as well.'),
          L('Die anderen dürfen es nicht merken. Der Friede ist kein Vertrag. Er ist ein alter Mann, vor dem alle aufstehen.', 'The others mustn\'t notice. The peace isn\'t a contract. It\'s an old man everyone stands up for.'),
          ICH('Und wenn er sich nicht mehr erinnert?', 'And when he can\'t remember any more?'),
          L('Darum sitzt du hier.', 'That\'s why you\'re sitting here.')
        ] }
      ],
      reward: { respect: 18, trust: { onkel_aziz: 1 }, xp: { charisma: 25 } }
    },
    {
      title: ['Drei Einladungen', 'Three Invitations'], when: { jobs: 6 },
      note: ['Aziz will noch einmal alle an einen Tisch holen. Ich bringe die Einladungen. Leyla sagt: Bei jedem gelten andere Regeln, und jeder hält seine für die einzigen.', 'Aziz wants everyone at one table again. I\'m delivering the invitations. Leyla says everyone has different rules, and everyone thinks theirs are the only ones.'],
      after: [
        { if: flag('aziz_borchert', 'beleidigt'), t: ['Borchert hat die Karte mit zwei Fingern genommen, wie etwas Nasses. Er vergisst so etwas nicht.', 'Borchert took the card with two fingers, like something wet. He won\'t forget that.'] },
        { if: flag('aziz_kostja', 'beleidigt'), t: ['Kostja hat gelacht, aber nur mit dem Mund.', 'Kostja laughed, but only with his mouth.'] },
        { t: ['Alle drei kommen. Madame Vu bringt ihren eigenen Tee mit, Borchert seinen eigenen Stuhl, Kostja Hunger.', 'All three are coming. Madame Vu is bringing her own tea, Borchert his own chair, Kostja an appetite.'] }
      ],
      steps: [
        { type: 'talk', at: 'aziz_lokal', who: 'leyla', text: ['Hol bei Leyla die Einladungen ab', 'Collect the invitations from Leyla'], lines: [
          L('Borchert, Altmilieu vom Kudamm: siezen, Hut ab, nicht über Geld reden. Er redet von selbst darüber.', 'Borchert, old school, from the Kudamm: be formal, hat off, don\'t mention money. He\'ll bring it up himself.'),
          L('Madame Vu, Logistik im Osten: Sie bietet dir Tee an. Lehn einmal ab, nimm beim zweiten Mal an.', 'Madame Vu, logistics in the east: she\'ll offer you tea. Decline once, accept the second time.'),
          L('Kostja von den Spree Wolves: Er testet dich. Guck nicht weg, aber gewinn auch nicht.', 'Kostja from the Spree Wolves: he\'ll test you. Don\'t look away, but don\'t win either.')
        ] },
        { type: 'talk', at: 'savignyplatz', who: 'borchert', text: ['Bring Borchert die Einladung', 'Take Borchert his invitation'], lines: [
          B('Ja? Ich kaufe nichts, und wenn doch, dann das ganze Haus.', 'Yes? I\'m not buying anything, and if I am, it\'s the whole building.'),
          ask(
            opt('Herr Borchert, Aziz lässt Sie grüßen und bittet Sie zu Tisch.', 'Herr Borchert, Aziz sends his regards and requests your company at dinner.', [B('Sieh an. Es gibt noch Manieren. Und sie tragen eine Lederjacke.', 'Well, well. Manners still exist. And they\'re wearing a leather jacket.')], { fx: { set: { aziz_borchert: 'geehrt' }, rel: { kudamm_altmilieu: 8 }, add: { aziz_helfer: 1 } } }),
            opt('Hier, für dich. Es gibt was zu essen.', 'Here, this is for you. There\'s food.', [B('Für „dich“. Aha.', 'For "you". I see.')], { fx: { set: { aziz_borchert: 'beleidigt' }, rel: { kudamm_altmilieu: -8 } } }),
            opt('Es geht um viel Geld, Herr Borchert.', 'There\'s a lot of money involved, Herr Borchert.', [B('Über Geld spricht man nicht. Wie viel?', 'One doesn\'t talk about money. How much?')], { fx: { set: { aziz_borchert: 'beleidigt' } } })
          )
        ] },
        { type: 'talk', at: 'lichtenberg_bhf', who: 'madame_vu', save: true, text: ['Bring Madame Vu die Einladung', 'Take Madame Vu her invitation'], lines: [
          V('Sie haben einen weiten Weg. Tee?', 'You\'ve come a long way. Tea?'),
          ask(
            opt('Danke, machen Sie sich keine Umstände.', 'Thank you, please don\'t go to any trouble.', [V('Es macht keine Umstände. Tee?', 'It\'s no trouble. Tea?'), ICH('Dann sehr gern.', 'Then I\'d love some.'), V('Leyla hat Ihnen geholfen. Gut. Wer sich helfen lässt, ist nicht dumm.', 'Leyla helped you. Good. People who accept help aren\'t stupid.')], { fx: { set: { aziz_vu: 'geehrt' }, rel: { ost_logistik: 8 }, add: { aziz_helfer: 1 } } }),
            opt('Gern, sofort, ich bin durstig.', 'Yes please, right now, I\'m thirsty.', [V('Dann trinken Sie. Durst ist auch eine Antwort.', 'Then drink. Thirst is an answer too.')], { fx: { set: { aziz_vu: 'geduldet' } } }),
            opt('Keine Zeit. Hier ist die Karte.', 'No time. Here\'s the card.', [V('Menschen ohne Zeit kommen oft zu spät. Ich komme trotzdem. Wegen Aziz.', 'People with no time are often late. I\'ll come anyway. For Aziz.')], { fx: { set: { aziz_vu: 'beleidigt' }, rel: { ost_logistik: -8 } } })
          )
        ] },
        { type: 'talk', at: 'alex', who: 'kostja', save: true, text: ['Bring Kostja die Einladung', 'Take Kostja his invitation'], lines: [
          ERZ('Kostja drückt dir die Hand. Er drückt. Er drückt immer noch.', 'Kostja shakes your hand. He squeezes. He\'s still squeezing.'),
          ask(
            opt('(Gegenhalten, ihn ansehen)', '(Hold on, look at him)', [K('Ha! Gut. Meine Finger sind auch taub.', 'Ha! Good. I can\'t feel my fingers either.')], { fx: { set: { aziz_kostja: 'geehrt' }, rel: { spree_wolves: 8 }, add: { aziz_helfer: 1 } } }),
            opt('(Fester zudrücken)', '(Squeeze harder)', [K('Aua. Schön. Merk ich mir.', 'Ow. Lovely. I\'ll remember that.')], { fx: { set: { aziz_kostja: 'beleidigt' }, rel: { spree_wolves: -8 } } }),
            opt('Ich brauch die Hand noch.', 'I still need that hand.', [K('Wofür? Zum Kartenaustragen? Na komm, gib her.', 'What for? Delivering cards? Come on, let\'s have it.')], { fx: { set: { aziz_kostja: 'geduldet' } } })
          )
        ] }
      ],
      reward: { dirty: 900, respect: 18, trust: { onkel_aziz: 1 } }
    },
    {
      title: ['Der Tisch', 'The Table'], when: { jobs: 9 }, need: { hours: [18, 1] },
      note: ['Heute Abend sitzen sie alle an einem Tisch. Leyla hat die Messer selbst gezählt.', 'Tonight they\'re all sitting at one table. Leyla counted the knives herself.'],
      after: ['Bewaffnete, durch die Küche. Jemand hat ihnen gesagt, wann und wo. Aziz ist unverletzt. Er hat im Auto gefragt, ob das Essen geschmeckt hat.', 'Armed men, through the kitchen. Someone told them when and where. Aziz is unharmed. In the car he asked whether we\'d enjoyed the food.'],
      steps: [
        { type: 'talk', at: 'aziz_lokal', who: 'aziz', text: ['Setz dich zu Aziz an den Tisch', 'Join Aziz at the table'], lines: [
          A('Vor dreißig Jahren saßen wir hier. Es gab Linsensuppe. Danach hat zwei Jahre keiner geschossen.', 'We sat here thirty years ago. There was lentil soup. After that nobody fired a shot for two years.'),
          B('Es waren Bohnen.', 'It was beans.'),
          A('Dann hast du die falsche Suppe gegessen, Borchert. Das erklärt vieles.', 'Then you ate the wrong soup, Borchert. That explains a lot.'),
          K('Ist die Tür zur Küche immer offen?', 'Is the kitchen door always open?'),
          ERZ('Leyla stellt ein Glas ab. Es klirrt, obwohl der Tisch stillsteht.', 'Leyla puts down a glass. It rattles, though the table isn\'t moving.')
        ] },
        { type: 'defend', at: 'aziz_lokal', secs: 60, waves: 3, hp: 260, helpers: { flag: 'aziz_helfer', max: 3, looks: ['leyla', 'wirt', 'madame_vu'] }, enemies: { count: 4, hp: 80, weapon: 'pistole' }, text: ['Verteidige das Restaurant', 'Defend the restaurant'] },
        { type: 'escort', who: 'aziz', at: 'aziz_haus', waves: [0.45], enemies: { count: 3, hp: 80, weapon: 'pistole' }, save: true, text: ['Bring Aziz sicher nach Hause', 'Get Aziz home safely'] },
        { type: 'talk', at: 'aziz_haus', who: 'aziz', text: ['Sprich mit Aziz', 'Talk to Aziz'], lines: [
          A('Früher hätte ich gewusst, wer das war, bevor der erste Teller fiel.', 'In the old days I\'d have known who it was before the first plate fell.'),
          A('Finde es heraus. Und dann denk an deine Antwort auf meine zweite Frage.', 'Find out. And then remember your answer to my second question.'),
          when(flag('aziz_milde', 'milde'), [ICH('Ich verzeihe. Einmal.', 'I forgive. Once.')], [ICH('Er bezahlt. Dann ist es gut.', 'They pay. Then we\'re even.')]),
          A('Siehst du. So etwas merke ich mir.', 'You see. That sort of thing I remember.')
        ] }
      ],
      reward: { dirty: 1100, respect: 28, trust: { onkel_aziz: 1 } }
    },
    {
      title: ['Wer hat geredet?', 'Who Talked?'], when: { jobs: 11 },
      note: ['Drei Leute wussten von der offenen Küchentür: Nabil, der Wirt. Borchert. Kostja. Einer davon hat sie verkauft.', 'Three people knew about the open kitchen door: Nabil the landlord. Borchert. Kostja. One of them sold it.'],
      after: [
        { if: flag('aziz_anklage', 'richtig'), t: ['Ich hatte recht. Es fühlt sich nicht so an, wie man denkt.', 'I was right. It doesn\'t feel the way you\'d think.'] },
        { if: flag('aziz_anklage', 'falsch'), t: ['Ich habe den Falschen beschuldigt, vor Zeugen. Leyla hat mir danach den Beweis hingelegt, ohne ein Wort. Das kostet mich noch Jahre.', 'I accused the wrong person, in front of witnesses. Afterwards Leyla laid the proof in front of me without a word. That will cost me for years.'] },
        { if: flag('aziz_taeter', 'borchert'), t: ['Borchert. Wegen einer Karte und eines falschen Wortes. Menschen führen Kriege wegen weniger.', 'Borchert. Over a card and a wrong word. People go to war over less.'] },
        { if: flag('aziz_taeter', 'kostja'), t: ['Kostja. Er wollte wissen, ob ich gewinne, wenn es keine Hand mehr zu drücken gibt.', 'Kostja. He wanted to know if I\'d win when there was no hand left to squeeze.'] },
        { if: flag('aziz_taeter', 'wirt'), t: ['Nabil. Zwanzig Jahre Suppe, dann Spielschulden und eine offene Tür. Er hat geweint, bevor ich etwas gesagt habe.', 'Nabil. Twenty years of soup, then gambling debts and an open door. He was crying before I said a word.'] }
      ],
      steps: [
        { type: 'talk', at: 'aziz_lokal', who: 'leyla', text: ['Beginne die Suche bei Leyla', 'Start the search with Leyla'], lines: [
          // Wer es war, hängt davon ab, wie die Einladungen überbracht wurden
          when(flag('aziz_borchert', 'beleidigt'), [fx({ set: { aziz_taeter: 'borchert' } })], [
            when(flag('aziz_kostja', 'beleidigt'), [fx({ set: { aziz_taeter: 'kostja' } })], [fx({ set: { aziz_taeter: 'wirt' } })])
          ]),
          L('Die Küchentür war von innen offen. Und einer von den Angreifern hat das hier verloren.', 'The kitchen door was open from the inside. And one of the attackers dropped this.'),
          when(flag('aziz_taeter', 'borchert'), [ERZ('Ein Streichholzheft. Hotelbar am Kurfürstendamm, goldene Schrift.', 'A book of matches. Hotel bar on Kurfürstendamm, gold lettering.')]),
          when(flag('aziz_taeter', 'kostja'), [ERZ('Ein Garderobenzettel vom Alexanderplatz. Auf der Rückseite ein Wolf, mit Kugelschreiber.', 'A cloakroom ticket from Alexanderplatz. On the back, a wolf in ballpoint.')]),
          when(flag('aziz_taeter', 'wirt'), [ERZ('Ein Wettschein. Auf der Rückseite: „Küche, 20 Uhr“. Die Zwei hat einen Kringel, wie auf der Speisekarte.', 'A betting slip. On the back: "Kitchen, 8 pm". The eight has a curl, just like on the menu.')])
        ] },
        { type: 'search', at: 'aziz_lokal', radius: 18, text: ['Sieh dich am Restaurant um', 'Look around the restaurant'], spots: [
          { key: true, lines: [ERZ('Das Schloss ist heil. Die Tür wurde nicht aufgebrochen. Jemand wusste, dass sie offen sein würde.', 'The lock is intact. The door wasn\'t forced. Someone knew it would be open.')] },
          { key: true, lines: [
            when(flag('aziz_taeter', 'borchert'), [ERZ('Reifenspuren einer schweren Limousine. Und eine Zigarre, halb geraucht, teuer ausgedrückt.', 'Tyre marks from a heavy saloon. And a cigar, half smoked, expensively stubbed out.')]),
            when(flag('aziz_taeter', 'kostja'), [ERZ('Drei Motorräder haben hier gewartet. Der Ölfleck ist noch frisch.', 'Three motorbikes waited here. The oil stain is still fresh.')]),
            when(flag('aziz_taeter', 'wirt'), [ERZ('Nabils Schürze in der Tonne, darin ein Mahnschreiben. Wettbüro, letzte Frist.', 'Nabil\'s apron in the bin with a reminder inside. Betting shop, final notice.')])
          ] }
        ] },
        { type: 'talk', at: 'aziz_lokal', who: 'wirt', text: ['Befrage Nabil', 'Question Nabil'], lines: [
          N('Ich hab die Tür aufgelassen wegen dem Dampf! Das mach ich seit zwanzig Jahren!', 'I left the door open for the steam! I\'ve done it for twenty years!'),
          when(flag('aziz_taeter', 'wirt'), [ERZ('Er sieht dabei die Suppe an, nicht dich.', 'He\'s looking at the soup as he says it, not at you.')], [ERZ('Er sieht dich an. Er hat eine Beule am Kopf und vergessen, sie zu erwähnen.', 'He looks you in the eye. He\'s got a lump on his head and has forgotten to mention it.')])
        ] },
        { type: 'talk', at: 'savignyplatz', who: 'borchert', save: true, text: ['Befrage Borchert', 'Question Borchert'], lines: [
          when(flag('aziz_taeter', 'borchert'), [
            B('Schlimme Sache. Durch die Küche, höre ich. Drei Mann erst, dann vier.', 'Terrible business. Through the kitchen, I hear. Three men first, then four.'), ICH('Sie saßen unterm Tisch. Woher wissen Sie, wie viele?', 'You were under the table. How do you know how many?'), B('Ich zähle immer. Gewohnheit.', 'I always count. Habit.')
          ], [B('Man hat auf MICH geschossen. Mein Stuhl! Eichenholz! Achtzehnhundertneunzig!', 'They shot at ME. My chair! Oak! Eighteen-ninety!')])
        ] },
        { type: 'talk', at: 'alex', who: 'kostja', save: true, text: ['Befrage Kostja', 'Question Kostja'], lines: [
          when(flag('aziz_taeter', 'kostja'), [
            K('Hast du gewonnen? Dachte ich mir. Du drückst ja gern fester.', 'Did you win? Thought so. You like to squeeze harder.'), ICH('Du hast nach der Küchentür gefragt.', 'You asked about the kitchen door.'), K('Es hat gezogen.', 'There was a draught.')
          ], [K('Ich hab einen Teller vor Madame Vu gehalten. Einen Teller! Wie im Film. Er ist kaputt, ich lebe, sie hat gelacht.', 'I held up a plate in front of Madame Vu. A plate! Like in a film. It broke, I\'m alive, she laughed.')])
        ] },
        { type: 'talk', at: 'aziz_haus', who: 'leyla', save: true, text: ['Sag Leyla, wer es war', 'Tell Leyla who it was'], lines: [
          L('Aziz schläft. Sag es mir. Wer?', 'Aziz is asleep. Tell me. Who?'),
          ask(
            opt('Borchert.', 'Borchert.', [when(flag('aziz_taeter', 'borchert'), [fx({ set: { aziz_anklage: 'richtig' }, respect: 15, strength: { kudamm_altmilieu: -10 } })], [fx({ set: { aziz_anklage: 'falsch' }, rel: { kudamm_altmilieu: -30 } })])]),
            opt('Kostja.', 'Kostja.', [when(flag('aziz_taeter', 'kostja'), [fx({ set: { aziz_anklage: 'richtig' }, respect: 15, strength: { spree_wolves: -10 } })], [fx({ set: { aziz_anklage: 'falsch' }, rel: { spree_wolves: -30 } })])]),
            opt('Nabil.', 'Nabil.', [when(flag('aziz_taeter', 'wirt'), [fx({ set: { aziz_anklage: 'richtig' }, respect: 15 })], [fx({ set: { aziz_anklage: 'falsch' }, respect: -15 })])])
          ),
          when(flag('aziz_anklage', 'richtig'), [L('Ja. Das habe ich befürchtet.', 'Yes. I was afraid of that.')], [L('Nein. Ich habe eben den Anruf bekommen, der es beweist. Du hast einen Unschuldigen beschuldigt.', 'No. I\'ve just had the call that proves it. You\'ve accused an innocent man.')]),
          when(flag('aziz_milde', 'milde'), [ICH('Aziz soll entscheiden, was passiert. Ich habe ihm Milde versprochen.', 'Aziz should decide what happens. I promised him mercy.')], [ICH('Wer es war, bezahlt. Das habe ich Aziz gesagt.', 'Whoever it was pays. That\'s what I told Aziz.')])
        ] }
      ],
      reward: { dirty: 800, respect: 15, trust: { onkel_aziz: 1 } }
    },
    {
      title: ['Der leere Stuhl', 'The Empty Chair'], when: { jobs: 15 }, need: { hours: [17, 23] },
      note: ['Aziz bittet noch einmal zum Schach. Leyla hat gesagt: Zieh etwas Ordentliches an.', 'Aziz has asked for one more game of chess. Leyla said: wear something decent.'],
      after: [
        { if: flag('aziz_erbe', 'frieden'), t: ['Ich habe den Stuhl genommen und die alte Abmachung mit ihm. Aziz hat mir den König gegeben. „Pass auf ihn auf. Er kann fast nichts.“', 'I took the chair, and the old agreement along with it. Aziz gave me the king. "Look after him. He can do hardly anything."'] },
        { if: flag('aziz_erbe', 'bruch'), t: ['Ich habe den Stuhl genommen und das Papier zerrissen. Es war ganz still. Aziz hat gefragt, wer ich bin. Ich weiß nicht, ob er es vergessen hatte.', 'I took the chair and tore up the paper. It was very quiet. Aziz asked who I was. I don\'t know whether he\'d forgotten.'] }
      ],
      steps: [
        { type: 'talk', at: 'aziz_lokal', who: 'aziz', text: ['Spiel mit Aziz die letzte Partie', 'Play a last game with Aziz'], lines: [
          A('Setz dich. Du spielst Schwarz. Heute darfst du antworten.', 'Sit. You play black. Today you get to answer.'),
          when(flag('aziz_zug', 'ehrlich'), [A('Beim ersten Mal hast du mir gesagt, dass ich am Zug bin. Es hätte dir genützt zu lügen. Das habe ich mir gemerkt.', 'The first time, you told me it was my move. Lying would have helped you. I remembered that.')], [A('Beim ersten Mal hast du mich einen Zug lang belogen. Ich habe dich trotzdem weiterspielen lassen. Das hast du dir hoffentlich gemerkt.', 'The first time, you lied to me about one move. I let you play on anyway. I hope you remembered that.')]),
          when(flag('aziz_wert', 'wort'), [A('Das Wort, hast du gesagt. Gleich wirst du eins geben müssen.', 'A person\'s word, you said. You\'ll have to give one in a moment.')]),
          when(flag('aziz_wert', 'leute'), [A('Die Leute, hast du gesagt. Dreieinhalb Millionen sind es. Ungefähr.', 'The people, you said. There are three and a half million of them. Roughly.')]),
          when(flag('aziz_wert', 'macht'), [A('Die Macht, hast du gesagt. Hier ist sie. Sie wackelt ein bisschen, das linke Bein ist kürzer.', 'Power, you said. Here it is. It wobbles a bit, the left leg\'s shorter.')])
        ] },
        { type: 'choice', id: 'aziz_erbe', at: 'aziz_lokal', who: 'aziz', text: ['Entscheide über den alten Frieden', 'Decide the fate of the old peace'], lines: [
          A('Das Papier haben acht Leute unterschrieben. Sechs sind tot, einer streitet es ab, einer vergisst es.', 'Eight people signed this paper. Six are dead, one denies it, one is forgetting it.'),
          A('Du bekommst den Stuhl so oder so. Das Papier musst du wollen.', 'You get the chair either way. The paper you have to want.')
        ], options: [
          { id: 'frieden', t: ['Ich unterschreibe. Der Friede gilt weiter.', 'I\'ll sign. The peace stands.'], lines: [
            A('Dann wirst du oft nachgeben müssen und selten Danke hören. Willkommen.', 'Then you\'ll have to give way often and seldom hear thank you. Welcome.'),
            ERZ('Leyla legt einen Stift hin. Sie hatte ihn schon in der Hand.', 'Leyla lays down a pen. She already had it in her hand.')
          ], fx: { perk: 'aziz_friede', rel: { all: 20 }, respect: 30, trust: { onkel_aziz: 4 } } },
          { id: 'bruch', t: ['Kein Papier. Ab jetzt gilt, was ich sage.', 'No paper. From now on, what I say goes.'], lines: [
            ERZ('Das Papier ist alt. Es reißt fast von selbst.', 'The paper is old. It almost tears by itself.'),
            A('So hat Berlin früher geklungen.', 'That\'s what Berlin used to sound like.')
          ], fx: { perk: 'aziz_bruch', rel: { all: -30 }, strength: { all: -8 }, dirty: 6000, respect: 60, trust: { onkel_aziz: -3 } } }
        ] },
        { type: 'talk', at: 'aziz_lokal', who: 'leyla', text: ['Sprich mit Leyla', 'Talk to Leyla'], lines: [
          when(flag('aziz_erbe', 'frieden'), [L('Er hat heute alles gewusst. Den ganzen Abend. Ich wollte, dass du das weißt.', 'He knew everything today. The whole evening. I wanted you to know that.')], [L('Ich bringe ihn jetzt nach Hause. Komm bitte nicht mehr zum Tee.', 'I\'m taking him home now. Please don\'t come for tea any more.')])
        ] }
      ],
      reward: { respect: 25 }
    }
  ]
};
