// Begegnungen auf der Straße, ohne Menü: Man greift ein, geht vorbei oder nutzt die Lage aus, indem man zu
// einer der Figuren oder Sachen geht und die Aktionstaste drückt.
//   who    Figuren [Aussehen, x, z, Haltung]; Aussehen aus LOOKS oder null (irgendwer); Haltung: 'arme' = Arme hoch
//   props  Sachen [Bausatz oder car:Typ:Farbe, x, z, Drehung, 'r' = auf der Fahrbahn]
//   say    Sätze im Vorbeigehen [Figur, Paar]; laufen reihum
//   opts   Möglichkeiten: at (Figur n oder 'p'+Sache), t (Tastenhinweis), out (Antwort), fx, rep (Ruf im Bezirk), cost, if, act, fail
//          act: hold (stehen bleiben), catch (hinterherlaufen), lead (jemanden begleiten), fetch (etwas holen), bet (Glück)
//   left   wer lange zusieht und nichts tut: rep, out
//   jam    hält den Verkehr auf
export const LOOKS = {
  polizei: { top: '#1f3a5f', pants: '#1f2937', accent: '#d9e2ec', style: [4, 10, 0] },
  braut: { top: '#f7f1e3', pants: '#f7f1e3', hair: '#5c3822', accent: '#f2bd48', style: [3, 13, 0] },
  braeutigam: { top: '#1f1f24', pants: '#1f1f24', accent: '#f7f1e3', style: [1, 12, 0] },
  tourist: { top: '#e8c14a', pants: '#c9b38a', accent: '#c2352a', style: [4, 0, 20] },
  tourist2: { top: '#5e958c', pants: '#4b4238', accent: '#f0deb6', style: [2, 14, 20] },
  oma: { top: '#6f5aa8', pants: '#57534e', hair: '#d8d4ca', style: [3, 12, 21] },
  arbeiter: { top: '#d9722c', pants: '#2f3a4f', accent: '#f2bd48', style: [4, 10, 0] },
  musiker: { top: '#984231', pants: '#2b2320', hair: '#3b2a1a', style: [2, 10, 0] },
  kind: { top: '#c2352a', pants: '#3a659a', style: [1, 14, 0] },
  sammler: { top: '#6b6b5a', pants: '#4b4238', hair: '#8a8a8a', style: [5, 12, 22] },
  dieb: { top: '#2f2f36', pants: '#22222a', style: [4, 11, 0] },
  regie: { top: '#16181c', pants: '#26292e', accent: '#c2352a', style: [5, 10, 0] },
  koch: { top: '#f0ead8', pants: '#3f3f46', style: [4, 0, 0] }
};

const o = (at, t, out, x = {}) => ({ at, t, out, ...x });

