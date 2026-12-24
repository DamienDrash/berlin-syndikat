// Gespräche und Sätze der Geheimnisse. Alle Personen sind erfunden. Aufbau der Zeilen: src/data/story/dsl.js
// Wirkungen: egg: [id, Feld, Wert] merkt sich etwas, finish: [id, Wirkung] lüftet das Geheimnis.
import { says, ERZ, ICH, ask, opt, hub, fx } from '../story/dsl.js';
import { HEAD as K, WEAR as O, CARRY as G } from '../../engine/iso/figureStyle.js';

const who = (de, en, skin, hair, top, pants, style, face = {}) => ({
  name: [de, en], look: { skin, hair, top, pants, shoes: '#1f1410', accent: top, style },
  face: { skin, hair, shirt: top, beard: false, shades: false, scar: false, hairStyle: 'kurz', ...face }
});
const seller = (n, skin, hair, top, head, face) => who(n, n, skin, hair, top, '#3f3f46', [head, O.SHIRT, G.NICHTS], face);

export const EGG_CAST = {
  quast: who('Herr Quast', 'Herr Quast', '#eac09a', '#8a8a8a', '#26415a', '#2f3a4f', [K.MUETZE, O.JACKE, G.NICHTS], { alt: true, beard: true, bg: '#cfd8c0' }),
  schaffner: who('Der Schaffner', 'The conductor', '#e8c9ad', '#d8d4ca', '#2b2f45', '#22283a', [K.MUETZE, O.MANTEL, G.TASCHE], { alt: true, bg: '#c3ccd6' }),
  angler: who('Der Angler', 'The angler', '#dcb18c', '#6b6b6b', '#56603a', '#3b3f2c', [K.MUETZE, O.MANTEL, G.NICHTS], { alt: true, beard: true, bg: '#b9c7d6' }),
  klinke: who('Fräulein Klinke', 'Miss Klinke', '#f1d1b5', '#6b4f2a', '#5e958c', '#2f3a4f', [K.DUTT, O.ROCK, G.NICHTS], { hairStyle: 'lang', female: true, brille: true, bg: '#e6d6b2' }),
  gemuesefrau: who('Marktfrau Renate', 'Renate from the market', '#eab98b', '#9b3b23', '#7f9244', '#57534e', [K.DUTT, O.ROCK, G.TASCHE], { hairStyle: 'lang', female: true, bg: '#d7e7b5' }),
  bude0: seller('Moni', '#eab98b', '#d6b370', '#c2352a', K.DUTT, { hairStyle: 'lang', female: true }), bude1: seller('Cem', '#c68e5f', '#1c1410', '#f2bd48', K.KAPPE, { hairStyle: 'kappe', beard: true }),
  bude2: seller('Tante Gül', '#d0a070', '#3b3a3a', '#5e958c', K.DUTT, { hairStyle: 'lang', female: true, alt: true }), bude3: seller('Konrad', '#f1d1b5', '#8a8a8a', '#fbf1d6', K.KURZ, { brille: true, alt: true }),
  bude4: seller('Jo', '#8d5524', '#1a1410', '#875180', K.KURZ, {}), bude5: seller('Leon', '#e8b996', '#6b4f2a', '#d9922c', K.MUETZE, { beard: true, brille: true }),
  bude6: seller('Linh', '#e0b08a', '#1a1410', '#3a659a', K.KAPPE, { hairStyle: 'kappe', female: true }), bude7: seller('Detlef', '#e8b996', '#d8d4ca', '#7a7a7a', K.GLATZE, { hairStyle: 'glatze', beard: true, alt: true }),
  bude8: seller('Uschi', '#f1d1b5', '#9b3b23', '#c98a9c', K.LANG, { hairStyle: 'lang', female: true, alt: true }), bude9: seller('Dr. Emre', '#c08a5a', '#3b3a3a', '#fbf1d6', K.KURZ, { brille: true }),
  bude10: seller('Ronny', '#eac09a', '#d6b370', '#567033', K.KAPPE, { hairStyle: 'kappe' }), bude11: seller('Nadja', '#eab98b', '#1c1410', '#c2352a', K.LANG, { hairStyle: 'lang', female: true })
};

