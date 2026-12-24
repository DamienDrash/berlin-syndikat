// Die 24 Aufkleber der erfundenen Künstlerin „Spatz“: zusammen eine Geschichte und ein Bild (6 mal 4 Felder zu je 8 mal 8 Punkten).
export const SPATZ = [
  ['Für Motte, falls du mal wieder in der Stadt bist.', 'For Motte, in case you are ever back in town.'],
  ['Weißt du noch, das Dach? Wir haben den Schlüssel nie zurückgegeben.', 'Remember the roof? We never gave the key back.'],
  ['Du hattest die Limo, ich die Stifte. Beides war geklaut.', 'You had the pop, I had the pens. Both were stolen.'],
  ['Du hast gesagt: Von hier oben sieht keiner arm aus.', 'You said: from up here nobody looks poor.'],
  ['Der Spatz kam jeden Abend. Frech wie du, dünn wie ich.', 'The sparrow came every evening. Cheeky as you, skinny as me.'],
  ['Wir haben ihm Brot gegeben und er uns einen Namen.', 'We gave him bread and he gave us a name.'],
  ['Dann kam der Brief. Drei Seiten, und auf keiner stand Entschuldigung.', 'Then the letter came. Three pages, and not one of them said sorry.'],
  ['Deine Mutter hat die Lampen eingepackt und die Birnen dagelassen.', 'Your mum packed the lamps and left the bulbs behind.'],
  ['Du hast nicht gewinkt. Ich auch nicht. Zwei Sturköpfe, ein Umzugswagen.', 'You did not wave. Neither did I. Two stubborn heads, one removal van.'],
  ['Ich habe dir geschrieben. An die alte Adresse, ich Esel.', 'I wrote to you. To the old address, silly me.'],
  ['Also schreibe ich jetzt an die ganze Stadt.', 'So now I am writing to the whole city.'],
  ['Jemand hat den ersten Aufkleber abgekratzt. Ich habe zwei neue geklebt.', 'Somebody scraped off the first sticker. I put up two new ones.'],
  ['Hier hast du dir den Arm gebrochen und behauptet, es war ein Hund.', 'This is where you broke your arm and claimed it was a dog.'],
  ['Hier gab es Eis für fünfzig Pfennig und Ärger umsonst.', 'Ice cream was fifty pfennigs here, and trouble was free.'],
  ['Hier hast du zum ersten Mal gelogen, um mich zu retten.', 'This is where you first told a lie to save me.'],
  ['Hier habe ich zum ersten Mal gemerkt, dass du es warst.', 'This is where I first realised it had been you.'],
  ['Auf unserem Dach steht jetzt eine Sauna. Für Leute mit Termin.', 'There is a sauna on our roof now. For people with appointments.'],
  ['Ich war trotzdem oben. Der Schlüssel passt noch.', 'I went up anyway. The key still fits.'],
  ['Der Spatz war auch da. Oder sein Enkel. Er tat, als kennt er mich.', 'The sparrow was there too. Or his grandson. He acted as if he knew me.'],
  ['Ich bin nicht mehr böse. Ich wollte nur, dass du das weißt.', 'I am not angry any more. I just wanted you to know.'],
  ['Falls du das hier liest und nicht Motte bist: Ruf jemanden an.', 'If you are reading this and you are not Motte: call someone.'],
  ['Falls du Motte bist: Es sind vierundzwanzig. Du warst nie gut im Zählen.', 'If you are Motte: there are twenty-four. You never were any good at counting.'],
  ['Freitags bin ich oben. Ich bringe die Limo mit, diesmal bezahlt.', 'I am up there on Fridays. I will bring the pop, paid for this time.'],
  ['Gestern lag ein Stück Brot auf dem Dach. Ich war es nicht.', 'Yesterday there was a piece of bread on the roof. It was not me.']
];

export const PIC_W = 48, PIC_H = 32, TILE = 8, COLS = 6;

