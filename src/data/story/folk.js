// Bekannte Gesichter: wo sie zu welcher Uhrzeit stehen und was sie sagen.
// spots: erster passender Eintrag gilt; hours ist eine Pflichtangabe. greet: Zuruf im Vorbeigehen. lines: Antwort auf E.
import { flag, not, any } from './dsl.js';

const s = (at, from, to, cond) => ({ at, hours: [from, to], ...(cond ? { if: cond } : {}) });
const l = (de, en, cond) => ({ t: [de, en], ...(cond ? { if: cond } : {}) });
const NASS = { weather: ['regen', 'gewitter'] }, SCHNEE = { weather: ['schnee'] }, NEBEL = { weather: ['nebel'] };
const SPAET = { hours: [22, 5] }, FRUEH = { hours: [5, 9] };

export const FOLK = [
  {
    who: 'hassan', contact: 'kiosk_hassan',
    spots: [s('hassan_kiosk', 6, 14), s('richardplatz', 14, 16), s('hassan_kiosk', 16, 2)],
    greet: [
      l('Guten Tag. Was darf es sein?', 'Good day. What can I get you?', flag('hassan_siezt')),
      l('Na, Kavallerie?', 'All right, cavalry?', flag('hassan_heft', 'verbrannt')),
      l('Kaffee ist frisch. Also, von heute.', 'Coffee\'s fresh. Well, today\'s.')
    ],
    lines: [
      l('Zigaretten, Kaffee, Kaugummi. Alles andere hab ich vergessen.', 'Cigarettes, coffee, chewing gum. I\'ve forgotten the rest.', not(flag('hassan_siezt'))),
      l('Bei Regen verkauf ich nur Schirme und schlechte Laune.', 'When it rains I only sell umbrellas and bad moods.', NASS),
      l('Schnee! Morgen kommen wieder alle und wollen Salz. Ich hab nur Pommessalz.', 'Snow! They\'ll all be in tomorrow wanting grit. All I\'ve got is chip salt.', SCHNEE),
      l('Um die Zeit kaufen nur Leute, die nicht schlafen können oder nicht dürfen.', 'At this hour it\'s only people who can\'t sleep or aren\'t allowed to.', SPAET),
      l('Früh auf? Oder noch gar nicht im Bett?', 'Up early? Or not been to bed yet?', FRUEH),
      l('Die Leute reden über dich. Ich sag dann immer: wer?', 'People talk about you. I always say: who?', { respect: 200 }),
      l('Ihre Marke habe ich da. Wie immer.', 'I have your brand in. As always.', flag('hassan_siezt')),
      l('Frau Kowalke war da. Sie bezahlt jetzt immer passend.', 'Frau Kowalke was in. She always pays the exact money now.', flag('hassan_heft', 'verbrannt'))
    ]
  },
  {
    who: 'mehmet', contact: 'mehmet_taxi',
    spots: [s('taxizentrale', 5, 12), s('hermannplatz', 12, 14), s('taxizentrale', 14, 23), s('suedkreuz', 23, 5)],
    greet: [l('Fährst du oder stehst du?', 'You driving or just standing?')],
    lines: [
      l('Baustelle auf der Hermannstraße. Seit ich lebe.', 'Roadworks on Hermannstraße. For as long as I\'ve been alive.'),
      l('Regen ist gut fürs Geschäft und schlecht für die Bremsen.', 'Rain is good for business and bad for brakes.', NASS),
      l('Bei dem Nebel fahr ich nach Gehör.', 'In fog like this I drive by ear.', NEBEL),
      l('Nachts sagen die Leute im Taxi die Wahrheit. Tagsüber telefonieren sie.', 'At night people tell the truth in a taxi. By day they\'re on the phone.', SPAET),
      l('Im Funk fragt manchmal jemand nach Siebenundvierzig. Dann ist es kurz still.', 'Sometimes someone on the radio asks for Forty-Seven. Then it goes quiet for a bit.', { arc: 'mehmet' }),
      l('Danke, dass du es mir gesagt hast. Ich ruf ihn nicht an. Aber ich könnte.', 'Thanks for telling me. I don\'t call him. But I could.', flag('mehmet_bruder', 'wahrheit')),
      l('Ich lass abends immer noch das Licht über dem Tor an.', 'I still leave the light on over the gate at night.', flag('mehmet_bruder', 'schweigen'))
    ]
  },
  {
    who: 'dragan', contact: 'dragan_hehler',
    spots: [s('werkstatt', 8, 19), s('karl_marx_str', 19, 23)],
    greet: [l('Nicht anlehnen. Frisch lackiert.', 'Don\'t lean on that. Fresh paint.')],
    lines: [
      l('Ich frage nicht, wo er her ist. Ich frage, wer ihn so zugerichtet hat.', 'I don\'t ask where it\'s from. I ask who did that to it.'),
      l('Rost schläft nicht. Schon gar nicht bei dem Wetter.', 'Rust never sleeps. Certainly not in this weather.', NASS),
      l('Salz auf der Straße. Jeden Winter weine ich ein bisschen.', 'Salt on the roads. I cry a little every winter.', SCHNEE),
      l('Elf Stück haben sie gebaut. Elf! Andere bauen so viele am Vormittag.', 'They built eleven. Eleven! Others build that many before lunch.', not({ arc: 'dragan' })),
      l('Manchmal steh ich in der leeren Halle und hör den Motor noch.', 'Sometimes I stand in the empty garage and still hear the engine.', flag('dragan_coupe', 'verkauft')),
      l('Er läuft. Verstehst du? Er läuft.', 'She runs. You understand? She runs.', any(flag('dragan_coupe', 'behalten'), flag('dragan_coupe', 'mueggelsee')))
    ]
  },
  {
    who: 'kalle', contact: 'kalle_tuer',
    spots: [s('boxkeller', 10, 19), s('tuer_club', 21, 5)],
    greet: [l('Heute nicht. Ach, du bist es.', 'Not tonight. Oh, it\'s you.', SPAET), l('Schultern runter, Kinn runter. Guten Tag.', 'Shoulders down, chin down. Good afternoon.')],
    lines: [
      l('Zuschlagen kann jeder. Stehen bleiben ist die Kunst.', 'Anyone can throw a punch. Staying on your feet is the art.'),
      l('Die Schlange ist bei Regen kürzer und ehrlicher.', 'In the rain the queue is shorter and more honest.', NASS),
      l('Wer um drei noch diskutiert, hat um elf schon verloren.', 'Whoever\'s still arguing at three lost at eleven.', SPAET),
      l('Die Kleinen aus dem Treff nennen mich Opa Kalle. Wehe, du lachst.', 'The kids at the club call me Grandpa Kalle. Don\'t you dare laugh.', flag('kalle_keller', 'jugendtreff')),
      l('Dein Name reicht inzwischen an der Tür. Übertreib es nicht.', 'Your name is enough at the door these days. Don\'t push it.', { respect: 400 })
    ],
    if: not(flag('kalle_keller', 'kampfgrube'))
  },
  {
    // Lena, bevor man weiß, dass es Lena ist; zählt für „Doppelte Buchführung“
    who: 'kaffeefrau', count: 'lena_begegnet', if: not(flag('lena_enttarnt')),
    spots: [s('maybachufer', 8, 11), s('boxi', 11, 14), s('mauerpark', 14, 18), s('oranienplatz', 18, 21)],
    greet: [l('Kaffee? Ich hab auch Hafer.', 'Coffee? I\'ve got oat, too.')],
    lines: [
      l('Zwei fünfzig. Für dich auch zwei fünfzig.', 'Two fifty. For you, also two fifty.'),
      l('Man sieht viel, wenn alle nur auf den Kaffee gucken.', 'You see a lot when everyone\'s only looking at the coffee.'),
      l('Rechnen kann ich im Kopf. Aufschreiben tu ich nichts.', 'I do sums in my head. I don\'t write anything down.'),
      l('Bei Regen trinken die Leute mehr und reden weniger.', 'When it rains people drink more and talk less.', NASS),
      l('Wir sehen uns ja ständig. Komisch, oder?', 'We keep running into each other. Funny, that.', { flag: 'lena_begegnet', min: 2 })
    ]
  },
  {
    who: 'lena', contact: 'lena_grosshandel', if: flag('lena_enttarnt'),
    spots: [s('maybachufer', 8, 12), s('kollwitzplatz', 12, 18)],
    greet: [l('Kaffee? Jetzt weißt du ja, wer ihn macht.', 'Coffee? Well, now you know who makes it.')],
    lines: [
      l('Offiziell verkaufe ich Bohnen. Inoffiziell auch.', 'Officially I sell beans. Unofficially, also beans.'),
      l('Ich habe Maren im Krankenhaus besucht. Als Kaffeefrau.', 'I went to see Maren at the hospital. As the coffee lady.', flag('lena_ware', 'vernichtet')),
      l('Du hast Gewinn gemacht. Ich habe dir trotzdem Milch eingeschenkt. Bild dir nichts ein.', 'You made a profit. I still poured you milk. Don\'t read anything into it.', flag('lena_ware', 'untergeschoben'))
    ]
  },
  {
    who: 'ivo', contact: 'ivo_waffen', if: { tier: 2 },
    spots: [s('ivo_stand', 9, 18), s('marzahn', 18, 21)],
    greet: [l('Hände, wo ich sie sehe. War ein Witz. Halb.', 'Hands where I can see them. Joke. Half of one.')],
    lines: [
      l('Hundertvierundsechzig. So viele habe ich verkauft. Ich zähle jeden Abend.', 'A hundred and sixty-four. That\'s how many I\'ve sold. I count every night.', not({ arc: 'ivo' })),
      l('Ich zähle jetzt Schafe. Es sind weniger, als man denkt.', 'I count sheep now. There are fewer than you\'d think.', flag('ivo_kisten', 'aufgeloest')),
      l('Sie zählen jetzt. Ich hoffe, Sie verzählen sich nicht.', 'You do the counting now. I hope you don\'t lose count.', flag('ivo_kisten', 'uebernommen')),
      l('Kalte Finger, ruhige Hand. Alter Unsinn, stimmt trotzdem.', 'Cold fingers, steady hand. Old nonsense, still true.', SCHNEE)
    ]
  },
  {
    who: 'sommerfeld', contact: 'anwalt_sommer', if: [{ tier: 3 }, not(flag('sommer_akte', 'aufgerollt'))],
    spots: [s('landgericht', 9, 13), s('kanzlei', 13, 19), s('savignyplatz', 19, 22)],
    greet: [l('Sagen Sie nichts. Gewohnheit.', 'Don\'t say anything. Habit.')],
    lines: [
      l('Mein Rat ist teuer. Mein Schweigen ist teurer.', 'My advice is expensive. My silence costs more.'),
      l('Das Gericht heizt wieder nicht. Gerechtigkeit bei vierzehn Grad.', 'The court\'s not heating again. Justice at fourteen degrees.', SCHNEE),
      l('Ich habe gut geschlafen. Das ist das Schlimme.', 'I slept well. That\'s the worst of it.', flag('sommer_akte', 'verschwunden'))
    ]
  },
  {
    who: 'aziz', contact: 'onkel_aziz', if: { tier: 3 },
    spots: [s('aziz_lokal', 11, 16), s('oranienplatz', 16, 19), s('aziz_lokal', 19, 23)],
    greet: [l('Setz dich. Der Tee ist noch heiß.', 'Sit down. The tea\'s still hot.')],
    lines: [
      l('Früher war hier ein Kino. Oder war das in der anderen Straße?', 'There used to be a cinema here. Or was that the other street?'),
      l('Wer im Regen steht, soll nicht über das Dach streiten.', 'If you\'re standing in the rain, don\'t argue about the roof.', NASS),
      l('Du hast gesagt, was du gesagt hast. Ich merke mir so etwas. Meistens.', 'You said what you said. I remember such things. Mostly.', { arc: 'aziz' }),
      l('Der Frieden steht dir. Er macht aber Falten.', 'Peace suits you. It does give you wrinkles, though.', flag('aziz_erbe', 'frieden')),
      l('Ich kenne dich. Du bist… warte. Es fällt mir gleich ein.', 'I know you. You\'re… wait. It\'ll come to me.', flag('aziz_erbe', 'bruch'))
    ]
  },
  {
    who: 'overbeck', contact: 'lka_maulwurf', if: [{ tier: 4 }, not(flag('overbeck_ende', 'fallen'))],
    spots: [s('parkhaus', 7, 9), s('treptow_laube', 17, 21)],
    greet: [l('Wir kennen uns nicht. Lächeln Sie nicht so.', 'We don\'t know each other. Stop smiling.')],
    lines: [
      l('Gehen Sie weiter. Ich warte hier auf niemanden.', 'Keep walking. I\'m not waiting for anyone here.'),
      l('Bei Nebel mag ich meinen Beruf fast.', 'In fog I almost like my job.', NEBEL),
      l('Die Tomaten kommen dieses Jahr gut. Das ist kein Code. Das sind Tomaten.', 'The tomatoes are doing well this year. That\'s not code. They\'re tomatoes.', { hours: [17, 21] })
    ]
  },
  {
    who: 'samir', if: flag('kalle_keller', 'jugendtreff'), spots: [s('boxkeller', 14, 20)],
    lines: [l('Kalle sagt, erst Hausaufgaben, dann Sandsack. Ungerecht.', 'Kalle says homework first, then the punchbag. Unfair.'), l('Ich hab gestern gewonnen! Beim Schach. Zählt auch.', 'I won yesterday! At chess. Still counts.')]
  },
  {
    who: 'bruder', if: { arc: 'mehmet' }, spots: [s('koepenick_werft', 9, 17)],
    lines: [
      l('Guten Tag. Wir kennen uns nicht, richtig? Danke.', 'Good day. We don\'t know each other, right? Thank you.', flag('mehmet_bruder', 'schweigen')),
      l('Er hat eine Karte geschickt. Nur der Funkkanal stand drauf.', 'He sent a card. Just the radio channel on it.', flag('mehmet_bruder', 'wahrheit')),
      l('Boote fahren langsamer. Das ist der Trick.', 'Boats go slower. That\'s the trick.')
    ]
  },
  {
    who: 'yusuf', if: { arc: 'hassan' }, spots: [s('reuterplatz', 10, 18)],
    lines: [l('Das Rad läuft, ich lauf, alles läuft.', 'The bike\'s running, I\'m running, it\'s all running.', flag('hassan_heft', 'verbrannt')), l('Ich überweis dir das am Freitag. Wie besprochen.', 'I\'ll transfer it on Friday. As agreed.', flag('hassan_heft', 'uebernommen'))]
  },
  {
    who: 'frau_kowalke', if: { arc: 'hassan' }, spots: [s('weserstrasse', 9, 12), s('hassan_hof', 15, 17)],
    lines: [l('Fluss in Brandenburg, vier Buchstaben. Oder. Oder?', 'German river, four letters. Oder. Or is it?', flag('hassan_heft', 'verbrannt')), l('Die Rate liegt im Briefkasten. Wie jeden Monat.', 'The instalment is in the letterbox. Same as every month.', flag('hassan_heft', 'uebernommen'))]
  },
  {
    who: 'ruediger', if: { arc: 'sommerfeld' }, spots: [s('neuer_see', 10, 16)],
    lines: [l('Ich gehe jeden Tag spazieren. Weil ich es kann.', 'I go for a walk every day. Because I can.', flag('sommer_akte', 'aufgerollt')), l('Sie schon wieder. Haben Sie die Akte wenigstens gelesen, bevor sie weg war?', 'You again. Did you at least read the file before it vanished?', flag('sommer_akte', 'verschwunden'))]
  }
];