const Q = says('quast'), Z = says('schaffner'), A = says('angler'), F = says('klinke'), R = says('gemuesefrau');
const get = (id, k, is = true) => ({ egg: [id, k, is] });
const put = (id, k, v = true) => fx({ egg: [id, k, v] });
const finish = (id, effect = {}) => fx({ finish: [id, effect] });

export const LINES = {
  quast_tag: [Q('Der Park Wunderlich ist geschlossen. Seit wann? Seit immer, wenn Sie mich fragen.', 'Wunderlich Park is closed. Since when? Since forever, if you ask me.'),
    hub(
      opt('Und das Rad?', 'And the wheel?', [Q('Kein Strom, kein Motor, kein TÜV. Nachts bin ich deshalb auch gar nicht hier.', 'No power, no motor, no safety certificate. Which is why I am definitely not here at night.')]),
      opt('Wer war Wunderlich?', 'Who was Wunderlich?', [Q('Ein Schausteller. Er hat gesagt, er dreht nur eben eine Runde. Das war sein letzter Satz und eigentlich ein guter.', 'A showman. He said he was just going for one spin. Those were his last words, and good ones really.')]),
      opt('Schönen Tag noch.', 'Have a good day.', [], { exit: true }))],
  quast_nacht: [Q('Sie sehen nichts. Ich sehe Sie auch nicht. Eine Runde kostet fünf Euro.', 'You see nothing. I don\'t see you either. One spin is five euros.'),
    ask(opt('Einsteigen', 'Get in', [Q('Hände drinnen lassen. Und wenn oben jemand grüßt, grüßen Sie zurück.', 'Keep your hands inside. And if anyone up there says hello, say hello back.')], { cost: 5, fx: { go: 'rad' } }),
      opt('Lieber nicht.', 'Rather not.', [Q('Vernünftig. Langweilig, aber vernünftig.', 'Sensible. Boring, but sensible.')]))],
  quast_danach: [Q('Na? Ist sie von oben nicht hübsch? Wunderlich hat seine Kasse übrigens nie zur Bank gebracht. Er sagte, im Karussell ist sie sicherer.', 'Well? Isn\'t she pretty from up there? Wunderlich never took his takings to the bank, by the way. He said they were safer in the carousel.')],
  mast: [ERZ('Hinter der Klappe im Mast steckt ein Paket in Wachspapier. Die Ware ist jünger als der Park. Viel jünger.', 'Behind the flap in the mast is a parcel in wax paper. The goods are younger than the park. A lot younger.'),
    ask(opt('Mitnehmen', 'Take it', [ERZ('Irgendwer wird das vermissen. Quast pfeift und schaut in die Bäume.', 'Somebody is going to miss this. Quast whistles and looks at the trees.'), finish('rad', { dirty: 900, heat: 3, respect: 20 })]),
      opt('Stecken lassen und Quast Bescheid geben', 'Leave it and tell Quast', [Q('Danke. Jetzt weiß ich, warum nachts immer einer mit dem Lieferwagen kommt. Das Kennzeichen schreibe ich Ihnen auf.', 'Thanks. Now I know why someone always turns up with a van at night. I\'ll write down the plate for you.'), finish('rad', { kompromat: 1, respect: 20 })]))],

  zahlen_kiste: [ERZ('Eine Munitionskiste, darin Batterien, ein Heft voller Zahlen und Bargeld in drei Währungen. Eine davon gibt es noch.', 'An ammunition box holding batteries, a notebook full of numbers and cash in three currencies. One of them still exists.'),
    ask(opt('Das Geld nehmen', 'Take the money', [finish('zahlen', { dirty: 1200, respect: 20 }), ERZ('Das Heft wirfst du in die Havel. In der Nacht fehlt im Radio eine Stimme.', 'You throw the notebook into the Havel. That night one voice is missing from the radio.')]),
      opt('Das Heft nehmen', 'Take the notebook', [finish('zahlen', { kompromat: 2, respect: 20 }), ERZ('Hinter den Zahlen stehen Namen. Einige davon stehen heute an Klingelschildern in Dahlem.', 'Behind the numbers are names. Some of them are on doorbells in Dahlem today.')]))],

  zug: [ERZ('Die Türen gehen auf. Drinnen brennt gelbes Licht, und es riecht nach Braunkohle und nassem Mantel.', 'The doors open. There is yellow light inside, and a smell of coal and wet coats.'),
    Z('Gartenfeld über Wernerwerk. Zusteigen oder zurücktreten, wir sind schon ein bisschen spät.', 'Gartenfeld via Wernerwerk. Get on or stand back, we are running a little late.'),
    ask(opt('Einsteigen', 'Get on', [Z('Noch jemand ohne Fahrschein? Dachte ich mir. Behalten Sie den hier, er gilt bis auf Weiteres.', 'Anyone without a ticket? Thought so. Keep this one, it is valid until further notice.'),
      ERZ('Draußen ziehen Lichter vorbei, die es nicht mehr gibt. Als du aussteigst, stehst du wieder am selben Bahnsteig, und es ist viel später.', 'Outside, lights go by that no longer exist. When you get off you are on the same platform, and it is much later.'), finish('zug', { perk: 'alte_fahrkarte', respect: 20, wait: 240 })]),
    opt('Zurücktreten', 'Stand back', [Z('Auch gut. Dann nehmen Sie das hier mit, das liegt bei uns seit 1980 in der Fundkiste.', 'Fair enough. Then take this, it has been in our lost property since 1980.'), ERZ('Eine Aktentasche. Der Zug fährt an, ohne dass sich die Schienen bewegen.', 'A briefcase. The train pulls out and the rails don\'t even tremble.'), finish('zug', { dirty: 700, respect: 20 })]))],

  schwein_erwischt: [ERZ('Sie steht mit dem Rücken zum Zaun, deine Tasche im Maul. Darin war ein belegtes Brot. War.', 'She has her back to the fence, your bag in her mouth. There was a sandwich in it. Was.'),
    ask(opt('Hinsetzen und den Rest Brot hinhalten', 'Sit down and offer the rest of the sandwich', [ERZ('Sie nimmt das Brot, dann erst lässt sie die Tasche fallen. Das Geld ist noch drin, nur etwas feucht.', 'She takes the bread first and only then drops the bag. The money is still in it, just a little damp.'), fx({ back: true }), put('schwein', 'friend')]),
      opt('Die Försterei anrufen', 'Call the forestry office', [ERZ('Zwei Leute mit Netz und viel Geduld. Es gibt eine Prämie, und im Wald ist es danach sehr ordentlich.', 'Two people with a net and a lot of patience. There is a reward, and afterwards the woods are very tidy.'), fx({ back: true }), finish('schwein', { clean: 250, respect: 5 })]))],
  schwein_familie: [ERZ('Da ist sie wieder. Hinter ihr kommen fünf kleine Gestreifte, alle im Gleichschritt, einer mit einer Handtasche.', 'There she is again. Behind her come five little striped ones, all in step, one of them carrying a handbag.'),
    ERZ('Sie legt dir die Handtasche vor die Füße. Dann noch eine. Es ist offenbar ein Familienbetrieb.', 'She puts the handbag at your feet. Then another one. It appears to be a family business.'),
    ICH('Ich hab das nicht gesehen. Keiner von uns hat das gesehen.', 'I didn\'t see that. None of us saw that.'), finish('schwein', { dirty: 800, respect: 25 })],

  landebahn: [ERZ('In der Kiste liegen Uhren, sauber in Zeitungspapier gewickelt. Obenauf ein Zettel: „Für E., wie immer. Nächstes Mal pünktlicher.“', 'The crate holds watches, neatly wrapped in newspaper. On top is a note: "For E., as always. Be more punctual next time."'),
    ask(opt('Alles einpacken', 'Pack it all up', [ERZ('Es sind viele Uhren. Sie gehen alle falsch, aber alle gleich.', 'That is a lot of watches. They are all wrong, but all by the same amount.'), finish('landebahn', { dirty: 1500, heat: 8, respect: 20 })]),
      opt('Zumachen und auf E. warten', 'Close it and wait for E.', [ERZ('E. ist um die siebzig, kommt mit dem Lastenrad und erschrickt kein bisschen. Du hast jetzt einen Gefallen gut und zwei gute Adressen.', 'E. is about seventy, arrives by cargo bike and isn\'t startled in the least. You are now owed a favour, and you have two good addresses.'), finish('landebahn', { kompromat: 2, respect: 30 })]))],

  gemuese: [R('Hier oben gibt es zwei Regeln. Nichts werfen, was man nicht auch essen würde. Und keine Kohlrabi, wegen damals.', 'Two rules up here. Throw nothing you wouldn\'t eat. And no kohlrabi, because of what happened.'),
    ask(opt('Ich werfe mit.', 'I\'m in.', [R('Dann stell dich zu denen, bei denen du gerade stehst. Bleib in Bewegung, die da drüben können zielen.', 'Then you are on whichever side you\'re standing. Keep moving, that lot over there can aim.')], { fx: { go: 'gemuese' } }),
      opt('Ich will nur gucken.', 'Just watching.', [R('Gucken ist auch gefährlich.', 'Watching is dangerous too.')]))],
  gemuese_sieg: [R('Zehn Treffer! Drüben räumen sie das Feld. Nächstes Jahr heißt es dann wieder, das war Beschiss.', 'Ten hits! They are giving up over there. Next year they\'ll say it was rigged, as usual.'), finish('gemuese', { respect: 40, crewLoyal: 6 }), ERZ('Deine Leute erzählen die Geschichte schon, bevor du trocken bist. In ihrer Fassung waren es fünfzig.', 'Your people are telling the story before you are even dry. In their version it was fifty.')],

  kugel: [ERZ('Ein Stein sitzt locker. Darunter eine Blechdose, darin Geldscheine aus einem Land, das es nicht mehr gibt, und ein Foto vom halbfertigen Turm.', 'One stone is loose. Under it is a tin, with banknotes from a country that no longer exists and a photo of the half-built tower.'),
    ERZ('Auf der Rückseite steht: „Wenn die Kugel hierhin zeigt, bin ich oben fertig.“', 'On the back it says: "When the ball points here, I\'ll be done up there."'),
    ask(opt('An einen Sammler verkaufen', 'Sell it to a collector', [finish('kugel', { clean: 900, respect: 10 }), ERZ('Der Sammler zahlt sofort und fragt nicht, woher. Das Foto wollte er nicht haben.', 'The collector pays on the spot and doesn\'t ask where it came from. He didn\'t want the photo.')]),
      opt('Behalten', 'Keep it', [finish('kugel', { respect: 45 }), ERZ('Das Foto macht bei deinen Leuten die Runde. Zwei haben einen Opa, der auch da oben war, und erzählen den ganzen Abend.', 'The photo makes the rounds among your people. Two of them had a grandfather up there too, and they talk about it all evening.')]))],

  geist: [ERZ('Dreimal klopft es, ganz nah, dort wo keine Tür ist. Du klopfst dreimal zurück. Dann ist es lange still.', 'Three knocks, very close, where there is no door. You knock back three times. Then it is quiet for a long while.'),
    ERZ('Als du gehst, fehlt in deiner Akte beim LKA ein Blatt. Niemand dort kann sich das erklären.', 'When you leave, a page is missing from your file at the state police. Nobody there can explain it.'), finish('geist', { heat: -15, respect: 15 })],

  angler_vorher: [A('Setz dich ruhig. Aber leise, es mag keinen Lärm.', 'Sit down if you like. But quietly, it doesn\'t like noise.')],
  angler_sonst: [A('Heute nicht. Heute ist nur Wasser.', 'Not today. Today there\'s only water.')],
  see: [A('Du hast es auch gesehen. Sag, dass du es auch gesehen hast.', 'You saw it too. Tell me you saw it too.'),
    ask(opt('Ein Wels. Ein sehr großer Wels.', 'A catfish. A very big catfish.', [A('Mit Schultern?', 'With shoulders?')]),
      opt('Ein Baumstamm.', 'A log.', [A('Der gegen den Wind schwimmt. Natürlich.', 'Swimming against the wind. Of course.')]),
      opt('Ja.', 'Yes.', [A('Danke. Mehr wollte ich gar nicht.', 'Thank you. That is all I wanted.')])),
    ERZ('Ihr sitzt noch eine Weile da. Auf dem Wasser liegt eine Spur, die langsam verschwindet.', 'You sit there a while longer. There is a trail on the water, slowly fading.'), finish('see', { respect: 25, crewLoyal: 3 })],

  ampel: [ERZ('In der Mitte der Kreuzung bleibt er stehen, zieht den Hut und zeigt auf jede der vier Straßen. Dann auf dich.', 'In the middle of the crossing he stops, tips his hat and points down each of the four streets. Then at you.'),
    ERZ('Seitdem weißt du bei jeder Ampel der Stadt, wann sie umspringt. Verfolger wissen das nicht.', 'Ever since, you know when any light in the city is about to change. Your pursuers don\'t.'), finish('ampel', { perk: 'gruene_welle', respect: 15 })],

  laube: [ERZ('Die Tür ist offen. Ein Tisch, eine Lampe, drei leere Kaffeetassen und eine vierte, die noch dampft. Niemand da.', 'The door is open. A table, a lamp, three empty coffee cups and a fourth that is still steaming. Nobody here.'),
    hub(
      opt('Die Zettel an der Wand lesen', 'Read the notes on the wall', [ERZ('„Alle Häuser sehen gleich aus. Morgen: Fenster.“ Darunter: „Alle Fenster sehen gleich aus.“', '"All the houses look the same. Tomorrow: windows." Below it: "All the windows look the same."'), ERZ('Und in Rot: „Kamera schräg nach Norden? Oder schräg zur Straße? BEIDES BAUEN, DANN STREITEN.“', 'And in red: "Camera at an angle to north? Or at an angle to the street? BUILD BOTH, THEN ARGUE."')]),
      opt('Den Rechner anschauen', 'Look at the computer', [ERZ('Auf dem Schirm steht eine kleine Figur auf der Sonnenallee und schaut dich an. Du hebst die Hand. Sie auch.', 'On the screen a little figure stands on Sonnenallee, looking at you. You raise your hand. So does it.'), ERZ('Darunter blinkt eine Zeile: „Bekannter Fehler: Er merkt etwas.“', 'Below it a line is blinking: "Known issue: he is starting to notice."')]),
      opt('Die Liste auf dem Tisch lesen', 'Read the list on the table', [ERZ('„Erledigt: Regen. Erledigt: Nebel. Erledigt: Laterne, die man nicht mit einer Kamera verwechselt. Offen: Schlaf.“', '"Done: rain. Done: fog. Done: a lamp post you can\'t mistake for a camera. Open: sleep."')]),
      opt('Von der vierten Tasse trinken', 'Drink from the fourth cup', [ERZ('Es ist Kakao. Du stellst die Tasse genau so hin, wie sie stand. Man will ja, dass es weitergeht.', 'It is cocoa. You put the cup back exactly as it was. You do want this to carry on, after all.')]),
      opt('Leise gehen', 'Leave quietly', [ERZ('Vor der Tür steht ein Gartenzwerg im Weg, der eben noch woanders stand. An seiner Mütze hängt ein Zettel: „Zum Mitnehmen.“', 'A garden gnome is in your way outside, though it stood somewhere else a moment ago. A note hangs from its hat: "Please take."'), finish('laube', { respect: 15 })], { exit: true }))]
};

