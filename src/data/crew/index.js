// Leute mit Persönlichkeit: zwei Eigenschaften, ein Ziel, eine Bindung. Die Zuordnung würfelt engine/crewBook.js,
// hier stehen nur die Texte und was sie auslösen. {b} wird durch den Namen der verbundenen Person ersetzt.
import { says, ICH, ERZ, opt, ask, when, flag } from '../story/dsl.js';

const M = says('crew');      // die Person, um die es geht; Name und Gesicht setzt ui/crewUi.js

// likes/hates: Ereignisse aus CrewBook.feel(). say: Antwort auf „Wie läuft's?“
export const TRAITS = {
  stolz: { name: ['stolz', 'proud'], hates: ['pleite', 'niederlage'], likes: ['sieg'], not: ['bescheiden'], say: [['Frag die Leute. Die wissen, wer ich bin.', 'Ask around. People know who I am.'], ['Ich entschuldige mich nicht. Aber es war mein Fehler.', 'I don\'t apologise. But it was my fault.']] },
  bescheiden: { name: ['bescheiden', 'modest'], likes: ['gespraech'], hates: ['laut'], not: ['stolz', 'ehrgeizig'], say: [['Ach, das war nicht ich. Das war die Tür, die war offen.', 'Oh, that wasn\'t me. That was the door, it was open.'], ['Gib den Bonus lieber jemandem, der ihn braucht. … Na gut, die Hälfte.', 'Give the bonus to someone who needs it. … All right, half.']] },
  hitzkopf: { name: ['aufbrausend', 'hot-headed'], likes: ['laut', 'sieg'], hates: ['leise'], not: ['ruhig'], say: [['Ich bin ganz ruhig! Wer sagt, dass ich nicht ruhig bin?', 'I\'m perfectly calm! Who says I\'m not calm?'], ['Heute hab ich bis zehn gezählt. Bei sieben war es schon zu spät.', 'I counted to ten today. By seven it was already too late.']] },
  ruhig: { name: ['ruhig', 'calm'], likes: ['leise'], hates: ['laut'], not: ['hitzkopf'], say: [['Alles gut.', 'All good.'], ['Wenn alle rennen, bleib ich stehen. Dann sieht man, wohin.', 'When everyone runs, I stand still. Then you can see where to.']] },
  sparsam: { name: ['sparsam', 'thrifty'], likes: ['lohn'], hates: ['pleite'], not: ['spieler'], say: [['Der Kaffee hier ist umsonst. Ich hatte sieben.', 'The coffee here is free. I\'ve had seven.'], ['Ich hab noch meinen ersten Lohn. Also den Schein. Gerahmt.', 'I still have my first wages. The actual note, I mean. Framed.']] },
  spieler: { name: ['verspielt', 'a gambler'], likes: ['coup'], hates: ['langeweile'], not: ['sparsam', 'aengstlich'], say: [['Zehn Euro, dass du das jetzt nicht erwartet hast.', 'Ten euros says you weren\'t expecting that.'], ['Ich hör auf. Ab morgen. Wetten?', 'I\'m quitting. From tomorrow. Want to bet?']] },
  neugierig: { name: ['neugierig', 'curious'], likes: ['gespraech', 'coup'], hates: ['langeweile'], not: [], say: [['Was ist in der Kiste? Und in der anderen?', 'What\'s in the box? And in the other one?'], ['Ich frag ja nur. Das ist wie Atmen.', 'I\'m only asking. It\'s like breathing.']] },
  aberglaeubisch: { name: ['abergläubisch', 'superstitious'], likes: ['sieg'], hates: ['niederlage'], not: [], say: [['Nie an einem Mittwoch. Frag nicht, warum.', 'Never on a Wednesday. Don\'t ask why.'], ['Die Katze ging von links nach rechts. Wir können los.', 'The cat went from left to right. We can go.']] },
  ehrlich: { name: ['ehrlich', 'honest'], likes: ['gespraech'], hates: ['verrat'], not: ['ausweichend'], say: [['Willst du es nett oder richtig?', 'Do you want it nice or true?'], ['Der Plan ist schlecht. Ich mach trotzdem mit. Nur dass du es weißt.', 'It\'s a bad plan. I\'m still in. Just so you know.']] },
  ausweichend: { name: ['verschlossen', 'guarded'], likes: ['leise'], hates: ['gefragt'], not: ['ehrlich', 'neugierig'], say: [['Läuft.', 'It\'s fine.'], ['Wieso, hat jemand was gesagt?', 'Why, did someone say something?']] },
  ehrgeizig: { name: ['ehrgeizig', 'ambitious'], likes: ['aufstieg', 'sieg'], hates: ['langeweile'], not: ['bescheiden'], say: [['In fünf Jahren sitze ich auf deinem Stuhl. … Auf einem ähnlichen.', 'In five years I\'ll be in your chair. … In one like it.'], ['Gib mir was Schwierigeres. Das hier konnte ich schon mit zwölf.', 'Give me something harder. I could do this when I was twelve.']] },
  aengstlich: { name: ['vorsichtig', 'cautious'], likes: ['leise', 'lohn'], hates: ['laut', 'haft'], not: ['spieler', 'hitzkopf'], say: [['Ich hab einen Fluchtweg. Und einen für den Fluchtweg.', 'I\'ve got an escape route. And one for the escape route.'], ['Mir geht es gut, solange niemand klopft.', 'I\'m fine as long as nobody knocks.']] },
  hilfsbereit: { name: ['hilfsbereit', 'helpful'], likes: ['freund', 'gespraech'], hates: ['verrat'], not: [], say: [['Ich hab der Alten von nebenan die Kohlen hochgetragen. Sie hat Heizung. Sie wollte nur reden.', 'I carried coal up for the old lady next door. She has central heating. She just wanted to talk.'], ['Wer hat mein Brot? … Schon gut. Behalt es.', 'Who\'s got my sandwich? … Never mind. Keep it.']] },
  pingelig: { name: ['pingelig', 'fussy'], likes: ['leise', 'lohn'], hates: ['niederlage'], not: [], say: [['Jemand hat die Schraubenzieher falsch einsortiert. Ich sage nicht, wer. Du warst es.', 'Someone put the screwdrivers back wrong. I won\'t say who. It was you.'], ['Drei Minuten zu spät ist auch zu spät.', 'Three minutes late is still late.']] }
};