// Zwei Kinder auf dem Dach, Abendhimmel, ein großer Spatz auf der Antenne
function paint() {
  const px = Array.from({ length: PIC_H }, (_, y) => Array(PIC_W).fill(['#2b2a4c', '#3d3560', '#643f6b', '#96506a', '#c9695b', '#e58f50', '#f2bd48'][Math.min(6, Math.floor(y / 3.6))]));
  const dot = (x, y, c) => { if (px[y] && x >= 0 && x < PIC_W) px[y][x] = c; };
  const box = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(i, j, c); };
  const ball = (cx, cy, rx, ry, c) => { for (let j = 0; j < PIC_H; j++) for (let i = 0; i < PIC_W; i++) if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) dot(i, j, c); };
  [[3, 2], [11, 5], [20, 1], [43, 3], [38, 7], [15, 9]].forEach(([x, y]) => dot(x, y, '#fbf1d6'));
  ball(6, 7, 3.4, 3.4, '#fbf1d6'); ball(7.4, 6.2, 2.6, 2.8, '#3d3560');
  // Häuser im Gegenlicht
  [[0, 20, 7], [7, 17, 5], [12, 21, 8], [38, 18, 5], [43, 21, 5]].forEach(([x, y, w]) => { box(x, y, w, 12, '#40294a'); for (let i = x + 1; i < x + w - 1; i += 2) for (let j = y + 2; j < 25; j += 3) if ((i * 7 + j) % 3) dot(i, j, '#f2bd48'); });
  // Dach mit Schornstein und Antenne
  box(0, 26, PIC_W, 6, '#984231'); for (let x = 0; x < PIC_W; x += 4) { box(x, 27, 1, 2, '#6f2c24'); box(x + 2, 30, 1, 2, '#6f2c24'); } box(0, 26, PIC_W, 1, '#c9695b');
  box(1, 22, 5, 5, '#763125'); box(0, 21, 7, 1, '#c9a871');
  box(31, 17, 1, 10, '#1f1410'); box(26, 19, 11, 1, '#1f1410');
  // Spatz
  ball(31, 11, 7, 5.6, '#8a5a34'); ball(29.5, 13, 5, 3.8, '#e6d6b2'); ball(26, 7, 4.2, 3.8, '#8a5a34'); ball(25, 8.6, 2.8, 2, '#f0deb6'); box(23, 4, 6, 1, '#6b4128');
  box(20, 7, 2, 2, '#2a1c14'); dot(19, 7, '#2a1c14'); box(24, 6, 2, 2, '#1f1410'); dot(24, 6, '#fbf1d6'); box(24, 10, 3, 2, '#2a1c14');
  for (let i = 0; i < 8; i++) box(33 + i, 9 + Math.floor(i / 2), 1, 4 - Math.floor(i / 3), i % 3 ? '#6b4128' : '#e6d6b2'); box(38, 12, 5, 2, '#54301e');
  box(29, 16, 1, 3, '#2a1c14'); box(32, 16, 1, 3, '#2a1c14');
  // Motte und Spatz, Rücken an Rücken mit Limo
  [[13, '#c2352a', '#1f1410'], [18, '#3a659a', '#d9922c']].forEach(([x, top, hair]) => { box(x, 22, 4, 5, top); box(x, 19, 4, 3, '#d8a074'); box(x, 18, 4, 2, hair); box(x, 27, 2, 2, '#2b2a4c'); box(x + 2, 27, 2, 2, '#2b2a4c'); });
  box(11, 24, 1, 3, '#f2bd48'); box(23, 24, 1, 3, '#7f9244');
  return px;
}

export const PICTURE = paint();
// Farbpunkte eines Aufklebers, zeilenweise
export const stickerPixels = (i) => { const ox = (i % COLS) * TILE, oy = Math.floor(i / COLS) * TILE; return Array.from({ length: TILE }, (_, y) => PICTURE[oy + y].slice(ox, ox + TILE)); };