// Fünf Briefe durch die Rohrpost. nett zählt, wie freundlich du antwortest.
const nice = (de, en, lines = []) => opt(de, en, lines, { fx: { nett: 1 } });
export const LETTERS = [
  [ERZ('Es zischt, dann fällt eine Kapsel in die Büchse. Der Zettel darin ist noch warm.', 'There is a hiss, then a capsule drops into the canister. The note inside is still warm.'),
    F('„Hier Vermittlung, Fräulein Klinke. Leitung 12 meldet seit Längerem niemanden. Ist dort jemand?“', '"Exchange here, Miss Klinke speaking. Line 12 has not reported in for some time. Is anybody there?"'),
    ask(nice('Ja. Guten Tag, Fräulein Klinke.', 'Yes. Good day, Miss Klinke.'), opt('Wer schreibt denn noch Rohrpost?', 'Who still sends pneumatic post?')), ERZ('Du wirfst die Antwort ein. Etwas zieht sie weg. Heute kommt nichts mehr.', 'You drop in the reply. Something sucks it away. Nothing more will come today.')],
  [F('„Wie schön, eine Handschrift! Ich frage nur der Ordnung halber: Welcher Tag ist bei Ihnen? Hier ist Dienstag.“', '"How lovely, handwriting! I ask only for the record: what day is it where you are? Here it is Tuesday."'),
    ask(nice('Auch Dienstag.', 'Tuesday here too.', [ERZ('Es ist nicht Dienstag. Aber es kostet nichts.', 'It is not Tuesday. But it costs nothing.')]), opt('Schon lange nicht mehr.', 'Not for a long time now.', [ERZ('Die Kapsel bleibt einen Moment liegen, bevor sie verschwindet.', 'The capsule lies there for a moment before it goes.')]))],
  [F('„Man sagt, oben sei viel gebaut worden. Hier unten hört man nur Schritte. Sind es viele Leute?“', '"They say there has been a lot of building up there. Down here you only hear footsteps. Are there many people?"'),
    ask(nice('Sehr viele. Und alle haben es eilig.', 'Very many. And all of them in a hurry.', [F('„Dann hat sich ja nichts geändert.“', '"Then nothing has changed."')]), opt('Zu viele.', 'Too many.', [F('„Das hat mein Chef auch immer gesagt.“', '"My boss always used to say that too."')]))],
  [F('„Darf ich etwas Persönliches fragen? Was machen Sie beruflich? Ihre Kapseln riechen nach Ärger.“', '"May I ask something personal? What do you do for a living? Your capsules smell of trouble."'),
    ask(nice('Die Wahrheit schreiben', 'Write the truth', [F('„Danke für die Offenheit. Mein Bruder war auch so einer. Ein guter Kerl, meistens.“', '"Thank you for being frank. My brother was one of those. A good man, mostly."')]), opt('„Transportwesen.“', '"Transport."', [F('„Dann sind wir ja Kollegen.“', '"Then we are colleagues."')]))],
  [F('„Heute ist mein letzter Dienst. Morgen soll es Telefone geben, für alle. Ich schicke Ihnen, was hier liegen geblieben ist.“', '"Today is my last shift. Tomorrow there are to be telephones, for everybody. I am sending you what was left behind here."'),
    { if: { nett: 3 }, lines: [F('„Und für Sie noch etwas aus meiner Schublade. Sie haben mir die Zeit vertrieben. Davon gab es hier sehr viel.“', '"And something for you from my own drawer. You helped me pass the time. There was a great deal of it here."'), finish('rohrpost', { clean: 1000, kompromat: 1, respect: 25 })],
      else: [F('„Der Ordnung halber: Empfang bitte quittieren.“', '"For the record: please acknowledge receipt."'), finish('rohrpost', { kompromat: 1, dirty: 400, respect: 15 })] },
    ERZ('Zum Schluss kommt eine leere Kapsel. Du wirfst eine Blume hinein. Sie ist sofort weg.', 'Last comes an empty capsule. You put a flower in it. It is gone at once.')]
];

