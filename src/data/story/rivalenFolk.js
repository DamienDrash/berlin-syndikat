// Die Anführer in ihrem Revier: wer sie anspricht, startet das nächste Kapitel oder hört, wie sie gerade zu einem stehen.
import { flag, any } from './dsl.js';

const R = (key, id, at, von, bis, vor, nach) => {
  const F = `riv_${key}`;
  return {
    who: `r_${key}`, arc: `rivale_${key}`, if: any({ alive: id }, flag(F, 'eingebunden')), spots: [{ at, hours: [von, bis] }],
    lines: [...vor.map((t) => ({ t })), { t: nach[0], if: flag(F, 'besiegt') }, { t: nach[1], if: flag(F, 'bund') }, { t: nach[2], if: flag(F, 'eingebunden') }]
  };
};

export const RIVALEN_FOLK = [
  R('tariq', 'al_mansoor', 'karl_marx_str', 11, 23, [['Hast du gegessen? Nein? Dann reden wir nicht.', 'Have you eaten? No? Then we\'re not talking.'], ['Zwei Hochzeiten heute, eine Beerdigung. Die Beerdigung wird lustiger.', 'Two weddings today, one funeral. The funeral will be more fun.']],
    [['Ich gehe hier nur noch spazieren. Meine Beine wissen das noch nicht.', 'I only come here for a stroll these days. My legs haven\'t been told.'], ['Seite einundneunzig, wie geht es dir?', 'Page ninety-one, how are you?'], ['Der Saal ist voll, Chef. Sami hat das Wort Chef vorgeschlagen.', 'The hall\'s full, boss. Sami suggested the word boss.']]),
  R('kemal', 'so36_erben', 'kotti', 14, 22, [['Beine hoch beim Laufen! … Reflex. Entschuldige.', 'Pick your feet up! … Reflex. Sorry.'], ['Drei Trainingseinheiten die Woche. Du siehst aus wie keine.', 'Three practices a week. You look like none.']],
    [['Neuer Platz, alter Rasen. Der Kleine hält immer noch alles.', 'New pitch, old turf. The little one still saves everything.'], ['Du bist mit Trikotwaschen dran. Vierzig Grad!', 'It\'s your turn to wash the kit. Forty degrees!'], ['Der Rasen kommt am Dienstag. Echt! Ich hab ihn gestreichelt.', 'The turf arrives on Tuesday. Real! I stroked it.']]),
  R('rocco', 'spree_wolves', 'gesundbrunnen', 10, 20, [['Leiser.', 'Quieter.'], ['Der Bohrhammer da drüben. Seit neun. Ich führe Buch.', 'That drill over there. Since nine. I\'m keeping a log.']],
    [['Ich fahr jetzt Fahrrad. Offiziell.', 'I ride a bicycle now. Officially.'], ['Hörst du? Meine Jungs. Hörst du nicht? Eben.', 'Hear that? My lads. You don\'t? Exactly.'], ['Zwanzig Uhr eins. Überstunde. Schreib ich auf.', 'One minute past eight. Overtime. I\'m writing it down.']]),
  R('achim', 'kudamm_altmilieu', 'nollendorf', 16, 1, [['Guten Abend. Man grüßt hier noch.', 'Good evening. One still says hello here.'], ['Ihre Schuhe. Ich sage nichts. Aber ich denke es.', 'Your shoes. I shall say nothing. But I am thinking it.']],
    [['Ich genieße den Ruhestand. Er ist entsetzlich.', 'I am enjoying retirement. It is dreadful.'], ['Achim. Sag Achim. Ich muss es selbst noch üben.', 'Achim. Call me Achim. I\'m still practising it myself.'], ['Drei Mahnungen heute. Eine habe ich gereimt.', 'Three reminders today. One of them rhymes.']]),
  R('viktor', 'ost_logistik', 'herzbergstrasse', 6, 20, [['Vierhundertzwölf Autos seit heute Morgen. Du bist kein Auto. Ich zähle dich extra.', 'Four hundred and twelve cars since this morning. You are not a car. I count you separately.'], ['Bitte nicht auf die Fuge treten.', 'Please don\'t step on the joint.']],
    [['Ich zähle jetzt Vögel. Sie halten nicht still.', 'I count birds now. They won\'t keep still.'], ['Option zwei läuft nach Plan. Elf Prozent wären stolz.', 'Option two is on schedule. The eleven per cent would be proud.'], ['Freitag geht ein Paket raus. Willst du mitfahren?', 'A parcel goes out on Friday. Do you want to come along?']]),
  R('marek', 'havel_bruderschaft', 'spandau', 7, 19, [['Hm.', 'Hm.'], ['Wind dreht.', 'Wind\'s turning.']],
    [['Bald leg ich ab.', 'I sail soon.'], ['Tee?', 'Tea?'], ['Läuft.', 'All good.']]),
  R('helena', 'nordost_holding', 'kollwitzplatz', 8, 18, [['Ich bin gerade zwischen zwei Terminen. Das ist ein Ort, kein Zustand.', 'I\'m between two meetings. That\'s a place, not a state.'], ['Schön, dich zu sehen. Das ist eine Beobachtung, keine Bewertung.', 'Good to see you. That\'s an observation, not a judgement.']],
    [['Ich mache jetzt Beratung. Für Leute, die loslassen wollen.', 'I do consulting now. For people who want to let go.'], ['Unsere Partnerschaft fühlt sich gesund an. Trink mehr Wasser.', 'Our partnership feels healthy. Drink more water.'], ['Frau Albrecht möchte einen Balkon. Ich habe Ja gesagt, bevor ich gerechnet habe.', 'Frau Albrecht wants a balcony. I said yes before doing the sums.']]),
  R('kahlert', 'city_west', 'savignyplatz', 17, 23, [['Sie stehen in meinem Licht. Es ist gemietet.', 'You are standing in my light. It is rented.'], ['Ich bin nicht hier. Fragen Sie meine Fahrerin.', 'I am not here. Ask my chauffeur.']],
    [['Auf einer Parkbank war ich noch nie. Sie ist erstaunlich.', 'I had never sat on a park bench. It is astonishing.'], ['Gleich hoch, sagten Sie. Ich habe nachgemessen.', 'Same height, you said. I measured.'], ['Ich habe heute jemandem die Tür aufgehalten. Man gewöhnt sich daran.', 'I held a door for someone today. One gets used to it.']])
];
