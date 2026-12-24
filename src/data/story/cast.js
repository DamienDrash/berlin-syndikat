// Figuren der Geschichten: Name, Aussehen in der Welt (look) und Porträt (face). Alle Personen sind erfunden.
// look.style: [Kopf, Oberteil, Gepäck], siehe engine/iso/figureStyle.js; face: siehe ui/portrait.js
import { HEAD as K, WEAR as O, CARRY as G } from '../../engine/iso/figureStyle.js';

const fig = (de, en, skin, hair, top, pants, style, face = {}, extra = {}) => ({
  name: [de, en],
  look: { skin, hair, top, pants, shoes: '#1f1410', accent: face.accent || top, style },
  face: { skin, hair, shirt: top, beard: false, shades: false, scar: false, ...face },
  ...extra
});
const same = (n) => [n, n];
const f = (n, ...rest) => fig(...same(n), ...rest);

export const CAST = {
  // Die neun Kontakte
  hassan: f('Hassan', '#c68e5f', '#3b3a3a', '#6b7f3c', '#4b4238', [K.KURZ, O.SHIRT, G.NICHTS], { hairStyle: 'kurz', beard: true, bg: '#f0c4a8' }),
  mehmet: f('Mehmet', '#d0a070', '#8a8a8a', '#7a4a24', '#2f3a4f', [K.KAPPE, O.JACKE, G.NICHTS], { hairStyle: 'kappe', beard: true, bg: '#f3d9a4' }),
  dragan: f('Dragan', '#e0b08a', '#8a8a8a', '#3a659a', '#2c4650', [K.GLATZE, O.STREIFEN, G.NICHTS], { hairStyle: 'glatze', beard: true, brille: true, bg: '#bfdbe6', accent: '#c2352a' }),
  kalle: f('Kalle', '#e8b996', '#d6b370', '#16181c', '#26292e', [K.KURZ, O.JACKE, G.NICHTS], { hairStyle: 'kurz', scar: true, bg: '#e2cbe6' }),
  lena: f('Lena', '#eab98b', '#9b3b23', '#d79a2c', '#3f3f46', [K.DUTT, O.MANTEL, G.TASCHE], { hairStyle: 'lang', female: true, bg: '#d7e7b5' }),
  lena_stimme: f('Lena', '#4a3c34', '#2a211c', '#332a25', '#332a25', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'lang', female: true, bg: '#b8ab94' }),   // nur am Telefon
  ivo: f('Ivo', '#dcb18c', '#6b6b6b', '#56603a', '#3b3f2c', [K.MUETZE, O.JACKE, G.NICHTS], { hairStyle: 'kurz', beard: true, alt: true, bg: '#d9d2bd' }),
  sommerfeld: f('Dr. Sommerfeld', '#f1d1b5', '#8a8a8a', '#2f3a4f', '#22283a', [K.KURZ, O.MANTEL, G.TASCHE], { hairStyle: 'kurz', brille: true, alt: true, bg: '#bfdbe6' }),
  aziz: fig('Onkel Aziz', 'Uncle Aziz', '#c08a5a', '#d8d4ca', '#5c3822', '#3b2f26', [K.MUETZE, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', beard: true, alt: true, bg: '#f3d9a4' }),
  overbeck: f('KHK Overbeck', '#eac09a', '#6b4f2a', '#7a7a7a', '#3f3f46', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', shades: false, alt: true, bg: '#d9d2bd' }),

  // „Anschreiben“
  frau_kowalke: f('Frau Kowalke', '#f1d1b5', '#d8d4ca', '#6f5aa8', '#57534e', [K.DUTT, O.ROCK, G.TASCHE], { hairStyle: 'lang', female: true, brille: true, alt: true }),
  yusuf: f('Yusuf', '#b77a4c', '#1c1410', '#3f8f86', '#22324a', [K.KURZ, O.KAPUZE, G.RUCKSACK], { hairStyle: 'locken' }),
  herr_brandt: f('Herr Brandt', '#e8b996', '#8a8a8a', '#57534e', '#3f3f46', [K.GLATZE, O.JACKE, G.TUETE], { hairStyle: 'glatze', alt: true, beard: true }),
  moewes: f('Möwes', '#e0b08a', '#3b2a1a', '#d6d3d1', '#1f2937', [K.KURZ, O.MANTEL, G.TASCHE], { hairStyle: 'kurz', scar: false, brille: true, bg: '#d9d2bd' }),
  dieb: fig('Der Junge mit dem Heft', 'The boy with the ledger', '#d79c6a', '#2b1d14', '#b8473a', '#1f2937', [K.KAPPE, O.KAPUZE, G.RUCKSACK], { hairStyle: 'kappe' }),

  // „Wagen 47“
  fahrgast_gisela: f('Gisela', '#f1d1b5', '#d6b370', '#be123c', '#111111', [K.LANG, O.MANTEL, G.TASCHE], { hairStyle: 'lang', female: true, alt: true }),
  fahrgast_noah: f('Noah', '#8d5a36', '#1c1410', '#d79a2c', '#22324a', [K.KURZ, O.SHIRT, G.RUCKSACK], { hairStyle: 'locken' }),
  fahrgast_wenzel: f('Wenzel', '#eab98b', '#8a8a8a', '#3b3f2c', '#3f3f46', [K.MUETZE, O.JACKE, G.NICHTS], { hairStyle: 'kurz', beard: true, alt: true }),
  bruder: fig('Kemal', 'Kemal', '#d0a070', '#4a4a4a', '#3f8f86', '#4b4238', [K.KURZ, O.STREIFEN, G.NICHTS], { hairStyle: 'kurz', beard: true, bg: '#bfdbe6', accent: '#f3f4f6' }),
  ilse: f('Ilse', '#eab98b', '#7a4a24', '#4c7fb8', '#57534e', [K.DUTT, O.SHIRT, G.NICHTS], { hairStyle: 'lang', female: true }),
  garagenwart: fig('Der Garagenwart', 'The garage keeper', '#e0b08a', '#8a8a8a', '#57534e', '#3f3f46', [K.KAPPE, O.JACKE, G.NICHTS], { hairStyle: 'kappe', beard: true }),

  // „Der Letzte seiner Art“
  roswitha: f('Roswitha', '#eac09a', '#b5442c', '#4b5320', '#3f3f46', [K.KURZ, O.JACKE, G.NICHTS], { hairStyle: 'kurz', female: true }),
  von_thal: f('Herr von Thal', '#f1d1b5', '#8a8a8a', '#14532d', '#d6d3d1', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', brille: true, alt: true }),
  pfeil: f('Conny Pfeil', '#d79c6a', '#d6b370', '#be123c', '#111111', [K.LANG, O.STREIFEN, G.NICHTS], { hairStyle: 'lang', female: true, accent: '#f3f4f6' }),
  kaeuferin: f('Frau Aumann', '#eab98b', '#141210', '#1c1c24', '#1c1c24', [K.DUTT, O.MANTEL, G.TASCHE], { hairStyle: 'lang', female: true }),

  // „Letzte Runde“
  deniz: f('Deniz', '#c68e5f', '#141210', '#b8473a', '#111111', [K.KURZ, O.SHIRT, G.NICHTS], { hairStyle: 'kurz', scar: true }),
  olga: f('Olga', '#f1d1b5', '#d6b370', '#1e3a8a', '#1f2937', [K.DUTT, O.SHIRT, G.NICHTS], { hairStyle: 'lang', female: true }),
  fiete: f('Fiete', '#eab98b', '#b5442c', '#0f766e', '#3f3f46', [K.KURZ, O.SHIRT, G.NICHTS], { hairStyle: 'kurz' }),
  samir: f('Samir', '#a8714a', '#141210', '#facc15', '#22324a', [K.KURZ, O.KAPUZE, G.NICHTS], { hairStyle: 'locken' }),
  rosi: f('Rosi', '#8d5524', '#8a8a8a', '#6b21a8', '#3f3f46', [K.GLATZE, O.SHIRT, G.NICHTS], { hairStyle: 'kurz', female: true, alt: true }),
  gast_a: fig('Gast mit Sektflasche', 'Guest with a bottle', '#f1d1b5', '#a67c52', '#f3f4f6', '#111111', [K.KURZ, O.SHIRT, G.TUETE], { hairStyle: 'kurz' }),
  gast_b: fig('Frau im Regenmantel', 'Woman in a raincoat', '#c68e5f', '#141210', '#facc15', '#1f2937', [K.LANG, O.MANTEL, G.NICHTS], { hairStyle: 'lang', female: true }),
  gast_c: fig('Zwei Leute in Schwarz', 'Two people in black', '#eab98b', '#141210', '#111111', '#111111', [K.KURZ, O.KAPUZE, G.RUCKSACK], { hairStyle: 'kurz' }),
  gast_d: fig('Mann ohne Jacke', 'Man without a coat', '#e0b08a', '#6b4f2a', '#525252', '#3f3f46', [K.GLATZE, O.SHIRT, G.NICHTS], { hairStyle: 'glatze' }),
  makler: f('Herr Tilsner', '#f1d1b5', '#6b4f2a', '#4c7fb8', '#1f2937', [K.KURZ, O.MANTEL, G.TASCHE], { hairStyle: 'kurz', brille: true }),

  // „Doppelte Buchführung“
  kaffeefrau: fig('Frau mit dem Kaffeerad', 'Woman with the coffee bike', '#eab98b', '#9b3b23', '#d79a2c', '#3f3f46', [K.DUTT, O.MANTEL, G.TASCHE], { hairStyle: 'lang', female: true, bg: '#d7e7b5' }),
  bote: fig('Der Bote', 'The courier', '#b77a4c', '#141210', '#16a34a', '#26292e', [K.KAPPE, O.KAPUZE, G.RUCKSACK], { hairStyle: 'kappe' }),
  quast: f('Quast', '#e0b08a', '#4a2f1c', '#3b3f2c', '#26292e', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', scar: true }),
  sanitaeterin: f('Maren', '#f1d1b5', '#6b4f2a', '#ef4444', '#1f2937', [K.DUTT, O.STREIFEN, G.TASCHE], { hairStyle: 'lang', female: true, accent: '#f3f4f6' }),

  // „Zählappell“
  kaeufer_hintz: f('Hintz', '#e8b996', '#8a8a8a', '#78350f', '#3f3f46', [K.KAPPE, O.JACKE, G.NICHTS], { hairStyle: 'kappe', alt: true }),
  kaeufer_marlies: f('Marlies', '#f1d1b5', '#d6b370', '#7f1d1d', '#1f2937', [K.LANG, O.JACKE, G.TASCHE], { hairStyle: 'lang', female: true }),
  kaeufer_bruno: f('Bruno', '#c68e5f', '#141210', '#525252', '#111111', [K.GLATZE, O.JACKE, G.NICHTS], { hairStyle: 'glatze', beard: true }),
  timo: f('Timo', '#eab98b', '#4a2f1c', '#3a659a', '#3f3f46', [K.KURZ, O.KAPUZE, G.RUCKSACK], { hairStyle: 'locken' }),

  // „Mandantengeheimnis“
  waechter: fig('Der Nachtwächter', 'The night watchman', '#e0b08a', '#8a8a8a', '#1e3a5f', '#111827', [K.KAPPE, O.STREIFEN, G.NICHTS], { hairStyle: 'kappe', accent: '#facc15' }),
  ruediger: f('Rüdiger Kahl', '#e8c19c', '#8a8a8a', '#57534e', '#3f3f46', [K.GLATZE, O.MANTEL, G.NICHTS], { hairStyle: 'glatze', beard: true, alt: true }),

  // „Der letzte Friede“
  leyla: f('Leyla', '#c68e5f', '#2b1d14', '#0f766e', '#1f2937', [K.LANG, O.JACKE, G.NICHTS], { hairStyle: 'lang', female: true }),
  borchert: f('Borchert', '#f1d1b5', '#d6b370', '#1c1c24', '#3f3f46', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', scar: true }),
  madame_vu: f('Madame Vu', '#e8c19c', '#1c1c24', '#6b21a8', '#1c1c24', [K.DUTT, O.ROCK, G.TASCHE], { hairStyle: 'lang', female: true, alt: true }),
  kostja: f('Kostja', '#eab98b', '#4a4a4a', '#7f1d1d', '#26292e', [K.GLATZE, O.JACKE, G.NICHTS], { hairStyle: 'glatze', beard: true }),
  wirt: fig('Nabil, der Wirt', 'Nabil, the landlord', '#b77a4c', '#1c1410', '#f3f4f6', '#1f2937', [K.KURZ, O.SHIRT, G.NICHTS], { hairStyle: 'kurz' }),

  // „Zwei Akten“
  kollegin: f('KK Reimann', '#eab98b', '#141210', '#1e3a5f', '#1f2937', [K.DUTT, O.JACKE, G.NICHTS], { hairStyle: 'lang', female: true }),
  gaertner: f('Laubenpieper Horst', '#e8b996', '#d8d4ca', '#56603a', '#57534e', [K.MUETZE, O.SHIRT, G.NICHTS], { hairStyle: 'kurz', beard: true, alt: true }),

  // Große Coups und Finale
  nele: f('Nele', '#e0b08a', '#984231', '#3f5829', '#26292e', [K.DUTT, O.KAPUZE, G.RUCKSACK], { hairStyle: 'lang', female: true }),
  wieland: f('Herr Wieland', '#eab98b', '#d8d4ca', '#5c6b7a', '#4b4238', [K.GLATZE, O.JACKE, G.NICHTS], { hairStyle: 'glatze', brille: true, alt: true }),

  // Die acht Rivalen und ihre Leute
  r_tariq: f('Tariq Al-Mansoor', '#c08a5a', '#4a4a4a', '#5a2f22', '#2b2320', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', beard: true, alt: true, bg: '#f3c98f', accent: '#ff6b35' }),
  r_kemal: f('Kemal „Kotti“ Yilmaz', '#c68e5f', '#1c1410', '#b3262e', '#1f2937', [K.KAPPE, O.STREIFEN, G.NICHTS], { hairStyle: 'kappe', beard: true, bg: '#f0b9b0', accent: '#fbf1d6' }),
  r_rocco: f('Rocco Brenner', '#e0b08a', '#8a8a8a', '#1c1c24', '#26292e', [K.LANG, O.JACKE, G.NICHTS], { hairStyle: 'lang', beard: true, scar: true, bg: '#b9d3ee', accent: '#4895ef' }),
  r_achim: f('Achim Kröger', '#f1d1b5', '#d8d4ca', '#6b1f45', '#3f3f46', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', brille: true, alt: true, bg: '#f3c6da', accent: '#f72585' }),
  r_viktor: f('Viktor Morozov', '#eab98b', '#6b6b6b', '#1f6f7a', '#2c4650', [K.GLATZE, O.JACKE, G.TASCHE], { hairStyle: 'glatze', brille: true, bg: '#b5e3ee', accent: '#00bbf9' }),
  r_marek: f('Marek Kowalski', '#d79c6a', '#d6b370', '#2f5673', '#26292e', [K.MUETZE, O.JACKE, G.NICHTS], { hairStyle: 'kurz', beard: true, bg: '#c4e6f2', accent: '#4cc9f0' }),
  r_helena: f('Helena Lindner', '#f1d1b5', '#d6b370', '#0f766e', '#e6d6b2', [K.LANG, O.MANTEL, G.TASCHE], { hairStyle: 'lang', female: true, bg: '#bdeedd', accent: '#06d6a0' }),
  r_kahlert: f('Dr. Viktor Kahlert', '#e8c19c', '#a8a8a8', '#26292e', '#16181c', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', alt: true, bg: '#f4e2a0', accent: '#f4c430' }),
  r_fahrerin: fig('Die Fahrerin', 'The chauffeur', '#b77a4c', '#141210', '#1f2937', '#111827', [K.KAPPE, O.JACKE, G.NICHTS], { hairStyle: 'kappe', female: true, accent: '#f4c430' }),
  r_torwart: fig('Der Torwart', 'The goalkeeper', '#c68e5f', '#2b1d14', '#7f9244', '#26292e', [K.KURZ, O.STREIFEN, G.NICHTS], { hairStyle: 'locken' }),
  r_schiri: fig('Der Schiedsrichter', 'The referee', '#e8b996', '#6b4f2a', '#1c1c24', '#1c1c24', [K.KURZ, O.SHIRT, G.NICHTS], { hairStyle: 'kurz', accent: '#facc15' }),
  r_knatterer: fig('Der Knatterer', 'The noisy driver', '#eab98b', '#4a2f1c', '#d9922c', '#26292e', [K.KURZ, O.JACKE, G.NICHTS], { hairStyle: 'kurz' }),
  r_bootsdieb: fig('Der Bootsdieb', 'The boat thief', '#eac09a', '#9b3b23', '#56603a', '#3f3f46', [K.KURZ, O.KAPUZE, G.RUCKSACK], { hairStyle: 'locken' }),
  tee_moabit: fig('Der Mann vom Kiosk', 'The man from the kiosk', '#b77a4c', '#d8d4ca', '#5e958c', '#3f3f46', [K.GLATZE, O.JACKE, G.NICHTS], { hairStyle: 'glatze', beard: true, alt: true }),
  crew: fig('Jemand aus der Crew', 'Someone from the crew', '#d79c6a', '#2b1d14', '#3b3a3a', '#1f2937', [K.KURZ, O.JACKE, G.NICHTS], { hairStyle: 'kurz' }),   // Aussehen setzt ui/crewUi.js
  r_dieb: fig('Der Dieb', 'The thief', '#d79c6a', '#141210', '#26292e', '#1f2937', [K.MUETZE, O.KAPUZE, G.RUCKSACK], { hairStyle: 'kurz' }),

  // Vorleben
  alte_kundin: f('Frau Sobek', '#f1d1b5', '#d8d4ca', '#0f766e', '#57534e', [K.DUTT, O.MANTEL, G.TASCHE], { hairStyle: 'lang', female: true, alt: true }),
  jugendfreund: f('Rico', '#d79c6a', '#2b1d14', '#525252', '#1f2937', [K.KURZ, O.KAPUZE, G.NICHTS], { hairStyle: 'kurz' }),
  trainerin: f('Biggi', '#e8b996', '#b5442c', '#b8473a', '#111111', [K.KURZ, O.STREIFEN, G.TASCHE], { hairStyle: 'kurz', female: true }),
  kamerad: f('Feld', '#c68e5f', '#6b6b6b', '#3b3f2c', '#3b3f2c', [K.KURZ, O.JACKE, G.RUCKSACK], { hairStyle: 'kurz', scar: true }),
  schwester: f('Katja', '#eab98b', '#7a4a24', '#6f5aa8', '#3f3f46', [K.LANG, O.JACKE, G.TASCHE], { hairStyle: 'lang', female: true }),
  geprellter: f('Herr Lindow', '#f1d1b5', '#8a8a8a', '#a8553a', '#57534e', [K.KURZ, O.MANTEL, G.NICHTS], { hairStyle: 'kurz', brille: true, alt: true }),
  tuergast: f('Mandy', '#eac09a', '#d6b370', '#be123c', '#111111', [K.LANG, O.JACKE, G.NICHTS], { hairStyle: 'lang', female: true })
};

// Kontakt im Spiel → Figur
export const CONTACT_CAST = {
  kiosk_hassan: 'hassan', mehmet_taxi: 'mehmet', dragan_hehler: 'dragan', kalle_tuer: 'kalle', lena_grosshandel: 'lena',
  ivo_waffen: 'ivo', anwalt_sommer: 'sommerfeld', onkel_aziz: 'aziz', lka_maulwurf: 'overbeck'
};

// Wer die Rivalengruppen anführt
export const RIVAL_CAST = {
  al_mansoor: 'r_tariq', so36_erben: 'r_kemal', spree_wolves: 'r_rocco', kudamm_altmilieu: 'r_achim', ost_logistik: 'r_viktor', havel_bruderschaft: 'r_marek', nordost_holding: 'r_helena', city_west: 'r_kahlert'
};