// Zwölf Buden, zwölf Meinungen: Begrüßung, Meinung, nach dem Essen
const stand = (hi, view, bye) => ({ hi, view, bye });
export const STANDS = [
  stand(['Am Alex isst man im Stehen. Wer sich hinsetzt, ist Tourist.', 'On Alex you eat standing up. If you sit down, you\'re a tourist.'], ['Kräuter, Knoblauch, scharf? Alle drei. Wer nur eine nimmt, kann sich im Leben nicht entscheiden.', 'Herb, garlic, hot? All three. If you only take one, you can\'t make up your mind in life.'], ['Siehste. Und jetzt mach Platz.', 'See? Now make room.']),
  stand(['Der Teller ist für Leute, die Angst vor Brot haben.', 'The plate is for people who are afraid of bread.'], ['Das Brot muss knacken. Wenn dich der Nachbar nicht kauen hört, war es kein Döner.', 'The bread has to crunch. If your neighbour can\'t hear you chew, it wasn\'t a doner.'], ['Das hat man bis zum Kanal gehört. Respekt.', 'They heard that down by the canal. Respect.']),
  stand(['Kind, du siehst dünn aus. Komm her.', 'Child, you look thin. Come here.'], ['Der Rotkohl kommt oben drauf, nicht unten rein. Unten weicht er durch, und dann weint das Brot.', 'The red cabbage goes on top, not underneath. Underneath it goes soggy, and then the bread weeps.'], ['Und morgen kommst du wieder.', 'And you\'ll be back tomorrow.']),
  stand(['Guten Tag. Serviette zuerst.', 'Good afternoon. Napkin first.'], ['Man kann ihn mit Messer und Gabel essen. Ich sage das hier seit zwanzig Jahren, und seit zwanzig Jahren lacht jemand.', 'One can eat it with a knife and fork. I have been saying so for twenty years, and for twenty years somebody has laughed.'], ['Sie haben gekleckert. Nur fürs Protokoll.', 'You made a mess. Just for the record.']),
  stand(['Vegan ist hinten rechts. Schmeckt genauso. Fast.', 'Vegan is at the back on the right. Tastes the same. Almost.'], ['Ohne Fleisch ist es trotzdem einer. Wer widerspricht, bekommt ihn und merkt nichts.', 'Without meat it still counts. Anyone who disagrees gets one and never notices.'], ['Das war übrigens der vegane.', 'That was the vegan one, by the way.']),
  stand(['Unser Sauerteig ist älter als mein Kind.', 'Our sourdough is older than my kid.'], ['Unter zwölf Euro kann er nicht gut sein. Ich weiß, ich verkaufe ihn für sieben. Ich leide.', 'It can\'t be any good under twelve euros. I know, I sell it for seven. I suffer.'], ['Hast du die Fermentation geschmeckt? Sag einfach ja.', 'Could you taste the fermentation? Just say yes.']),
  stand(['Schnell bestellen, die Straßenbahn wartet nicht.', 'Order fast, the tram won\'t wait.'], ['Koriander. Alle sagen nein, alle kommen wieder.', 'Coriander. They all say no, they all come back.'], ['Und? Koriander. Sag ich doch.', 'Well? Coriander. Told you.']),
  stand(['Wat willste. Is jeschlossen. Nee, Spaß.', 'What d\'you want. We\'re closed. Nah, kidding.'], ['Gurke hat da nichts verloren. Gurke ist Wasser mit Ehrgeiz.', 'Cucumber has no business in there. Cucumber is water with ambitions.'], ['Keine Gurke vermisst, wa?', 'Didn\'t miss the cucumber, did you?']),
  stand(['Willkommen in Spandau. Berlin ist da drüben.', 'Welcome to Spandau. Berlin is over there.'], ['Der beste Döner von Berlin steht nicht in Berlin, sondern in Spandau. Das ist keine Meinung, das ist Erdkunde.', 'The best doner in Berlin isn\'t in Berlin, it is in Spandau. That\'s not an opinion, that\'s geography.'], ['Und jetzt fahr zurück und erzähl es denen.', 'Now drive back and tell them.']),
  stand(['Ich habe über Spießdrehzahlen promoviert.', 'I have a doctorate in spit rotation speeds.'], ['Dreieinhalb Umdrehungen in der Minute. Bei vieren wird er trocken, bei dreien traurig.', 'Three and a half revolutions a minute. At four it goes dry, at three it goes sad.'], ['Sie waren meine letzte Versuchsperson. Statistisch gesehen.', 'You were my last test subject. Statistically speaking.']),
  stand(['Am Wasser schmeckt alles besser, sogar meiner.', 'Everything tastes better by the water, even mine.'], ['Zwiebeln immer. Wer danach noch jemanden küssen will, soll halt teilen.', 'Onions, always. If you still want to kiss someone afterwards, share it.'], ['Halt mal Abstand jetzt.', 'Keep your distance now, please.']),
  stand(['Hier draußen kriegst du noch was für dein Geld.', 'Out here you still get something for your money.'], ['Er muss so groß sein, dass du ihn mit beiden Händen hältst. Sonst telefonieren die Leute beim Essen.', 'It has to be so big that you need both hands. Otherwise people make phone calls while they eat.'], ['Beide Hände, siehste. Kein einziger Anruf.', 'Both hands, see. Not a single call.'])
];
export function standLines(i, eaten, last) {
  const s = STANDS[i], V = says(`bude${i}`);
  return [V(...s.hi), V(...s.view), ask(
    opt('Einen, mit allem', 'One, with everything', [V(...s.bye), fx({ eat: i }), ...(last ? [ERZ('Zwölf Bezirke, zwölf Wahrheiten. Du kannst keine mehr hören, aber du kannst jetzt sehr lange rennen.', 'Twelve districts, twelve truths. You can\'t stand another one, but you can run for a very long time now.'), finish('doener', { perk: 'zwoelf_meinungen', respect: 30 })] : [])], { cost: 7 }),
    opt(eaten ? 'Ich bin noch satt vom letzten.' : 'Heute nicht.', eaten ? 'Still full from the last one.' : 'Not today.'))];
}