// Bindung an eine andere Person aus der Crew
export const BONDS = {
  freunde: { name: ['befreundet mit {b}', 'friends with {b}'], good: true, say: ['{b} und ich haben uns die Schulbank geteilt. Und den Schulverweis.', '{b} and I shared a desk at school. And an expulsion.'] },
  geschwister: { name: ['aufgewachsen mit {b}', 'grew up with {b}'], good: true, say: ['{b} hat früher meine Hausaufgaben gemacht. Ich hab dafür die Nase hingehalten.', '{b} used to do my homework. I took the punches in return.'] },
  schuld: { name: ['steht in der Schuld von {b}', 'owes {b}'], good: true, say: ['Ohne {b} säße ich noch. Darüber reden wir nicht. Aber ich zähl mit.', 'Without {b} I\'d still be inside. We don\'t talk about it. But I keep count.'] },
  verliebt: { name: ['hat {b} sehr gern', 'is very fond of {b}'], good: true, say: ['{b} hat heute gelacht. Über was, weiß ich nicht. War mir auch egal.', '{b} laughed today. I don\'t know what about. I didn\'t mind.'] },
  streit: { name: ['zerstritten mit {b}', 'at odds with {b}'], good: false, say: ['Mit {b} rede ich nicht. Richte aus, dass ich nicht rede.', 'I\'m not talking to {b}. Tell them I\'m not talking.'] },
  neid: { name: ['schaut auf {b}', 'keeps an eye on {b}'], good: false, say: ['Hast du gesehen, was {b} für Schuhe trägt? Von welchem Geld eigentlich?', 'Have you seen {b}\'s shoes? Paid for with what, exactly?'] }
};