export const MEETS = [
  { id: 'falschparker', name: ['Streit um einen Parkplatz', 'A row over a parking space'],
    who: [['arbeiter', -1.6, 0.4], [null, 1.4, 0.6]], props: [['car:sedan:#6a9ac0', 0, 4.2, 1.57]],
    say: [[0, ['Das ist eine Einfahrt!', 'That\'s a driveway!']], [1, ['Das war eine Einfahrt. Jetzt ist es mein Auto.', 'It was a driveway. Now it\'s my car.']], [0, ['Ich komm hier seit sechs Uhr nicht raus!', 'I\'ve been stuck here since six!']]],
    opts: [
      o(1, ['Umparken lassen', 'Get the car moved'], ['Schon gut, schon gut. Ich fahr ja.', 'All right, all right. I\'m going.'], { fx: { respect: 4 }, rep: 4 }),
      o(0, ['50 € fürs Abschleppen nehmen', 'Take €50 to have it towed'], ['Fünfzig? Hier. Aber heute noch.', 'Fifty? Here. But today, please.'], { fx: { dirty: 50 }, rep: -2 }),
      o('p0', ['In den offenen Kofferraum greifen', 'Reach into the open boot'], ['Eine Bohrmaschine. Beide haben nur Augen füreinander.', 'A power drill. They only have eyes for each other.'], { fx: { dirty: 90, heat: 1 }, rep: -4 })
    ], left: { out: [1, ['Siehste? Stört sonst keinen.', 'See? Nobody else minds.']] } },

  { id: 'musiker', if: { hours: [10, 23] }, name: ['Straßenmusik', 'A busker'],
    who: [['musiker', 0, 0], [null, -2.4, 1.2], [null, 2.2, 1.6]], props: [['case', 0.2, 1.4, 0]], music: true,
    say: [[0, ['Das nächste Lied ist traurig. Das davor war es auch.', 'The next one\'s sad. So was the last one.']], [1, ['Der kann was.', 'He\'s got something.']], [0, ['Wünsche nehme ich an. Können tu ich sie nicht.', 'I take requests. I can\'t play them, though.']]],
    opts: [
      o('p0', ['10 € in den Koffer legen', 'Put €10 in the case'], ['Danke! Das war für Strom. Und jetzt ist es für dich.', 'Thanks! That\'s the electricity. This one\'s for you.'], { cost: 10, fx: { respect: 2 }, rep: 3 }),
      o(0, ['Bis zum Ende zuhören', 'Listen to the end'], ['Bis zum Ende bleibt sonst niemand. Ich hatte gar kein Ende.', 'You\'re the first to stay until the end. I didn\'t have an end.'], { act: { kind: 'hold', secs: 9 }, fx: { heat: -2 }, rep: 2 }),
      o(1, ['Den Zuhörern die Taschen erleichtern', 'Lighten the audience\'s pockets'], ['Er merkt nichts. Er wippt sogar mit.', 'He doesn\'t notice. He\'s even tapping his foot.'], { act: { kind: 'bet', p: 0.65 }, fx: { dirty: 70, xp: { knacken: 8 } }, rep: -4, fail: { out: ['He! Das ist meine Tasche!', 'Hey! That\'s my pocket!'], fx: { wanted: 1 }, rep: -6 } })
    ] },

  { id: 'hund', name: ['Ein Hund ohne Menschen', 'A dog without a human'],
    who: [['kind', -1.8, 0.4]], props: [['dog', 0.8, 0.3, 0]],
    say: [[0, ['Der sitzt da schon ewig. Auf der Marke steht eine Adresse.', 'He\'s been sitting there for ages. There\'s an address on his tag.']], [0, ['Mama sagt, ich darf ihn nicht behalten.', 'Mum says I can\'t keep him.']]],
    opts: [
      o('p0', ['Den Hund nach Hause bringen', 'Take the dog home'], ['Brezel! Da bist du ja! Und du … nimm das, bitte.', 'Pretzel! There you are! And you… please, take this.'], { act: { kind: 'lead', prop: 0, dist: [70, 130], goal: 'oma' }, fx: { dirty: 60, respect: 6 }, rep: 7 }),
      o(0, ['Sagen, es sei dein Hund, und ihn verkaufen', 'Claim the dog and sell him'], ['Dreißig Euro von einem Kind. Der Hund schaut dich an. Er weiß es.', 'Thirty euros from a child. The dog looks at you. He knows.'], { fx: { dirty: 30 }, rep: -8 })
    ], left: { rep: -1, out: [0, ['Dann warten wir halt zusammen, Hund.', 'Then we\'ll just wait together, dog.']] } },

  { id: 'sofa', if: { hours: [8, 21] }, jam: true, name: ['Ein Sofa auf der Kreuzung', 'A sofa in the junction'],
    who: [['arbeiter', -1.7, 0, 0, 'r'], [null, 1.7, 0.3, 0, 'r']], props: [['sofa', 0, 0, 0.2, 'r'], ['car:van:#f2f3f5', 0.4, 3.4, 1.57], ['boxes', -3, 0.6, 0]],
    say: [[0, ['Links! Dein anderes Links!', 'Left! Your other left!']], [1, ['Ich hab gesagt, das passt nicht durch die Tür.', 'I told you it wouldn\'t fit through the door.']], [0, ['Lauter hupen, dann wird es leichter!', 'Honk louder, that makes it lighter!']]],
    opts: [
      o(0, ['Mit anfassen', 'Give them a hand'], ['Siehste, zu dritt ist es ein Möbelstück. Zu zweit war es ein Unfall.', 'See, with three it\'s a piece of furniture. With two it was an accident.'], { act: { kind: 'hold', secs: 6 }, fx: { respect: 5, xp: { ausdauer: 12 } }, rep: 5 }),
      o('p1', ['Den Umzugswagen erleichtern', 'Lighten the removal van'], ['Eine Lampe, ein Mixer, ein Karton „Wichtig“. Darin: noch mehr Kartons.', 'A lamp, a blender, a box marked "Important". Inside: more boxes.'], { act: { kind: 'hold', secs: 4 }, fx: { dirty: 160, heat: 1 }, rep: -6 })
    ], left: { out: [1, ['Zuschauen hilft auch nicht.', 'Watching doesn\'t help either.']] } },

  { id: 'touristen', if: { hours: [9, 21] }, name: ['Eine Karte von Bielefeld', 'A map of Bielefeld'],
    who: [['tourist', -0.7, 0], ['tourist2', 0.8, 0.2]], props: [],
    say: [[0, ['Die Karte sagt, hier ist ein Schloss.', 'The map says there\'s a castle here.']], [1, ['Das ist eine Karte von Bielefeld, Schatz.', 'That\'s a map of Bielefeld, darling.']], [0, ['Entschuldigung, sind Sie echt?', 'Excuse me, are you a real local?']]],
    opts: [
      o(1, ['Zur richtigen Straße bringen', 'Walk them to the right street'], ['Hier ist es! Genau wie im Prospekt, nur mit Leuten.', 'Here it is! Just like the brochure, only with people.'], { act: { kind: 'lead', who: [0, 1], dist: [70, 120] }, fx: { dirty: 40, respect: 4, xp: { charisma: 15 } }, rep: 4 }),
      o(0, ['Eine „geheime Führung“ verkaufen (60 €)', 'Sell a "secret tour" (€60)'], ['Vom Hydranten zur Litfaßsäule. Sie fotografieren beides.', 'From the hydrant to the advertising column. They photograph both.'], { fx: { dirty: 60, xp: { charisma: 10 } }, rep: -3 })
    ], left: { out: [1, ['Wir fragen einfach die Taube.', 'Let\'s just ask the pigeon.']] } },

  { id: 'taschendieb', name: ['„Haltet den Dieb!“', '"Stop, thief!"'],
    who: [['oma', 0, 0, 'arme'], ['dieb', 5, 0.8]], props: [], urgent: true,
    say: [[0, ['Meine Tasche! Da sind die Fotos drin!', 'My bag! My photos are in there!']], [0, ['Der da! Der mit der Kapuze!', 'Him! The one in the hood!']]],
    opts: [
      o(1, ['Hinterher!', 'After him!'], ['Schon gut! Nimm die Tasche! Da sind eh nur Fotos drin!', 'All right! Take the bag! It\'s only photos anyway!'], { act: { kind: 'catch', who: 1, secs: 28 }, fx: { respect: 9, xp: { ausdauer: 20 } }, rep: 9, fail: { out: ['Weg ist er. Mit den Fotos.', 'He\'s gone. With the photos.'], rep: 1 } }),
      o(0, ['200 € „Finderlohn“ verlangen', 'Ask for a €200 "finder\'s fee"'], ['Junger Mensch, ich hab keine Tasche mehr. Womit soll ich dich bezahlen?', 'Young person, I no longer have a bag. What would I pay you with?'], { rep: -6 })
    ], left: { rep: -2, out: [0, ['Und alle gucken zu.', 'And everybody just watches.']] } },

  { id: 'hochzeit', if: { hours: [11, 20] }, jam: true, name: ['Hochzeitskorso', 'A wedding convoy'],
    who: [['braut', -0.8, 0.2], ['braeutigam', 0.7, 0.2], [null, -3, 1], [null, 3, 0.9]], props: [['car:sports:#f3f4f6', 0, 0, 0, 'r'], ['car:sedan:#1f1410', 0, -6.5, 0, 'r'], ['gifts', -2.4, -0.7, 0]], honk: true,
    say: [[2, ['Hupen! Lauter! Bis Spandau sollen sie es hören!', 'Honk! Louder! They should hear it in Spandau!']], [0, ['Mein Schuh ist weg. Egal!', 'I\'ve lost a shoe. Never mind!']], [1, ['Ich hab die Rede vergessen. Ich hab alles vergessen.', 'I\'ve forgotten my speech. I\'ve forgotten everything.']]],
    opts: [
      o(0, ['Gratulieren und 50 € schenken', 'Congratulate them with €50'], ['Danke! Komm heute Abend, es gibt viel zu viel zu essen!', 'Thank you! Come tonight, there\'s far too much food!'], { cost: 50, fx: { respect: 9 }, rep: 6 }),
      o(3, ['Den Korso weiterwinken', 'Wave the convoy on'], ['Ihr habt’s gehört! Weiter! Feiern kann man auch im Fahren!', 'You heard! Move! You can celebrate while driving!'], { act: { kind: 'hold', secs: 4 }, fx: { respect: 3 }, rep: 3 }),
      o('p2', ['Einen Umschlag vom Gabentisch nehmen', 'Take an envelope from the gift table'], ['300 € und eine Karte: „Haltet zusammen.“', '€300 and a card: "Stick together."'], { act: { kind: 'bet', p: 0.7 }, fx: { dirty: 300 }, rep: -10, fail: { out: ['Halt! Das ist keiner von uns!', 'That one isn\'t family!'], fx: { wanted: 1 }, rep: -8 } })
    ] },

  { id: 'bus', jam: true, name: ['Der Bus will nicht mehr', 'The bus has had enough'],
    who: [['arbeiter', 1.9, -7.6, 0, 'r'], [null, -1, 0.3], [null, 0.4, 0.7], [null, 1.8, 0.2]], props: [['car:bus:#f0c419', 0, 0, 0, 'r']],
    say: [[0, ['Alle aussteigen. Der Bus macht Pause.', 'Everybody off. The bus is having a break.']], [1, ['Ich hab einen Termin!', 'I\'ve got an appointment!']], [2, ['Der Bus auch. In der Werkstatt.', 'So has the bus. At the garage.']]],
    opts: [
      o(0, ['Anschieben helfen', 'Help push'], ['Er läuft! Alle rein, bevor er es merkt!', 'It\'s running! Everyone in, before it notices!'], { act: { kind: 'hold', secs: 8 }, fx: { respect: 7, xp: { ausdauer: 20 } }, rep: 6 }),
      o(2, ['Den Wartenden Wasser verkaufen', 'Sell water to those waiting'], ['Fünf Euro für eine Flasche? Gib her.', 'Five euros a bottle? Hand it over.'], { fx: { dirty: 45, xp: { charisma: 8 } }, rep: -1 })
    ], left: { out: [1, ['Zu Fuß wär ich längst da.', 'I\'d have walked there by now.']] } },

  { id: 'demo', if: { hours: [10, 19] }, jam: true, name: ['Demo für leisere Laubbläser', 'March for quieter leaf blowers'],
    who: [[null, -2.4, 0.4], [null, -0.8, 1], [null, 0.8, 0.3], [null, 2.4, 0.9], ['polizei', 5, 0.4]], props: [['sign', -2.4, 0.9, 0], ['sign', 0.8, 0.8, 0.2], ['sign', 2.4, 1.4, -0.2]],
    say: [[0, ['Was wollen wir?', 'What do we want?']], [1, ['Ruhe!', 'Quiet!']], [2, ['Wann wollen wir sie?', 'When do we want it?']], [3, ['Pssst!', 'Shhh!']], [4, ['Bitte auf dem Gehweg flüstern.', 'Please whisper on the pavement.']]],
    opts: [
      o(0, ['Ein Schild halten', 'Hold a sign'], ['Du hältst es verkehrt herum. Das ist noch besser.', 'You\'re holding it upside down. That\'s even better.'], { act: { kind: 'hold', secs: 7 }, fx: { respect: 4 }, rep: 5 }),
      o(3, ['In der Menge untertauchen', 'Vanish in the crowd'], ['Mütze auf, Schild hoch, Mund zu. Dich gibt es hier nicht.', 'Hat on, sign up, mouth shut. You were never here.'], { if: { wanted: true }, act: { kind: 'hold', secs: 4 }, fx: { wanted: -1.5 } }),
      o(2, ['Mit Trillerpfeife stören', 'Disrupt it with a whistle'], ['Dreißig Leute drehen sich um. Leise, aber böse.', 'Thirty people turn round. Quietly, but angrily.'], { fx: { respect: 1 }, rep: -5 })
    ] },

  { id: 'flaschen', name: ['Der Flaschensammler', 'The bottle collector'],
    who: [['sammler', 0, 0]], props: [['bottles', 0.9, 0.3, 0]],
    say: [[0, ['Acht Cent hier, acht Cent da. Und Ohren hab ich auch.', 'Eight cents here, eight cents there. And I\'ve got ears.']], [0, ['Die Leute reden, als wär ich ein Mülleimer.', 'People talk as if I were a dustbin.']]],
    opts: [
      o(0, ['20 € geben und zuhören', 'Give €20 and listen'], ['Pass auf, das hab ich heute früh aufgeschnappt:', 'Listen, I picked this up this morning:'], { cost: 20, tip: true, rep: 4 }),
      o('p0', ['Die Tüte mit Pfand mitnehmen', 'Take the bag of bottles'], ['Sechs Euro vierundsechzig. Er sagt nichts. Er kennt das.', 'Six euros sixty-four. He says nothing. He\'s used to it.'], { fx: { dirty: 7 }, rep: -9 })
    ], left: { out: [0, ['Schönen Tag noch. Den hab ich gratis.', 'Have a nice day. Those are free.']] } },

  { id: 'ball', if: { hours: [9, 20] }, name: ['Der Ball ist weg', 'The ball is gone'],
    who: [['kind', 0, 0], ['kind', 1.3, 0.6]], props: [],
    say: [[0, ['Der ist da runtergerollt! Ich darf nicht über die Straße.', 'It rolled down there! I\'m not allowed to cross.']], [1, ['Du hast auch geschossen wie ein Pferd.', 'You did kick it like a horse.']]],
    opts: [
      o(0, ['Den Ball holen', 'Fetch the ball'], ['Du spielst im Tor. Also, wenn du willst.', 'You\'re in goal. I mean, if you like.'], { act: { kind: 'fetch', kit: 'ball', dist: [28, 60] }, fx: { respect: 4, xp: { ausdauer: 8 } }, rep: 6 }),
      o(1, ['Einen Ball „verleihen“ (5 €)', '"Rent out" a ball (€5)'], ['Fünf Euro? Das ist mein ganzer Donnerstag.', 'Five euros? That\'s my whole Thursday.'], { fx: { dirty: 5 }, rep: -5 })
    ], left: { out: [1, ['Dann spielen wir eben ohne.', 'We\'ll just play without one, then.']] } },

  { id: 'kontrolle', name: ['Polizeikontrolle', 'Police check'],
    who: [['polizei', -1.4, 0.3], ['polizei', 1.6, 0.9], [null, 0, 0, 'arme']], props: [['car:police:#f0f0f0', 0, 4.2, 1.57]],
    say: [[0, ['Ausweis. Der andere Ausweis.', 'ID. The other ID.']], [2, ['Ich wollte nur zum Bäcker!', 'I was only going to the bakery!']], [1, ['Um die Zeit hat jeder Bäcker eine Kasse.', 'Funny how every bakery has a till.']]],
    opts: [
      o(1, ['Laut nach dem Weg fragen', 'Loudly ask for directions'], ['Zum Zoo? Von hier? Kollege, erklär du mal … He, wo ist der hin?', 'To the zoo? From here? Mate, you explain… Hey, where did he go?'], { act: { kind: 'hold', secs: 6 }, fx: { respect: 9, heat: 1, xp: { charisma: 15 } }, rep: 6 }),
      o(0, ['Einen Hinweis auf Rivalen geben', 'Drop a hint about your rivals'], ['So, so. In der Garage. Das notieren wir uns.', 'I see. In the garage. We\'ll make a note.'], { fx: { heat: -4, strength: { all: -1 }, respect: -4 }, rep: -3 })
    ], left: { out: [0, ['Und Sie? Weitergehen.', 'And you? Move along.']] } },

  { id: 'filmdreh', if: { hours: [8, 23] }, name: ['Ruhe am Set', 'Quiet on set'],
    who: [['regie', -1.6, 0.2], [null, 1.2, 0.8], [null, 2.4, 0.4]], props: [['camera', -0.4, 1, 0], ['lamp', 3.4, 0.2, 0], ['boxes', -3.2, 0, 0.4]],
    say: [[0, ['Und bitte! … Nein. Noch mal.', 'And action! …No. Again.']], [1, ['Was ist denn meine Motivation?', 'What\'s my motivation?']], [0, ['Du gehst über die Straße, Jonas. Das ist die Motivation.', 'You\'re crossing the road, Jonas. That\'s the motivation.']]],
    opts: [
      o(0, ['Als Statist durchs Bild stehen', 'Stand in as an extra'], ['Genau so! Dieser Blick! Achtzig Euro, Quittung brauchst du nicht.', 'Just like that! That stare! Eighty euros, no receipt needed.'], { act: { kind: 'hold', secs: 7 }, fx: { dirty: 80, xp: { charisma: 12 } }, rep: 1 }),
      o('p1', ['Den Scheinwerfer mitnehmen', 'Walk off with the spotlight'], ['Es wird dunkel am Set. „Schöne Stimmung!“, ruft die Regie.', 'The set goes dark. "Lovely mood!" calls the director.'], { act: { kind: 'bet', p: 0.6 }, fx: { dirty: 260, heat: 1 }, rep: -4, fail: { out: ['Der Film hat jetzt einen Dieb. Polizei!', 'Now the film has a thief. Police!'], fx: { wanted: 1 }, rep: -4 } })
    ] },

  { id: 'stromausfall', if: { hours: [19, 5] }, name: ['Stromausfall im Block', 'Power cut on the block'],
    who: [[null, -1.8, 0.4], ['koch', 1.6, 0.2]], props: [['fuse', 0, -0.6, 0], ['fruit', 3.6, 0.2, 0]], dark: true,
    say: [[0, ['Alles aus. Sogar die Nachbarn sind still.', 'Everything\'s off. Even the neighbours are quiet.']], [1, ['Mein Eis taut! Siebzig Liter Pistazie!', 'My ice cream\'s melting! Seventy litres of pistachio!']]],
    opts: [
      o('p0', ['Die Sicherung wieder einsetzen', 'Put the fuse back in'], ['Licht! Applaus aus vier Stockwerken. Und eine Kugel Pistazie.', 'Light! Applause from four floors. And a scoop of pistachio.'], { act: { kind: 'hold', secs: 6 }, fx: { respect: 8, xp: { knacken: 15 } }, rep: 8 }),
      o('p1', ['Im Dunkeln den Laden leeren', 'Empty the shop in the dark'], ['Du erwischst die Kasse. Und eine Kiste Zitronen, aus Versehen.', 'You get the till. And a crate of lemons, by mistake.'], { act: { kind: 'hold', secs: 5 }, fx: { dirty: 240, heat: 2 }, rep: -9, deed: 'raub' })
    ], left: { out: [1, ['Wer will Eis? Schnell!', 'Who wants ice cream? Quick!']] } },

  { id: 'schach', if: { hours: [10, 20] }, name: ['Schach um zwanzig Euro', 'Chess for twenty euros'],
    who: [['sammler', -1.1, 0], [null, 1.8, 0.8]], props: [['chess', 0, 0.2, 0]],
    say: [[0, ['Weiß beginnt. Schwarz weint.', 'White begins. Black weeps.']], [1, ['Er hat gegen meinen Vater gewonnen. Und gegen dessen Vater.', 'He beat my father. And his father.']]],
    opts: [
      o('p0', ['Um 20 € spielen', 'Play for €20'], ['Matt? Matt. Nimm das Geld. Ich brauch einen Moment.', 'Mate? Mate. Take the money. I need a moment.'], { cost: 20, act: { kind: 'bet', p: 0.45, secs: 4 }, fx: { dirty: 40, respect: 3 }, rep: 2, fail: { out: ['Matt in sechs. Du hast es bei drei noch nicht gesehen.', 'Mate in six. At three you still hadn\'t noticed.'], rep: 2 } }),
      o(1, ['Gegen den Alten wetten', 'Bet against the old man'], ['Der Alte gewinnt. Er gewinnt immer. Warum macht das jeder?', 'The old man wins. He always wins. Why does everyone do that?'], { cost: 20 })
    ] },

  { id: 'huetchen', if: { hours: [10, 21] }, name: ['Hütchenspieler', 'The shell game'],
    who: [['dieb', 0, -0.2], [null, -1.7, 0.7], ['tourist', 1.5, 0.9]], props: [['shells', 0, 0.7, 0]],
    say: [[0, ['Wo ist die Kugel? Die Kugel ist nie da, wo man denkt.', 'Where\'s the ball? It\'s never where you think.']], [2, ['Ich hab es fast! Noch einmal fünfzig!', 'I nearly had it! Another fifty!']], [1, ['Ich hab gerade gewonnen! Ehrlich! Ich kenne ihn nicht!', 'I just won! Honest! I don\'t know him!']]],
    opts: [
      o(2, ['Den Touristen warnen', 'Warn the tourist'], ['Unter keinem? Unter KEINEM? … Danke.', 'Under none? Under NONE of them? …Thanks.'], { fx: { respect: 5 }, rep: 5 }),
      o(0, ['Standgebühr verlangen (120 €)', 'Charge a pitch fee (€120)'], ['Hundertzwanzig. Und die Kugel darfst du auch behalten.', 'A hundred and twenty. You can keep the ball as well.'], { fx: { dirty: 120 }, rep: -2 }),
      o('p0', ['Selbst 50 € setzen', 'Put down €50 yourself'], ['Links! Tatsächlich links! Er schaut seine eigenen Hände an.', 'Left! It really was left! He stares at his own hands.'], { cost: 50, act: { kind: 'bet', p: 0.25 }, fx: { dirty: 150 }, fail: { out: ['Leer. Natürlich leer.', 'Empty. Of course it\'s empty.'] } })
    ] },

  { id: 'marktstand', if: { hours: [7, 18] }, name: ['Ein Stand ist umgekippt', 'A stall has tipped over'],
    who: [['koch', -0.6, 0]], props: [['fruit', 1.6, 0.2, 0.5], ['spill', 0.4, 1.4, 0]],
    say: [[0, ['Die Äpfel! Nicht auf die Äpfel treten!', 'The apples! Don\'t step on the apples!']], [0, ['Zwanzig Jahre stand der. Und dann kommt ein Kinderwagen.', 'It stood for twenty years. And then along comes a pram.']]],
    opts: [
      o('p1', ['Beim Aufsammeln helfen', 'Help pick things up'], ['Danke. Der hier ist für dich. Er hat nur eine Seite.', 'Thanks. This one\'s for you. It only has one good side.'], { act: { kind: 'hold', secs: 6 }, fx: { respect: 4 }, rep: 6 }),
      o('p0', ['Die Geldschachtel einstecken', 'Pocket the cash tin'], ['110 € in Münzen. Du klimperst drei Straßen weit.', '€110 in coins. You jingle for three streets.'], { fx: { dirty: 110, heat: 1 }, rep: -9 })
    ], left: { rep: -1, out: [0, ['Nimm dir ruhig einen. Vom Boden.', 'Help yourself. From the ground.']] } },

  { id: 'ring', name: ['Ein Ring im Gully', 'A ring down the drain'],
    who: [['braeutigam', 0, 0]], props: [['drain', 0.9, 1.1, 0]],
    say: [[0, ['Ich wollte ihn nur noch mal anschauen. Nur einmal!', 'I only wanted one more look. Just one!']], [0, ['In einer Stunde muss ich fragen. Ohne Ring frag ich nicht.', 'I\'m proposing in an hour. I can\'t without a ring.']]],
    opts: [
      o('p0', ['Den Ring herausangeln', 'Fish the ring out'], ['Du hast ihn! Wenn es ein Junge wird … nein, das wär zu viel.', 'You\'ve got it! If it\'s a boy… no, that would be too much.'], { act: { kind: 'hold', secs: 8 }, fx: { respect: 6, dirty: 30 }, rep: 6 }),
      o(0, ['Behaupten, er sei weg, und später wiederkommen', 'Say it\'s gone and come back later'], ['Er geht. Der Ring bringt beim Hehler 380 €. Er war graviert.', 'He leaves. The fence pays €380 for the ring. It was engraved.'], { fx: { dirty: 380 }, rep: -7 })
    ] },

  { id: 'koffer', name: ['Der falsche Koffer', 'The wrong suitcase'],
    who: [['tourist2', 0, 0]], props: [['suitcase', 0.9, 0.3, 0.3]],
    say: [[0, ['In dem Koffer sind achtzehn Paar Tanzschuhe. Ich tanze nicht.', 'There are eighteen pairs of dance shoes in this case. I don\'t dance.']], [0, ['Meiner steht sicher noch an der Haltestelle!', 'Mine must still be at the stop!']]],
    opts: [
      o(0, ['Den richtigen Koffer holen', 'Fetch the right one'], ['Das ist er! Und die Zahnbürste ist auch noch da!', 'That\'s the one! And the toothbrush is still in it!'], { act: { kind: 'fetch', kit: 'suitcase', dist: [45, 90] }, fx: { dirty: 50, respect: 4 }, rep: 5 }),
      o('p0', ['Die Tanzschuhe übernehmen', 'Take over the dance shoes'], ['Achtzehn Paar, Größe 38. Ein Händler nimmt sie für 140 €.', 'Eighteen pairs, size five. A trader takes them for €140.'], { fx: { dirty: 140 }, rep: -4 })
    ] },

  { id: 'einkauf', if: { hours: [8, 20] }, name: ['Zwei Tüten und ein schlechtes Knie', 'Two bags and a bad knee'],
    who: [['oma', 0, 0]], props: [['bags', 0.8, 0.3, 0]],
    say: [[0, ['Ich mach nur kurz Pause. Seit zwanzig Minuten.', 'I\'m just having a rest. For twenty minutes now.']], [0, ['Kartoffeln waren im Angebot. Alle.', 'Potatoes were on offer. All of them.']]],
    opts: [
      o('p0', ['Die Tüten nach Hause tragen', 'Carry the bags home'], ['Hier wohn ich. Du bekommst einen Pfannkuchen, keine Widerrede.', 'This is me. You\'re getting a pancake, no arguments.'], { act: { kind: 'lead', who: [0], dist: [60, 110], slow: true }, fx: { respect: 6 }, heal: 25, rep: 8 }),
      o(0, ['Einen Gehstock „vermieten“', '"Rent out" a walking stick'], ['Sie gibt dir zehn Euro und den Rat, dich zu schämen.', 'She gives you ten euros and the advice to be ashamed.'], { fx: { dirty: 10 }, rep: -9 })
    ], left: { rep: -1, out: [0, ['Jugend von heute. Früher auch.', 'Young people today. Same as back then.']] } },

  { id: 'ladendieb', if: { hours: [8, 23] }, name: ['Ein Kind, eine Tafel Schokolade', 'A kid and a bar of chocolate'],
    who: [['koch', -0.9, 0], ['kind', 0.7, 0.2, 'arme']], props: [],
    say: [[0, ['Drei Tafeln! Unter der Mütze!', 'Three bars! Under his cap!']], [1, ['Eine war für meine Schwester.', 'One was for my sister.']], [0, ['Ich ruf jetzt an. Ich ruf wirklich an.', 'I\'m calling them. I really am.']]],
    opts: [
      o(0, ['Die Schokolade bezahlen (10 €)', 'Pay for the chocolate (€10)'], ['Na gut. Aber die Mütze will ich nicht mehr sehen.', 'Fine. But I don\'t want to see that cap again.'], { cost: 10, fx: { respect: 6 }, rep: 7 }),
      o(1, ['Dem Kind zeigen, wie man es besser macht', 'Teach the kid to do it better'], ['„Nie unter die Mütze.“ Der Verkäufer schreibt sich dein Gesicht auf.', '"Never under the cap." The shopkeeper makes a note of your face.'], { fx: { xp: { knacken: 10 } }, rep: -6 })
    ], left: { out: [1, ['Meine Schwester hat heute Geburtstag.', 'It\'s my sister\'s birthday today.']] } },

  { id: 'sprayer', if: { hours: [22, 5] }, name: ['Farbe in der Nacht', 'Paint in the night'],
    who: [['dieb', 0, -0.4]], props: [['cans', 0.9, 0.2, 0], ['mural', -0.2, -1.2, 0]],
    say: [[0, ['Psst. Das wird ein Wal. Der Block braucht einen Wal.', 'Shh. It\'s going to be a whale. This block needs a whale.']], [0, ['Schau mal, ob wer kommt.', 'See if anyone\'s coming.']]],
    opts: [
      o(0, ['Schmiere stehen', 'Keep watch'], ['Fertig. Morgen schwören alle, der war schon immer da.', 'Done. Tomorrow they\'ll all swear it was always there.'], { act: { kind: 'hold', secs: 9 }, fx: { respect: 7 }, rep: 4 }),
      o('p0', ['Die Dosen einsammeln und verkaufen', 'Collect the cans and sell them'], ['Vierzig Euro. Der Wal bleibt ohne Schwanz.', 'Forty euros. The whale stays without a tail.'], { fx: { dirty: 40 }, rep: -3 })
    ] },

  { id: 'panne', name: ['Motorhaube auf, Kinder hinten', 'Bonnet up, kids in the back'],
    who: [[null, -1.6, 0.6], ['kind', 1.4, 0.2]], props: [['car:hatch:#5e958c', 0, 4, 1.57], ['toolbox', -0.6, 0.9, 0.4]],
    say: [[0, ['Es macht nur noch klack.', 'All it does is click.']], [1, ['Papa sagt Wörter, die ich nicht sagen darf.', 'Dad\'s saying words I\'m not allowed to say.']]],
    opts: [
      o('p1', ['Überbrücken helfen', 'Help with a jump start'], ['Es brummt! Kinder, sagt Danke! Lauter!', 'It\'s purring! Kids, say thank you! Louder!'], { act: { kind: 'hold', secs: 7 }, fx: { respect: 5, xp: { fahren: 12 } }, rep: 6 }),
      o(0, ['80 € für „eine seltene Schraube“ nehmen', 'Charge €80 for "a rare screw"'], ['Achtzig? … Hier. Hauptsache, wir kommen zu Oma.', 'Eighty? …Here. As long as we get to Gran\'s.'], { fx: { dirty: 80, xp: { charisma: 8 } }, rep: -4 })
    ], left: { out: [1, ['Da guckt wieder jemand nur, Papa.', 'They\'re just looking, Dad.']] } },

  { id: 'umfrage', if: { hours: [10, 19] }, name: ['„Haben Sie zwei Minuten?“', '"Have you got two minutes?"'],
    who: [['tourist2', 0, 0.2]], props: [['clipstand', 1.1, 0.2, 0]],
    say: [[0, ['Nur zwei Minuten! Es sind neunzig Fragen.', 'Just two minutes! It\'s ninety questions.']], [0, ['Wie zufrieden sind Sie auf einer Skala von Berlin bis Potsdam?', 'How satisfied are you, on a scale from Berlin to Potsdam?']]],
    opts: [
      o(0, ['Alle neunzig Fragen beantworten', 'Answer all ninety questions'], ['Das hat noch niemand geschafft! Was mach ich denn jetzt? … Hier, ein Kugelschreiber.', 'You\'re the first! What do I do now? …Here, have a pen.'], { act: { kind: 'hold', secs: 10 }, fx: { respect: 3, xp: { charisma: 20 } }, rep: 3 }),
      o('p0', ['Die Adressliste abfotografieren', 'Photograph the address list'], ['Vierhundert Namen, Hausnummern, Urlaubszeiten. Dein nächster Bruch wird leichter.', 'Four hundred names, house numbers, holiday dates. Your next break-in gets easier.'], { fx: { raub: 1.2, heat: 1 }, rep: -5 })
    ] },

  { id: 'falsches_auto', if: { hours: [22, 6] }, name: ['Falsches Auto, richtiger Schlüssel', 'Wrong car, right key'],
    who: [['braeutigam', 0, 0.6, 'arme']], props: [['car:suv:#3a659a', 0, 4, 1.57]],
    say: [[0, ['Das Auto erkennt mich nicht mehr.', 'The car doesn\'t recognise me any more.']], [0, ['Gestern war es noch rot.', 'It was red yesterday.']]],
    opts: [
      o(0, ['Ein Taxi rufen (25 €)', 'Call a taxi (€25)'], ['Du bist ein guter … Dings. Ein guter Dings bist du.', 'You\'re a good… thingy. A good thingy, that\'s you.'], { cost: 25, fx: { respect: 5 }, rep: 5 }),
      o('p0', ['Ihm den Schlüssel abkaufen und den roten suchen', 'Buy his key and look for the red one'], ['Es steht um die Ecke. Rot, vollgetankt. Dragan zahlt 900 €.', 'It\'s round the corner. Red, full tank. Dragan pays €900.'], { cost: 50, fx: { dirty: 900, heat: 2 }, rep: -6, deed: 'klau' })
    ], left: { rep: -1, out: [0, ['Ich schlaf hier. Ist auch Leder.', 'I\'ll sleep here. It\'s leather too.']] } },

  { id: 'blumen', if: { hours: [8, 19] }, name: ['Neunzig Rosen, eine falsche Adresse', 'Ninety roses, one wrong address'],
    who: [['arbeiter', 0, 0]], props: [['flowers', 0.9, 0.3, 0], ['car:bike:#c2352a', -1.8, 0.4, 0.4]],
    say: [[0, ['Hausnummer 47 gibt es hier dreimal. Keine will Rosen.', 'There are three number 47s here. None of them wants roses.']], [0, ['Mein Akku ist leer und die Rosen gleich auch.', 'My battery\'s dead and the roses are next.']]],
    opts: [
      o('p0', ['Die Rosen selbst ausliefern', 'Deliver the roses yourself'], ['Für mich? Von wem? Ach, ist auch egal. Wie schön!', 'For me? Who from? Oh, who cares. How lovely!'], { act: { kind: 'lead', prop: 0, carry: true, dist: [80, 140], goal: 'oma' }, fx: { dirty: 45, respect: 5 }, rep: 5 }),
      o(0, ['Die Rosen in der nächsten Kneipe verkaufen', 'Sell the roses in the nearest pub'], ['Drei Euro das Stück. Zwei Paare haben sich deinetwegen versöhnt.', 'Three euros each. Two couples made up because of you.'], { fx: { dirty: 170 }, rep: -3 })
    ] }
];

// Tipps des Flaschensammlers, wenn gerade nichts den Markt bewegt
export const TIPS = [
  ['Am Westhafen wird nachts öfter getauscht als gearbeitet.', 'There\'s more swapping than working at Westhafen at night.'],
  ['Der Graue da drüben ist Zivi. Seine Schuhe sind zu sauber.', 'The grey one over there is plain clothes. His shoes are too clean.'],
  ['Bei Regen gucken die Kameras nach unten. Hab ich mir gemerkt.', 'When it rains the cameras look down. I remember these things.'],
  ['Wer im Osten kauft und im Westen verkauft, muss weniger Flaschen sammeln.', 'If you buy in the east and sell in the west you needn\'t collect so many bottles.']
];