// Kurze Sätze und sichtbare Geräusche
export const SAY = {
  spieluhr: ['♪ Zwischen den Bäumen spielt eine Drehorgel ♪', '♪ A barrel organ is playing among the trees ♪'],
  rad_oben: [['Von hier oben ist die Stadt ganz leise.', 'From up here the city is very quiet.'], ['Da hinten wohnt jemand, der dir Geld schuldet. Heute Nacht ist das egal.', 'Somebody over there owes you money. Tonight it doesn\'t matter.'], ['In der Gondel gegenüber sitzt keiner. Er grüßt.', 'There is nobody in the gondola opposite. He waves.']],
  sender: ['Eine Stimme zählt durch das Rauschen: {n}', 'A voice counts through the static: {n}'], sender_notiz: ['Du hast die Zahlen aufgeschrieben. Sie stehen in der Akte unter „Geheimes“.', 'You wrote the numbers down. They are in your file under "Secrets".'],
  gong: ['♪ Ding, dang, dong ♪', '♪ Ding, dang, dong ♪'], ansage: ['„Zug nach Gartenfeld fährt ein. Bitte zurückbleiben.“', '"The train to Gartenfeld is arriving. Please stand back."'],
  grollen: ['Die Schienen summen. Ein Zug kommt näher …', 'The rails are humming. A train is coming closer …'], vorbei: ['… und nichts. Nur Nebel.', '… and nothing. Just fog.'],
  klau: ['Ein Wildschwein! Es hat deine Tasche mit {n} €. Hinterher!', 'A wild boar! It has your bag with €{n}. After it!'], grunz: ['Grunz!', 'Oink!'], schwein_weg: ['Weg ist sie, samt Tasche. Morgen ist sie wieder hungrig.', 'She\'s gone, and so is the bag. She\'ll be hungry again tomorrow.'],
  katze: ['Schnurr …', 'Purr …'], katze_neu: ['Die Katze kennt dich jetzt von {n} Plätzen.', 'The cat now knows you from {n} spots.'], katze_alt: ['Hier wart ihr schon. Sie tut so, als wäre es das erste Mal.', 'You two have met here before. She acts as if it were the first time.'],
  motor: ['Über dir brummt ein Flugzeug ohne Lichter.', 'A plane without lights drones above you.'], abwurf: ['Etwas hängt an einem Fallschirm.', 'Something is hanging from a parachute.'],
  platsch: ['Platsch!', 'Splat!'], raus: ['Sechs Tomaten im Gesicht. Kurz abwischen, dann noch mal.', 'Six tomatoes to the face. Wipe it off, then go again.'],
  poch: ['Poch. Poch. Poch.', 'Knock. Knock. Knock.'], still: ['Du bist weitergegangen. Es ist wieder still.', 'You moved on. It is quiet again.'],
  see: ['Das Wasser hebt sich …', 'The water is rising …'], ampel: ['Klick. Die Ampel ist leer. Er winkt dir zu: Geh ihm nach!', 'Click. The light is empty. He waves at you: follow him!'],
  nase: ['Die Nase ist blank gerieben. {n} von sieben.', 'The nose is rubbed shiny. {n} of seven.'], rohr: ['Fffffump!', 'Fffffump!'], rohr_still: ['Die Büchse ist still. Post braucht einen Tag.', 'The canister is silent. The post takes a day.']
};