// Anzeichen, bevor jemand geht oder redet. harmlos: dieselbe Unruhe, anderer Grund.
export const SIGNS = [
  ['{n} telefoniert auf dem Hof und legt auf, sobald jemand kommt.', '{n} is on the phone in the yard and hangs up as soon as anyone comes near.'],
  ['{n} kommt zu spät und sagt, die Bahn sei schuld. {n} hat ein Auto.', '{n} turns up late and blames the train. {n} has a car.'],
  ['Hassan erzählt, {n} habe große Scheine gewechselt.', 'Hassan mentions that {n} has been changing large notes.'],
  ['Jemand hat {n} mit einem Fremden am Kanal gesehen.', 'Someone saw {n} by the canal with a stranger.'],
  ['{n} hat den eigenen Spind leer geräumt. Nur ein bisschen.', '{n} has cleared out their locker. Only a little.'],
  ['{n} fragt auf einmal, wo wir das Geld aufbewahren.', '{n} is suddenly asking where we keep the money.']
];
export const HARMLESS = [
  [M('Du hast es gemerkt. Mist. Es sollte eine Überraschung werden. Dein Geburtstag.', 'You noticed. Damn. It was meant to be a surprise. Your birthday.'), ICH('Der ist im Mai.', 'That\'s in May.'), M('… Wir haben schon den Kuchen.', '… We\'ve already got the cake.')],
  [M('Ich nehm Tanzstunden. So. Jetzt ist es raus. Wenn du lachst, kündige ich.', 'I\'m taking dance lessons. There. It\'s out. If you laugh, I quit.')],
  [M('Ich war beim Zahnarzt. Dreimal. Ich hab allen gesagt, ich hätte was zu erledigen.', 'I\'ve been to the dentist. Three times. I told everyone I had business to take care of.')]
];
export const WORRY = {
  geld: M('Es reicht nicht. Nicht bei der Miete. Und jemand hat mir etwas angeboten.', 'It isn\'t enough. Not with that rent. And someone has made me an offer.'),
  angst: M('Die Polizei hat mich angesprochen. Freundlich. Das war das Schlimme.', 'The police talked to me. Nicely. That was the worst part.'),
  uebersehen: M('Weißt du überhaupt, wie lange ich dabei bin? Sag eine Zahl.', 'Do you even know how long I\'ve been with you? Give me a number.')
};

// --- Zwölf Ziele, zu jedem eine persönliche Quest ----------------------------------------------------------------
// wish: das Ziel im Gespräch. steps wie in den Geschichten; who 'crew' ist die Person selbst.
const talk = (at, who, text, lines) => ({ type: 'talk', at, who, text, lines });
const wahl = (de, en, a, b) => ({ type: 'talk', who: 'crew', text: [de, en], lines: [a.vor, ask(...[a, b].map((o) => opt(...o.t, o.lines, { fx: { crewMember: o.fx, ...(o.mehr || {}) }, ...(o.cost ? { cost: o.cost } : {}) })))] });

