// Outfit-Kennungen der Figuren. Ohne Three.js, damit Tests und Daten sie nutzen können.
export const HEAD = { GLATZE: 0, KURZ: 1, LANG: 2, DUTT: 3, KAPPE: 4, MUETZE: 5 };
export const WEAR = { SHIRT: 0, JACKE: 10, KAPUZE: 11, MANTEL: 12, ROCK: 13, STREIFEN: 14 };
export const CARRY = { NICHTS: 0, RUCKSACK: 20, TASCHE: 21, TUETE: 22, SCHIRM: 23 };

// Outfit zu festen Looks (Spielfigur, Gegner, Auftraggeber): style gewinnt, sonst aus den Farben
export function styleFor(look) {
  if (look.style) return look.style;
  const bald = look.bald || look.hair === look.skin;
  const marked = look.accent && look.accent !== look.top;
  return [bald ? HEAD.GLATZE : HEAD.KURZ, marked ? WEAR.STREIFEN : WEAR.JACKE, CARRY.NICHTS];
}

const pick = (r, table) => {
  let x = r();
  for (const [id, p] of table) { if (x < p) return id; x -= p; }
  return table[0][0];
};

export function randomStyle(r) {
  return [
    pick(r, [[HEAD.KURZ, 0.36], [HEAD.LANG, 0.24], [HEAD.DUTT, 0.1], [HEAD.KAPPE, 0.12], [HEAD.MUETZE, 0.11], [HEAD.GLATZE, 0.07]]),
    pick(r, [[WEAR.SHIRT, 0.2], [WEAR.JACKE, 0.27], [WEAR.KAPUZE, 0.19], [WEAR.MANTEL, 0.12], [WEAR.ROCK, 0.1], [WEAR.STREIFEN, 0.12]]),
    pick(r, [[CARRY.NICHTS, 0.52], [CARRY.RUCKSACK, 0.2], [CARRY.TASCHE, 0.16], [CARRY.TUETE, 0.12]])
  ];
}