export const GOALS = {
  laden: {
    name: ['will einen eigenen Laden', 'wants a shop of their own'], wish: M('Ein Laden. Klein. Mit einer Klingel an der Tür, die nervt. Das wär\'s.', 'A shop. A small one. With a bell on the door that gets on your nerves. That\'d be it.'),
    title: ['Eine Klingel an der Tür', 'A Bell on the Door'], brief: ['An der Weserstraße steht ein Laden leer. Der Vermieter antwortet nicht.', 'There\'s an empty shop on Weserstraße. The landlord isn\'t answering.'],
    steps: [
      { type: 'search', at: 'weserstrasse', radius: 20, text: ['Sieh dir den leeren Laden an', 'Take a look at the empty shop'], spots: [{ key: true, lines: [ERZ('Hinter der Scheibe ein Zettel: „Bin gleich zurück.“ Das Datum ist vier Jahre alt.', 'A note behind the window: "Back soon." It\'s dated four years ago.')] }, { key: true, lines: [ERZ('Die Türklingel funktioniert noch. Sie nervt sofort.', 'The doorbell still works. It gets on your nerves at once.')] }] },
      wahl('Entscheidet, was aus dem Laden wird', 'Decide what becomes of the shop', { vor: M('Zweitausend Kaution. Ich hab achthundert. Und Gründe.', 'Two thousand deposit. I\'ve got eight hundred. And reasons.'), t: ['Ich leg den Rest drauf.', 'I\'ll put in the rest.'], cost: 1200, lines: [M('… Du bekommst Rabatt. Zehn Prozent. Nein, fünf.', '… You get a discount. Ten per cent. No, five.')], fx: { loyal: 30, wage: 0.85 } }, { t: ['Spar noch ein Jahr. Ich brauch dich hier.', 'Save up for another year. I need you here.'], lines: [M('Ein Jahr. Die Klingel wartet. Ich auch, schätze ich.', 'A year. The bell will wait. So will I, I suppose.')], fx: { loyal: 6 } })
    ]
  },
  schein: {
    name: ['will endlich den Führerschein', 'finally wants a driving licence'], wish: M('Dreimal durchgefallen. Ich fahr seit ich vierzehn bin. Beim Einparken guckt mich der Prüfer an, und dann ist es vorbei.', 'Failed three times. I\'ve been driving since I was fourteen. Then the examiner looks at me while I\'m parking and it\'s all over.'),
    title: ['Schulterblick', 'Over the Shoulder'], brief: ['Üben, bevor die vierte Prüfung kommt. Mit Blinker.', 'Practice before the fourth test. With indicators.'],
    steps: [
      { type: 'deliver', at: 'hasenheide', ride: { type: 'hatch', color: '#e6d6b2' }, fragile: 1.0, score: 'crew_fahrt', cargo: ['Nerven', 'Nerves'], text: ['Fahrt zur Hasenheide, ohne etwas zu streifen', 'Drive to Hasenheide without scraping anything'] },
      wahl('Redet über die Prüfung', 'Talk about the test', { vor: when({ flag: 'crew_fahrt', min: 60 }, [M('Siehst du? Sauber! Ohne Prüfer kann ich das!', 'See? Clean! I can do it when there\'s no examiner!')], [M('Der Poller stand gestern noch nicht da.', 'That bollard wasn\'t there yesterday.')]), t: ['Ich setz mich bei der Prüfung hinten rein.', 'I\'ll sit in the back during your test.'], lines: [M('Dann guck ich dich an statt ihn. Das könnte gehen.', 'Then I\'ll look at you instead of him. That could work.')], fx: { loyal: 25, geschick: 4 } }, { t: ['Ich kauf dir den Schein.', 'I\'ll buy you a licence.'], cost: 900, lines: [M('Ach so. Ja. Danke. … Ich hätte ihn gern gekonnt.', 'Oh. Right. Thanks. … I\'d have liked to earn it.')], fx: { loyal: 10, geschick: 2 } })
    ]
  },
  umzug: {
    name: ['will die Mutter aus der alten Wohnung holen', 'wants to get their mother out of the old flat'], wish: M('Meine Mutter wohnt im fünften Stock. Der Aufzug ist seit März kaputt. Welcher März, sagt keiner.', 'My mother lives on the fifth floor. The lift\'s been broken since March. Nobody will say which March.'),
    title: ['Fünfter Stock', 'Fifth Floor'], brief: ['Ein Umzug vom Märkischen Viertel nach Tegel. Mit Porzellan.', 'Moving house from Märkisches Viertel to Tegel. With china.'],
    steps: [
      { type: 'hold', at: 'mv', secs: 8, text: ['Trag die Kisten runter', 'Carry the boxes down'] },
      { type: 'deliver', at: 'tegel', ride: { type: 'van', color: '#7a8a5a' }, fragile: 0.9, score: 'crew_porzellan', cargo: ['Porzellan', 'China'], text: ['Fahr den Hausrat nach Tegel', 'Take the household goods to Tegel'] },
      wahl('Trink einen Kaffee mit', 'Have a coffee with them', { vor: when({ flag: 'crew_porzellan', min: 60 }, [M('Alles heil. Sie hat dir die gute Tasse gegeben. Die hab ich noch nie bekommen.', 'Nothing broken. She gave you the good cup. I\'ve never been allowed that one.')], [M('Sie sagt, Scherben bringen Glück. Sie hat jetzt sehr viel Glück.', 'She says broken china brings luck. She has a great deal of luck now.')]), t: ['Bleib heute hier. Der Laden läuft ohne dich.', 'Stay here today. We\'ll manage without you.'], lines: [M('… Sie hat schon für dich mitgekocht. Du kommst da nicht raus.', '… She\'s already cooked for you too. There\'s no way out.')], fx: { loyal: 28 } }, { t: ['Austrinken, wir müssen los.', 'Drink up, we\'ve got to go.'], lines: [M('Sie packt dir Kuchen ein. Nimm ihn. Bitte.', 'She\'s wrapping up cake for you. Take it. Please.')], fx: { loyal: 12 } })
    ]
  },
  schulden: {
    name: ['will alte Schulden loswerden', 'wants to be rid of old debts'], wish: M('Da ist noch einer von früher. Er schreibt mir jeden Ersten. Nur eine Zahl. Sie wird größer.', 'There\'s someone from the old days. He writes to me on the first of every month. Just a number. It gets bigger.'),
    title: ['Jeden Ersten', 'On the First of the Month'], brief: ['Der Gläubiger wartet am Ostbahnhof. Er kommt nie allein.', 'The lender is waiting at Ostbahnhof. He never comes alone.'],
    steps: [
      talk('ostbahnhof', 'quast', ['Rede mit dem Gläubiger', 'Talk to the lender'], [says('quast')('Dreitausend. Und dreitausend fürs Warten. Ich warte sehr teuer.', 'Three thousand. And three thousand for waiting. My waiting is very expensive.'), ask(opt('Hier ist die Hälfte. Der Rest ist Unverschämtheit.', 'Here\'s half. The rest is cheek.', [says('quast')('… Quittung?', '… Receipt?')], { cost: 1500, fx: { set: { crew_schuld: 'bezahlt' } } }), opt('Die Schuld ist erledigt. Such dir aus, wie.', 'The debt is settled. You choose how.', [says('quast')('Jungs? Er will es aussuchen lassen.', 'Boys? We\'re being given a choice.')], { fx: { set: { crew_schuld: 'gestritten' } } }))]),
      { type: 'fight', if: flag('crew_schuld', 'gestritten'), at: 'ostbahnhof', enemies: { count: 3, hp: 65, weapon: 'none' }, text: ['Vertreib den Gläubiger und seine Leute', 'See off the lender and his people'] },
      wahl('Sag, dass es vorbei ist', 'Say that it\'s over', { vor: M('Kein Brief mehr? Nie wieder eine Zahl?', 'No more letters? No more numbers, ever?'), t: ['Nie wieder. Und du schuldest mir nichts.', 'Never. And you don\'t owe me anything.'], lines: [M('Doch. Aber das ist die Sorte, die man gern hat.', 'I do. But it\'s the kind you like having.')], fx: { loyal: 30 } }, { t: ['Die Zahl steht jetzt bei mir.', 'That number is on my books now.'], lines: [M('… Verstehe. Anderer Absender.', '… I see. Different sender.')], fx: { loyal: -4, wage: 0.6 } })
    ]
  },
  buehne: {
    name: ['will einmal auf einer Bühne stehen', 'wants to be on stage just once'], wish: M('Lach nicht. Ich hab vierzehn Lieder. In einer Schublade. Die Schublade ist abgeschlossen.', 'Don\'t laugh. I\'ve got fourteen songs. In a drawer. The drawer\'s locked.'),
    title: ['Vierzehn Lieder', 'Fourteen Songs'], brief: ['Offene Bühne an der Revaler. Jemand muss dafür sorgen, dass der Auftritt stattfindet.', 'Open mic off Revaler Straße. Someone has to make sure it happens.'],
    steps: [
      { type: 'escort', from: 'boxi', at: 'tuer_club', who: 'crew', waves: [], text: ['Geh mit zum Club, sonst dreht hier jemand um', 'Walk along to the club, or someone will turn back'] },
      wahl('Hinter der Bühne', 'Backstage', { vor: M('Ich kann nicht. Da sind Menschen. Sieben! Ich hab sie gezählt!', 'I can\'t do it. There are people out there. Seven! I counted!'), t: ['Sing für einen. Für mich.', 'Sing for one of them. For me.'], lines: [ERZ('Es ist das dritte Lied aus der Schublade. Beim Refrain hört der Mann an der Bar auf, Gläser zu spülen.', 'It\'s the third song from the drawer. At the chorus the man behind the bar stops washing glasses.')], fx: { loyal: 30 } }, { t: ['Du musst nicht. Wir gehen was essen.', 'You don\'t have to. Let\'s get some food.'], lines: [M('Danke. … Nächste Woche. Vielleicht. Schreib dir das nicht auf.', 'Thanks. … Next week. Maybe. Don\'t write that down.')], fx: { loyal: 18 } })
    ]
  },
  hund: {
    name: ['sucht einen entlaufenen Hund', 'is looking for a runaway dog'], wish: M('Er heißt Meister. Er ist klein und eingebildet. Er ist seit Dienstag weg.', 'His name\'s Meister. He\'s small and full of himself. He\'s been gone since Tuesday.'),
    title: ['Meister', 'Meister'], brief: ['Im Treptower Park wurde ein kleiner Hund gesehen, der größere herumkommandiert.', 'A small dog has been seen in Treptower Park, bossing bigger ones around.'],
    steps: [
      { type: 'search', at: 'treptow_ufer', radius: 30, text: ['Such Meister im Treptower Park', 'Look for Meister in Treptower Park'], spots: [{ key: true, lines: [ERZ('Pfotenabdrücke. Dahinter zwölf weitere, alle größer. Sie laufen ihm nach.', 'Paw prints. Behind them twelve more sets, all bigger. They\'re following him.')] }, { key: true, lines: [ERZ('Ein halbes Würstchen, bewacht von einem Dackel. Das muss er sein.', 'Half a sausage, guarded by a dachshund. That has to be him.')] }, { lines: [ERZ('Eine Ente. Sie wirkt beleidigt.', 'A duck. It seems offended.')] }] },
      wahl('Bring Meister zurück', 'Bring Meister back', { vor: M('Meister! Du Mistvieh! … Er hat zugenommen.', 'Meister! You little beast! … He\'s put on weight.'), t: ['Bring ihn mit ins Hinterzimmer.', 'Bring him along to the back room.'], lines: [M('Er wird den Laden übernehmen. Nur dass du es weißt.', 'He\'ll take over. Just so you know.')], fx: { loyal: 26 } }, { t: ['Aber nicht bei uns.', 'Just not at our place.'], lines: [M('Er hat es gehört. Er vergisst so was nicht.', 'He heard that. He doesn\'t forget these things.')], fx: { loyal: 10 } })
    ]
  },
  vater: {
    name: ['will den Vater finden', 'wants to find their father'], wish: M('Ich hab eine Postkarte. Vorne der Müggelsee. Hinten nur: Mir geht es gut. Das war vor neunzehn Jahren.', 'I\'ve got a postcard. The Müggelsee on the front. On the back just: I\'m fine. That was nineteen years ago.'),
    title: ['Mir geht es gut', 'I\'m Fine'], brief: ['Ein Bootsverleiher in Friedrichshagen soll sich an den Mann erinnern.', 'Someone who hires out boats in Friedrichshagen is said to remember the man.'],
    steps: [
      talk('mueggelsee', 'gaertner', ['Frag am Müggelsee nach', 'Ask around at the Müggelsee'], [says('gaertner')('Der? Klar kenn ich den. Repariert Boote. Redet nicht viel. Schreibt jeden Dezember eine Karte und schickt sie nie ab.', 'Him? Course I know him. Mends boats. Doesn\'t talk much. Writes a card every December and never posts it.')]),
      wahl('Sag, was du erfahren hast', 'Pass on what you found out', { vor: M('Und? Sag schon. Lebt er?', 'Well? Tell me. Is he alive?'), t: ['Er lebt. Zweites Bootshaus links. Ich warte im Wagen.', 'He\'s alive. Second boathouse on the left. I\'ll wait in the car.'], lines: [ERZ('Es dauert drei Stunden. Dann klopft es an die Scheibe. Zwei Hände, zwei Becher Kaffee. Einer davon ist für dich.', 'It takes three hours. Then there\'s a knock on the window. Two hands, two cups of coffee. One of them is for you.')], fx: { loyal: 32 } }, { t: ['Die Spur ist kalt.', 'The trail\'s gone cold.'], lines: [M('Okay. … Du hast eben kurz weggesehen.', 'Okay. … You looked away for a second there.')], fx: { loyal: -10 } })
    ]
  },
  kampf: {
    name: ['will einen letzten Boxkampf', 'wants one last boxing match'], wish: M('Ich hab mal aufgegeben. Runde drei. Ich hätte noch gekonnt. Das ist das Problem.', 'I gave up once. Round three. I could\'ve gone on. That\'s the problem.'),
    title: ['Runde vier', 'Round Four'], brief: ['Kalle stellt den Ring im Wedding zur Verfügung. Gebraucht wird jemand, der dagegenhält.', 'Kalle\'s lending the ring in Wedding. What\'s missing is someone to fight.'],
    steps: [
      { type: 'fight', at: 'boxkeller', alone: true, duel: 'crew_runde', enemies: { count: 1, boss: 190, bossWho: 'rosi', bossWeapon: 'faust', hp: 80, weapon: 'none' }, text: ['Zeig im Boxkeller, wie man Runde vier übersteht', 'Show how to survive round four in the boxing basement'] },
      wahl('In der Ecke', 'In the corner', { vor: when(flag('crew_runde', 'gewonnen'), [M('So sieht Runde vier also aus. Jetzt ich.', 'So that\'s what round four looks like. My turn.')], [M('Du bist umgefallen und wieder aufgestanden. Mehr wollte ich gar nicht sehen. Jetzt ich.', 'You went down and got back up. That\'s all I wanted to see. My turn.')]), t: ['Ich steh in deiner Ecke.', 'I\'ll be in your corner.'], lines: [ERZ('Es geht über acht Runden. Verloren, nach Punkten. Noch nie hat jemand so gestrahlt mit so wenig Zähnen.', 'It goes eight rounds. Lost, on points. Nobody has ever beamed like that with so few teeth.')], fx: { loyal: 28, kampf: 5 } }, { t: ['Lass es. Du musst niemandem etwas beweisen.', 'Leave it. You\'ve nothing to prove to anyone.'], lines: [M('Doch. Einem. Aber der hat Zeit.', 'I do. To one person. But he can wait.')], fx: { loyal: 12, kampf: 1 } })
    ]
  },
  garten: {
    name: ['träumt von einer Laube', 'dreams of an allotment'], wish: M('Neun Quadratmeter Schatten und ein Apfelbaum. Die Warteliste ist elf Jahre lang. Ich steh auf Platz vierhundert.', 'Nine square metres of shade and an apple tree. The waiting list is eleven years long. I\'m number four hundred.'),
    title: ['Platz vierhundert', 'Number Four Hundred'], brief: ['Horst vom Vorstand entscheidet über die Parzellen. Er hat ein Problem mit Wühlmäusen, sagt er.', 'Horst from the committee decides who gets a plot. He has a problem with voles, he says.'],
    steps: [
      talk('treptow_laube', 'gaertner', ['Rede mit Horst', 'Talk to Horst'], [says('gaertner')('Wühlmäuse! Zweibeinige. Nachts. Die buddeln meine Tomaten aus.', 'Voles! Two-legged ones. At night. They dig up my tomatoes.')]),
      { type: 'defend', at: 'treptow_laube', secs: 35, waves: 2, hp: 180, enemies: { count: 2, hp: 50, weapon: 'none' }, text: ['Verteidige die Tomaten', 'Defend the tomatoes'] },
      wahl('Verkünde das Ergebnis', 'Announce the result', { vor: M('Parzelle siebzehn? Die mit dem Apfelbaum? Du machst Witze.', 'Plot seventeen? The one with the apple tree? You\'re joking.'), t: ['Pflanz was. Und nimm dir den Sonntag frei.', 'Plant something. And take Sundays off.'], lines: [M('Ich nenn den Baum nach dir. Er ist krumm, aber er trägt.', 'I\'ll name the tree after you. It\'s crooked, but it bears fruit.')], fx: { loyal: 28 } }, { t: ['Der Schuppen ist gut für unsere Ware.', 'The shed\'s good for our goods.'], lines: [M('… Klar. Unter den Äpfeln sucht keiner.', '… Sure. Nobody looks under the apples.')], fx: { loyal: 4 }, mehr: { dirty: 2500 } })
    ]
  },
  abschluss: {
    name: ['macht heimlich die Abendschule', 'is secretly going to night school'], wish: M('Morgen ist Prüfung. Mathe. Ich kann dir jeden Tresor aufmachen, aber dieses x krieg ich nicht zu fassen.', 'I\'ve got an exam tomorrow. Maths. I can open any safe for you, but I can\'t get hold of this x.'),
    title: ['Gesucht: x', 'Wanted: x'], brief: ['Die Unterlagen liegen noch in der Schule am Savignyplatz, und die Prüfung ist morgen früh.', 'The notes are still at the school by Savignyplatz, and the exam\'s tomorrow morning.'],
    steps: [
      { type: 'search', at: 'savignyplatz', radius: 20, text: ['Finde den Ordner mit den Lernzetteln', 'Find the folder with the revision notes'], spots: [{ key: true, lines: [ERZ('Ein Ordner. Außen steht „Schrauben“. Innen Gleichungen, sauberer als jeder Bauplan.', 'A folder. The cover says "Screws". Inside are equations, neater than any blueprint.')] }] },
      wahl('Lernt zusammen', 'Study together', { vor: M('Wenn der Zug mit achtzig fährt… warum fährt der Zug überhaupt? Wer sitzt da drin?', 'If the train\'s doing eighty… why is there a train? Who\'s on it?'), t: ['Der Zug ist ein Fluchtwagen. Rechne noch mal.', 'The train\'s a getaway car. Try again.'], lines: [M('Zwölf Minuten! Dann ist er über die Grenze! … Das ist ja leicht!', 'Twelve minutes! Then it\'s across the border! … This is easy!')], fx: { loyal: 26, geschick: 5 } }, { t: ['Ich kenn da jemanden im Prüfungsamt.', 'I know someone at the exam office.'], cost: 700, lines: [M('Eine Drei. Hab ich jetzt. … Ich glaub, ich hätte eine Vier geschafft. Selber.', 'A C. So I\'ve got one. … I think I could have managed a D. By myself.')], fx: { loyal: 8 } })
    ]
  },
  meer: {
    name: ['war noch nie am Wasser', 'has never been to the sea'], wish: M('Ich bin einunddreißig und war noch nie am Meer. Ich sag allen, ich mag keinen Sand.', 'I\'m thirty-one and I\'ve never been to the sea. I tell everyone I don\'t like sand.'),
    title: ['Kein Sand', 'No Sand'], brief: ['Für die Ostsee reicht die Zeit nicht. Aber Berlin hat auch Wellen, wenn ein Dampfer kommt.', 'There\'s no time for the Baltic. But Berlin has waves too, when a steamer goes past.'],
    steps: [
      { type: 'drive', at: 'mueggelsee', ride: { type: 'sedan', color: '#6a9ac0', tough: 4 }, text: ['Fahrt zum Müggelsee', 'Drive to the Müggelsee'] },
      wahl('Am Ufer', 'On the shore', { vor: M('Das ist ja riesig. Man sieht das andere Ufer. Aber nur, wenn man will.', 'It\'s huge. You can see the other side. But only if you want to.'), t: ['Schuhe aus. Rein da.', 'Shoes off. In you go.'], lines: [ERZ('Ein Schrei, zwei Enten fliegen auf. Dann Lachen, das man bis Köpenick hört.', 'A scream, two ducks take off. Then laughter you can hear all the way to Köpenick.')], fx: { loyal: 28 } }, { t: ['Nächstes Jahr fahren wir ans richtige.', 'Next year we\'ll go to the real one.'], lines: [M('Versprochen? Ich vergess das nicht. Ich hab sonst nichts vor.', 'Promise? I won\'t forget. I\'ve nothing else planned.')], fx: { loyal: 22 } })
    ]
  },
  entschuldigung: {
    name: ['will sich bei jemandem entschuldigen', 'wants to apologise to someone'], wish: M('Es gibt einen Kiosk in Moabit. Den hab ich mal ausgeräumt. Der Mann hat mir vorher einen Tee gemacht.', 'There\'s a kiosk in Moabit. I robbed it once. The man had made me a tea first.'),
    title: ['Ein Tee in Moabit', 'A Tea in Moabit'], brief: ['Der Mann steht noch jeden Tag an der Turmstraße. Hingehen ist schwerer als einbrechen.', 'The man\'s still there on Turmstraße every day. Going there is harder than breaking in.'],
    steps: [
      { type: 'escort', from: 'moabit', at: 'westhafen', who: 'crew', waves: [0.5], enemies: { count: 2, hp: 60, weapon: 'none' }, text: ['Geh mit, falls die alten Freunde auftauchen', 'Go along in case old friends turn up'] },
      wahl('Vor dem Kiosk', 'Outside the kiosk', { vor: M('Was sagt man da? „Tut mir leid mit Ihrer Kasse“?', 'What do you say? "Sorry about your till"?'), t: ['Sag, wie der Tee war.', 'Tell him what the tea was like.'], lines: [says('tee_moabit')('Mit Minze. Ich weiß es noch. Du hast damals gezittert. Setz dich.', 'With mint. I remember. You were shaking back then. Sit down.')], fx: { loyal: 30 } }, { t: ['Leg ihm Geld hin und geh.', 'Leave him some money and go.'], cost: 600, lines: [M('Er hat mir nachgesehen. Ich glaub, er hat mich erkannt.', 'He watched me leave. I think he recognised me.')], fx: { loyal: 12 } })
    ]
  }
};
