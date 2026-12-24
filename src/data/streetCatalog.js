import { localize } from '../i18n/index.js';
import { WEATHER_JOBS } from './weatherJobs.js';

// ---------------------------------------------------------------------------
// Straßen-Katalog: Figur, Hintergründe, Waffen, Fahrzeuge, Kontakte, Aufträge,
// Crew-Aufgaben, Polizeistufen. Alle Personen sind fiktiv.
// ---------------------------------------------------------------------------

// Eigenschaften der Spielfigur (Start 3, max. 10 bei Erstellung, max. 20 im Spiel)
export const ATTRS = [
  { id: 'kampf', name: 'Nahkampf', desc: 'Schaden mit Fäusten, Messern und Schlägern.' },
  { id: 'schiessen', name: 'Schießen', desc: 'Treffsicherheit und Schaden mit Schusswaffen.' },
  { id: 'fahren', name: 'Fahren', desc: 'Höchstgeschwindigkeit in allen Fahrzeugen.' },
  { id: 'knacken', name: 'Knacken', desc: 'Fahrzeuge schneller und leiser klauen.' },
  { id: 'charisma', name: 'Charisma', desc: 'Billiger anwerben und bestechen, bessere Bezahlung.' },
  { id: 'ausdauer', name: 'Ausdauer', desc: 'Mehr Gesundheit, schnellere Erholung, längeres Rennen.' }
];
export const ATTR_START = 3;
export const ATTR_FREE_POINTS = 8;
export const ATTR_CREATE_MAX = 10;
export const ATTR_MAX = 20;

// Aussehen (Farbfelder für den Editor)
export const LOOK_OPTIONS = {
  skin: ['#f1d1b5', '#e0b08a', '#c68e5f', '#a8714a', '#8d5524', '#5c3a1e'],
  hair: ['#141210', '#3b2a1a', '#6b4f2a', '#a67c52', '#d6b370', '#8a8a8a', '#b5442c'],
  top: ['#16181c', '#26292e', '#f3f4f6', '#1e3a8a', '#7f1d1d', '#14532d', '#78350f', '#6b21a8', '#be123c', '#0f766e', '#ca8a04', '#525252'],
  pants: ['#22324a', '#111111', '#3f3f46', '#57534e', '#1f2937', '#d6d3d1', '#14532d', '#78716c'],
  shoes: ['#f4f4f4', '#111111', '#78350f', '#ef4444', '#1f2937', '#facc15'],
  accent: ['#16181c', '#facc15', '#ef4444', '#f3f4f6', '#2563eb', '#16a34a', '#a855f7', '#f97316']
};
export const DEFAULT_LOOK = { skin: '#c68e5f', hair: '#141210', bald: false, top: '#b8323a', pants: '#2f4a6e', shoes: '#f4f4f4', accent: '#f6c945', build: 1.0 };

// Startjob / Hintergrund
export const BACKGROUNDS = [
  {
    id: 'taxifahrer', name: 'Taxifahrer', attrs: { fahren: 3, charisma: 1 }, cash: 600,
    weapon: null, vehicle: 'taxi', contact: 'mehmet_taxi',
    perk: 'Kennt jede Straße: Taxifahrten in der Stadt kostenlos, eigenes Taxi zum Start.',
    desc: 'Zwölf Stunden Schicht, jede Abkürzung im Kopf – und viele Fahrgäste, die nicht gefragt werden wollen.'
  },
  {
    id: 'dealer', name: 'Kleindealer', attrs: { charisma: 2, ausdauer: 1, knacken: 1 }, cash: 900,
    weapon: null, vehicle: null, contact: 'lena_grosshandel',
    perk: 'Deal-Aufträge bringen 25 % mehr.',
    desc: 'Du kennst die Ecken, die Kunden und die Preise. Jetzt willst du mehr als nur Kleinkram.'
  },
  {
    id: 'schlaeger', name: 'Schläger', attrs: { kampf: 3, ausdauer: 1 }, cash: 400,
    weapon: 'schlagring', vehicle: null, contact: 'kalle_tuer',
    perk: 'Gewalt-Aufträge bringen 20 % mehr Respekt.',
    desc: 'Geldeintreiben, Abreibungen, Muskeln für fremde Leute. Zeit, für dich selbst zuzuschlagen.'
  },
  {
    id: 'autoknacker', name: 'Autoknacker', attrs: { knacken: 3, fahren: 1 }, cash: 500,
    weapon: null, vehicle: null, contact: 'dragan_hehler',
    perk: 'Hehler zahlen 25 % mehr für geklaute Fahrzeuge.',
    desc: 'Kein Schloss in Berlin hält dich länger als ein paar Sekunden auf.'
  },
  {
    id: 'ex_soldat', name: 'Ex-Soldat', attrs: { schiessen: 3, ausdauer: 1 }, cash: 500,
    weapon: 'pistole', vehicle: null, contact: 'ivo_waffen',
    perk: 'Startet mit Pistole. Waffen 20 % billiger.',
    desc: 'Unehrenhaft entlassen, mit Fähigkeiten, die auf der Straße gefragt sind.'
  },
  {
    id: 'betrueger', name: 'Kleinbetrüger', attrs: { charisma: 3, knacken: 1 }, cash: 1500,
    weapon: null, vehicle: null, contact: 'anwalt_sommer',
    perk: 'Anwerben und Bestechen 15 % billiger.',
    desc: 'Falsche Rechnungen, echte Freunde in falschen Ämtern. Reden ist deine Waffe.'
  },
  {
    id: 'tuersteher', name: 'Türsteher', attrs: { kampf: 2, charisma: 1, ausdauer: 1 }, cash: 700,
    weapon: 'baseball', vehicle: null, contact: 'kalle_tuer',
    perk: 'Deine Leute sind dir treuer (+10 Loyalität beim Anwerben).',
    desc: 'Jede Nacht vor dem Club. Du weißt, wer in Berlin wirklich etwas zu sagen hat.'
  }
];

// ---------------------------------------------------------------------------
// Waffen & Ausrüstung
// ---------------------------------------------------------------------------
export const WEAPONS = [
  { id: 'faust', name: 'Fäuste', type: 'melee', dmg: 14, range: 1.6, rate: 0.35, price: 0, minTier: 1 },
  { id: 'schlagring', name: 'Schlagring', type: 'melee', dmg: 22, range: 1.6, rate: 0.35, price: 300, minTier: 1 },
  { id: 'messer', name: 'Messer', type: 'melee', dmg: 32, range: 1.8, rate: 0.38, price: 500, minTier: 1 },
  { id: 'baseball', name: 'Baseballschläger', type: 'melee', dmg: 34, range: 2.1, rate: 0.55, price: 400, minTier: 1 },
  { id: 'machete', name: 'Machete', type: 'melee', dmg: 46, range: 2.0, rate: 0.5, price: 1500, minTier: 2 },
  { id: 'pistole', name: 'Pistole', type: 'gun', dmg: 26, range: 26, rate: 0.32, mag: 12, reload: 1.3, acc: 0.0, price: 3500, ammoPrice: 120, minTier: 1 },
  { id: 'revolver', name: 'Revolver', type: 'gun', dmg: 48, range: 28, rate: 0.6, mag: 6, reload: 1.8, acc: 0.05, price: 5500, ammoPrice: 150, minTier: 2 },
  { id: 'schrot', name: 'Schrotflinte', type: 'gun', dmg: 75, range: 12, rate: 0.9, mag: 6, reload: 2.2, acc: 0.2, price: 9000, ammoPrice: 200, minTier: 2 },
  { id: 'mp', name: 'Maschinenpistole', type: 'gun', dmg: 17, range: 20, rate: 0.09, mag: 30, reload: 1.6, acc: -0.08, price: 14000, ammoPrice: 300, minTier: 3 },
  { id: 'sturmgewehr', name: 'Sturmgewehr', type: 'gun', dmg: 33, range: 34, rate: 0.13, mag: 30, reload: 2.0, acc: 0.05, price: 28000, ammoPrice: 450, minTier: 4 }
];
export const ARMOR = [
  { id: 'weste', name: 'Schutzweste', armor: 50, price: 1500, minTier: 1 },
  { id: 'schwere_weste', name: 'Schwere Schutzweste', armor: 100, price: 6000, minTier: 3 },
  { id: 'verband', name: 'Verbandszeug (+50 Gesundheit)', heal: 50, price: 150, minTier: 1 }
];

// Fahrzeuge: Höchstgeschwindigkeit (m/s), Knack-Zeit (s), Hehlerwert (€)
export const VEHICLE_STATS = {
  bike: { name: 'Fahrrad', speed: 7, crack: 0.6, value: 120 },
  scooter: { name: 'E-Scooter', speed: 6.5, crack: 0.8, value: 80 },
  hatch: { name: 'Kleinwagen', speed: 15, crack: 2.2, value: 1200 },
  sedan: { name: 'Limousine', speed: 17, crack: 2.6, value: 1900 },
  taxi: { name: 'Taxi', speed: 17, crack: 2.4, value: 1500 },
  van: { name: 'Transporter', speed: 13, crack: 2.4, value: 1700 },
  suv: { name: 'SUV', speed: 16, crack: 3.0, value: 2800 },
  sports: { name: 'Sportwagen', speed: 25, crack: 3.6, value: 6500 },
  bus: { name: 'Doppeldecker-Bus', speed: 11, crack: 3.0, value: 3000 },
  police: { name: 'Streifenwagen', speed: 20, crack: 3.2, value: 4000 }
};
export const VEHICLE_CLASSES = {
  any: ['hatch', 'sedan', 'taxi', 'van', 'suv', 'sports', 'police', 'bus'],
  premium: ['suv', 'sports'],
  sports: ['sports'],
  van: ['van'],
  police: ['police']
};

// Hehler-Werkstätten (Fahrzeuge verkaufen)
export const CHOP_SHOPS = [
  { id: 'chop_neukoelln', name: 'Werkstatt Hermannstraße', lat: 52.4690, lon: 13.4320 },
  { id: 'chop_westhafen', name: 'Schrottplatz Westhafen', lat: 52.5370, lon: 13.3300 },
  { id: 'chop_lichtenberg', name: 'Halle Herzbergstraße', lat: 52.5262, lon: 13.4955 },
  { id: 'chop_spandau', name: 'Garage Spandau', lat: 52.5420, lon: 13.2200 },
  { id: 'chop_tempelhof', name: 'Hinterhof Tempelhof', lat: 52.4600, lon: 13.3900 },
  { id: 'chop_marzahn', name: 'Lager Marzahn', lat: 52.5400, lon: 13.5600 },
  { id: 'chop_charlottenburg', name: 'Tiefgarage Charlottenburg', lat: 52.5200, lon: 13.2950 },
  { id: 'chop_reinickendorf', name: 'Werkstatt Reinickendorf', lat: 52.5750, lon: 13.3400 }
];

// ---------------------------------------------------------------------------
// Kontakte: geben Aufträge
// ---------------------------------------------------------------------------
export const CONTACTS = [
  { id: 'kiosk_hassan', name: 'Hassan', role: 'Kioskbesitzer', minTier: 1, pool: ['deal_ecke', 'gewalt_schulden', 'botengang', 'kiosk_schutz'], desc: 'Hört alles, was im Kiez passiert.' },
  { id: 'mehmet_taxi', name: 'Mehmet', role: 'Taxizentrale', minTier: 1, pool: ['fahren_konvoi', 'fahren_kurier', 'fahren_taxi', 'fahren_stunde', 'fahren_flucht'], desc: 'Vermittelt Fahrten, über die niemand Buch führt.' },
  { id: 'dragan_hehler', name: 'Dragan', role: 'Hehler', minTier: 1, pool: ['klau_sammler', 'klau_auftrag', 'klau_kurs', 'klau_premium', 'klau_polizei'], desc: 'Zahlt für Autos und stellt keine Fragen.' },
  { id: 'kalle_tuer', name: 'Kalle', role: 'Türsteherboss', minTier: 1, pool: ['gewalt_verraeter', 'gewalt_abreibung', 'gewalt_schutzgeld', 'gewalt_boxkeller', 'gewalt_exempel'], desc: 'Hat für jede Faust eine Verwendung.' },
  { id: 'lena_grosshandel', name: 'Lena', role: 'Großhändlerin', minTier: 1, pool: ['deal_club', 'deal_lieferung', 'deal_gross', 'deal_ecke', 'fahren_kurier'], desc: 'Beliefert halb Berlin – nur nicht persönlich.' },
  { id: 'ivo_waffen', name: 'Ivo', role: 'Waffenhändler', minTier: 1, pool: ['waffen_schiessstand', 'waffen_lieferung', 'raub_tankstelle'], desc: 'Verkauft Waffen. Wer gut für ihn arbeitet, kauft billiger.' },
  { id: 'anwalt_sommer', name: 'Dr. Sommerfeld', role: 'Anwalt', minTier: 1, pool: ['botengang', 'zeuge_einschuechtern', 'beweise_vernichten'], desc: 'Verteidigt jeden. Gegen Bares auch außerhalb des Gerichts.' },
  { id: 'onkel_aziz', name: 'Onkel Aziz', role: 'Alter Pate', minTier: 2, pool: ['gewalt_kopf', 'raub_juwelier', 'gewalt_exempel', 'gewalt_revier', 'raub_transporter'], desc: 'Friedensrichter und Strippenzieher. Wer ihm hilft, steigt auf.' },
  { id: 'lka_maulwurf', name: 'KHK Overbeck', role: 'LKA-Maulwurf', minTier: 3, needsOfficial: 'lka', pool: ['beweise_vernichten', 'zeuge_einschuechtern'], desc: 'Dein Mann im LKA – hält dir Ermittlungen vom Hals.' }
];

// Leute auf der Straße, die dich ansprechen
export const STREET_NPCS = [
  { id: 'dealer', name: 'Fremder Dealer', look: { top: '#3f3f46', accent: '#ef4444' }, pool: ['deal_club', 'dealer_uebernahme', 'deal_ecke', 'deal_gross'] },
  { id: 'kiosk', name: 'Kioskbesitzerin', look: { top: '#0f766e', accent: '#f3f4f6', style: [2, 10, 0] }, pool: ['kiosk_schutz', 'gewalt_schulden', 'botengang'] },
  { id: 'junge', name: 'Junger Typ aus dem Block', look: { top: '#be123c', accent: '#facc15' }, pool: ['rekrut_anwerben'] },
  { id: 'fahrer', name: 'Nervöser Fahrer', look: { top: '#1e3a8a', accent: '#f3f4f6' }, pool: ['fahren_flucht', 'fahren_kurier', 'klau_auftrag'] },
  { id: 'schrauber', name: 'Schrauber', look: { top: '#78350f', accent: '#525252' }, pool: ['klau_auftrag', 'klau_premium'] },
  { id: 'informant', name: 'Informant', look: { top: '#525252', accent: '#ca8a04' }, pool: ['raub_wettbuero', 'raub_tankstelle', 'raub_spaeti', 'raub_juwelier', 'waffen_lieferung'] }
];

// ---------------------------------------------------------------------------
// Auftrags-Vorlagen
// Schritte: goto, hold, fight, evade, drive (im Fahrzeug zum Ziel), steal (Fahrzeug klauen)
// enemies: { count, hp, weapon, boss } – Gegner sind bewaffnet
// ---------------------------------------------------------------------------
export const MISSION_CATS = {
  deal: { name: 'DEAL', color: '#38d9a9' },
  raub: { name: 'RAUB', color: '#ff9f1c' },
  gewalt: { name: 'GEWALT', color: '#ff595e' },
  fahren: { name: 'FAHREN', color: '#4cc9f0' },
  klau: { name: 'AUTOKLAU', color: '#f4c430' },
  training: { name: 'TRAINING', color: '#b388ff' },
  crew: { name: 'CREW', color: '#f72585' },
  geschichte: { name: 'GESCHICHTE', color: '#ffd166' }
};

export const MISSIONS = [
  { id: 'deal_ecke', cat: 'deal', name: 'Ware an der Ecke verticken', minTier: 1, desc: 'Ware aus dem Bunker holen und zum Abnehmer bringen.',
    steps: [{ type: 'goto', dist: [120, 260], text: 'Hol die Ware aus dem Bunker' }, { type: 'goto', dist: [180, 380], text: 'Bring die Ware zum Abnehmer' }, { type: 'hold', secs: 4, wanted: 0.4, text: 'Übergabe' }],
    reward: { dirty: 650, respect: 6, inf: 7 } },
  { id: 'botengang', cat: 'deal', name: 'Umschlag überbringen', minTier: 1, desc: 'Ein dicker Umschlag, eine Adresse, keine Fragen.',
    steps: [{ type: 'goto', dist: [200, 400], text: 'Bring den Umschlag zur Adresse' }, { type: 'hold', secs: 2, text: 'Übergabe' }],
    reward: { dirty: 450, respect: 4, inf: 3 } },
  { id: 'deal_lieferung', cat: 'deal', name: 'Lieferrunde durch den Kiez', minTier: 1, timeLimit: 210, desc: 'Drei Kunden, ein Zeitfenster. Ein Roller hilft.',
    steps: [{ type: 'goto', dist: [100, 220], text: 'Ware abholen' }, { type: 'goto', dist: [160, 320], text: 'Kunde 1' }, { type: 'hold', secs: 2, text: 'Übergabe' }, { type: 'goto', dist: [160, 320], text: 'Kunde 2' }, { type: 'hold', secs: 2, text: 'Übergabe' }, { type: 'goto', dist: [160, 320], text: 'Kunde 3' }, { type: 'hold', secs: 2, wanted: 0.5, text: 'Übergabe' }],
    reward: { dirty: 1500, respect: 10, inf: 10 } },
  { id: 'deal_gross', cat: 'deal', name: 'Großdeal im Park', minTier: 2, desc: 'Ein Käufer von außerhalb. Die Konkurrenz weiß Bescheid.',
    steps: [{ type: 'goto', dist: [250, 450], text: 'Zum Treffpunkt' }, { type: 'hold', secs: 6, text: 'Deal abwickeln' }, { type: 'fight', enemies: { count: 3, hp: 80, weapon: 'messer' }, rival: true, text: 'Hinterhalt! Schalte die Angreifer aus' }, { type: 'goto', dist: [250, 450], wantedOnStart: 1, text: 'Ab ins Versteck' }],
    reward: { dirty: 5200, respect: 30, inf: 12 } },
  { id: 'dealer_uebernahme', cat: 'crew', name: 'Fremde Dealer-Crew übernehmen', minTier: 1, desc: 'Eine kleine Crew verkauft auf eigene Rechnung. Besiege ihren Anführer – die anderen arbeiten dann für dich.',
    steps: [{ type: 'goto', dist: [150, 300], text: 'Finde die Crew' }, { type: 'fight', enemies: { count: 2, hp: 70, weapon: 'messer', boss: 160 }, rival: true, text: 'Besiege den Anführer und seine Leute' }],
    reward: { dirty: 600, respect: 25, inf: 10, recruits: { count: 2, role: 'dealer' } } },
  { id: 'rekrut_anwerben', cat: 'crew', name: 'Einer will dazugehören', minTier: 1, desc: 'Ein Junge aus dem Block will zu dir. Er soll zeigen, was er kann – an deiner Seite.',
    steps: [{ type: 'goto', dist: [120, 260], text: 'Geht zusammen zu den Typen, die ihn abgezogen haben' }, { type: 'fight', enemies: { count: 2, hp: 60, weapon: 'faust' }, text: 'Zeigt es ihnen' }],
    reward: { dirty: 0, respect: 10, inf: 5, recruits: { count: 1, role: 'schlaeger' } } },
  { id: 'kiosk_schutz', cat: 'gewalt', name: 'Laden beschützen', minTier: 1, desc: 'Ein paar Typen erpressen einen Kiosk. Der Besitzer zahlt lieber dir.',
    steps: [{ type: 'goto', dist: [120, 260], text: 'Zum Kiosk' }, { type: 'hold', secs: 3, text: 'Warte auf die Erpresser' }, { type: 'fight', enemies: { count: 3, hp: 60, weapon: 'baseball' }, text: 'Vertreibe die Erpresser' }],
    reward: { dirty: 900, respect: 14, inf: 14 } },
  { id: 'raub_spaeti', cat: 'raub', name: 'Späti überfallen', minTier: 1, desc: 'Schnelles Geld aus der Kasse – dann weg.',
    steps: [{ type: 'goto', dist: [120, 280], text: 'Zum Späti' }, { type: 'hold', secs: 5, wantedOnStart: 2, text: 'Kasse leeren' }, { type: 'evade', text: 'Schüttel die Polizei ab' }],
    reward: { dirty: 950, respect: 12, inf: 4 } },
  { id: 'raub_tankstelle', cat: 'raub', name: 'Tankstelle ausnehmen', minTier: 1, desc: 'Nachts, eine Kasse, ein Wachmann mit Pfefferspray.',
    steps: [{ type: 'goto', dist: [200, 380], text: 'Zur Tankstelle' }, { type: 'fight', enemies: { count: 1, hp: 90, weapon: 'baseball' }, text: 'Schalte den Wachmann aus' }, { type: 'hold', secs: 5, wantedOnStart: 2, text: 'Tresor leeren' }, { type: 'evade', text: 'Entkomme' }],
    reward: { dirty: 2400, respect: 18, inf: 4 } },
  { id: 'raub_juwelier', cat: 'raub', name: 'Juwelier ausräumen', minTier: 2, desc: 'Vitrinen einschlagen, Beute einpacken, verschwinden.',
    steps: [{ type: 'goto', dist: [200, 400], text: 'Zum Juwelier' }, { type: 'hold', secs: 8, wantedOnStart: 3, text: 'Vitrinen ausräumen' }, { type: 'evade', text: 'Entkomme der Polizei' }],
    reward: { dirty: 7800, respect: 35, inf: 6 } },
  { id: 'raub_transporter', cat: 'raub', name: 'Geldtransporter überfallen', minTier: 3, desc: 'Route und Uhrzeit stehen fest. Die Wachleute sind bewaffnet.',
    steps: [{ type: 'goto', dist: [300, 550], text: 'Zum Abfangpunkt' }, { type: 'fight', enemies: { count: 4, hp: 100, weapon: 'pistole', look: 'guard' }, text: 'Schalte die Wachleute aus' }, { type: 'hold', secs: 6, wantedOnStart: 4, text: 'Geldkassetten aufbrechen' }, { type: 'evade', text: 'Entkomme mit der Beute' }],
    reward: { dirty: 26000, respect: 80, inf: 8 } },
  { id: 'fahren_kurier', cat: 'fahren', name: 'Eiliger Kurierauftrag', minTier: 1, timeLimit: 90, desc: 'Ein Päckchen muss quer durch den Bezirk – schnell. Besorg dir ein Fahrzeug.',
    steps: [{ type: 'goto', dist: [60, 140], text: 'Päckchen abholen' }, { type: 'drive', dist: [700, 1100], text: 'Liefere im Fahrzeug aus' }],
    reward: { dirty: 1400, respect: 6, xp: { fahren: 25 } } },
  { id: 'fahren_taxi', cat: 'fahren', name: 'Schwarzfahrt mit Fahrgast', minTier: 1, desc: 'Ein Fahrgast will ohne Quittung nach Hause. Bar auf die Hand, sauber verbucht.',
    steps: [{ type: 'steal', vclass: 'any', text: 'Besorg dir ein Auto ({vehicle} an einem Fahrzeug)' }, { type: 'drive', dist: [120, 260], text: 'Fahrgast abholen' }, { type: 'drive', dist: [600, 1000], text: 'Fahrgast nach Hause bringen' }],
    reward: { clean: 700, dirty: 200, respect: 3, xp: { fahren: 20 } } },
  { id: 'fahren_flucht', cat: 'fahren', name: 'Fluchtwagen fahren', minTier: 1, desc: 'Eine Crew macht einen Bruch. Du wartest mit laufendem Motor.',
    steps: [{ type: 'steal', vclass: 'any', text: 'Besorg dir einen Fluchtwagen' }, { type: 'drive', dist: [250, 450], text: 'Fahr zum Treffpunkt' }, { type: 'hold', secs: 4, inVehicle: true, wantedOnStart: 3, text: 'Warte auf die Crew' }, { type: 'evade', text: 'Hängt die Polizei ab' }],
    reward: { dirty: 3500, respect: 20, xp: { fahren: 40 } } },
  { id: 'fahren_stunde', cat: 'training', name: 'Fahrstunde bei Mehmet', minTier: 1, timeLimit: 75, desc: 'Drei Kontrollpunkte gegen die Uhr. Danach fährst du besser.',
    steps: [{ type: 'steal', vclass: 'any', text: 'Besorg dir ein Auto' }, { type: 'drive', dist: [250, 400], text: 'Kontrollpunkt 1' }, { type: 'drive', dist: [250, 400], text: 'Kontrollpunkt 2' }, { type: 'drive', dist: [250, 400], text: 'Kontrollpunkt 3' }],
    reward: { dirty: 0, respect: 4, attr: { fahren: 1 }, xp: { fahren: 30 } } },
  { id: 'klau_auftrag', cat: 'klau', name: 'Auftragsdiebstahl', minTier: 1, desc: 'Ein Kunde will ein bestimmtes Auto. Klauen und beim Hehler abliefern.',
    steps: [{ type: 'steal', vclass: 'any', text: 'Klau ein Auto ({vehicle} an einem Fahrzeug)' }, { type: 'drive', dist: [500, 900], consume: true, text: 'Bring es zum Hehler' }],
    reward: { dirty: 2200, respect: 10, xp: { knacken: 30 } } },
  { id: 'klau_premium', cat: 'klau', name: 'Premium-Bestellung', minTier: 1, desc: 'SUV oder Sportwagen. Nur das Beste für den Export.',
    steps: [{ type: 'steal', vclass: 'premium', text: 'Klau ein SUV oder einen Sportwagen' }, { type: 'drive', dist: [700, 1100], consume: true, text: 'Liefere ihn im Hafen ab' }],
    reward: { dirty: 5200, respect: 16, xp: { knacken: 45 } } },
  { id: 'klau_polizei', cat: 'klau', name: 'Streifenwagen entführen', minTier: 2, desc: 'Ein Sammler zahlt irre Summen für einen echten Streifenwagen.',
    steps: [{ type: 'steal', vclass: 'police', text: 'Klau einen Streifenwagen (Fahndung erhöhen, dann {vehicle})' }, { type: 'evade', text: 'Hänge die Verfolger ab' }, { type: 'drive', dist: [500, 900], consume: true, text: 'Bring ihn in die Garage' }],
    reward: { dirty: 9000, respect: 45, xp: { knacken: 60, fahren: 30 } } },
  { id: 'klau_kurs', cat: 'training', name: 'Knack-Kurs bei Dragan', minTier: 1, desc: 'Drei Autos nacheinander knacken. Dragan zeigt dir die Tricks.',
    steps: [{ type: 'steal', vclass: 'any', text: 'Knacke Auto 1' }, { type: 'drive', dist: [120, 250], consume: true, text: 'Abstellen' }, { type: 'steal', vclass: 'any', text: 'Knacke Auto 2' }, { type: 'drive', dist: [120, 250], consume: true, text: 'Abstellen' }, { type: 'steal', vclass: 'any', text: 'Knacke Auto 3' }, { type: 'drive', dist: [120, 250], consume: true, text: 'Abstellen' }],
    reward: { dirty: 600, respect: 6, attr: { knacken: 1 }, xp: { knacken: 40 } } },
  { id: 'gewalt_schulden', cat: 'gewalt', name: 'Schulden eintreiben', minTier: 1, desc: 'Jemand schuldet Geld und hält sich für schlau.',
    steps: [{ type: 'goto', dist: [120, 300], text: 'Finde den Schuldner' }, { type: 'fight', enemies: { count: 1, hp: 60, weapon: 'faust', look: 'debtor' }, text: 'Mach ihm klar, wer kassiert' }],
    reward: { dirty: 800, respect: 15, inf: 6 } },
  { id: 'gewalt_abreibung', cat: 'gewalt', name: 'Fremde Dealer vertreiben', minTier: 1, desc: 'Leute einer anderen Gruppe verkaufen in deinem Kiez.',
    steps: [{ type: 'goto', dist: [180, 380], text: 'Zur Ecke der fremden Dealer' }, { type: 'fight', enemies: { count: 3, hp: 55, weapon: 'faust' }, rival: true, text: 'Vertreibe die Dealer' }],
    reward: { dirty: 700, respect: 22, inf: 15, rivalHit: 3 } },
  { id: 'gewalt_schutzgeld', cat: 'gewalt', name: 'Schutzgeld-Runde', minTier: 2, desc: 'Drei Läden, drei „Gespräche“.',
    steps: [{ type: 'goto', dist: [120, 250], text: 'Laden 1' }, { type: 'hold', secs: 3, text: 'Gespräch führen' }, { type: 'goto', dist: [120, 250], text: 'Laden 2' }, { type: 'hold', secs: 3, text: 'Gespräch führen' }, { type: 'goto', dist: [120, 250], text: 'Laden 3' }, { type: 'fight', enemies: { count: 2, hp: 60, weapon: 'baseball' }, text: 'Der Besitzer hat Freunde gerufen' }],
    reward: { dirty: 2600, respect: 24, inf: 14 } },
  { id: 'gewalt_boxkeller', cat: 'training', name: 'Boxkeller', minTier: 1, desc: 'Kalle lässt dich gegen seine Jungs antreten. Danach schlägst du härter.',
    steps: [{ type: 'goto', dist: [150, 300], text: 'Zum Boxkeller' }, { type: 'fight', enemies: { count: 2, hp: 90, weapon: 'faust' }, text: 'Besiege beide Sparringspartner' }],
    reward: { dirty: 200, respect: 8, attr: { kampf: 1 }, xp: { kampf: 40, ausdauer: 20 } } },
  { id: 'gewalt_exempel', cat: 'gewalt', name: 'Ein Exempel statuieren', minTier: 2, desc: 'Ein Leutnant der Rivalen hat deine Leute bedroht.',
    steps: [{ type: 'goto', dist: [250, 450], text: 'Finde den Leutnant' }, { type: 'fight', enemies: { count: 3, hp: 90, weapon: 'messer', boss: 240, bossWeapon: 'pistole' }, rival: true, text: 'Schalte den Leutnant und seine Leute aus' }, { type: 'evade', text: 'Verschwinde' }],
    reward: { dirty: 3000, respect: 55, inf: 10, rivalHit: 8 } },
  { id: 'gewalt_revier', cat: 'gewalt', name: 'Straßenschlacht ums Revier', minTier: 3, desc: 'Mit deiner Crew greifst du das nächste feindliche Revier an.',
    steps: [{ type: 'goto', toKiez: 'rival', text: 'Zum feindlichen Revier' }, { type: 'fight', enemies: { count: 6, hp: 90, weapon: 'pistole' }, rival: true, text: 'Straßenschlacht!' }, { type: 'evade', text: 'Zieht euch zurück' }],
    reward: { dirty: 4000, respect: 70, inf: 30, rivalHit: 10, breakDefense: true, recruits: { count: 1, role: 'schlaeger', chance: 0.5 } } },
  // --- Erweiterung: weitere Aufträge ---
  { id: 'raub_wettbuero', cat: 'raub', name: 'Wettbüro ausnehmen', minTier: 2, desc: 'Samstagabend, die Kasse ist voll. Zwei Türsteher mit Messern.',
    steps: [{ type: 'goto', dist: [200, 400], text: 'Zum Wettbüro' }, { type: 'fight', enemies: { count: 2, hp: 80, weapon: 'messer', look: 'guard' }, text: 'Schalte die Türsteher aus' }, { type: 'hold', secs: 5, wantedOnStart: 2, text: 'Kasse leeren' }, { type: 'evade', text: 'Weg hier' }],
    reward: { dirty: 6500, respect: 30, inf: 6 } },
  { id: 'deal_club', cat: 'deal', name: 'Ware im Club', minTier: 2, desc: 'Am Wochenende kaufen sie alles. Bleib unauffällig, die Zivilfahnder sind auch da.',
    steps: [{ type: 'goto', dist: [250, 500], text: 'Zum Club' }, { type: 'hold', secs: 8, wanted: 0.6, text: 'Verkaufen auf der Tanzfläche' }, { type: 'goto', dist: [120, 260], text: 'Geld zum Bunker bringen' }],
    reward: { dirty: 4800, respect: 18, inf: 8 } },
  { id: 'gewalt_verraeter', cat: 'gewalt', name: 'Der Verräter', minTier: 2, desc: 'Einer hat bei den Bullen geredet. Er versteckt sich bei Freunden.',
    steps: [{ type: 'goto', dist: [300, 520], text: 'Finde das Versteck' }, { type: 'fight', enemies: { count: 2, hp: 70, weapon: 'faust', boss: 160, bossWeapon: 'messer' }, text: 'Stell den Verräter' }, { type: 'evade', text: 'Verschwinde' }],
    reward: { dirty: 1500, respect: 45, kompromat: 1 } },
  { id: 'klau_sammler', cat: 'klau', name: 'Der Sammler', minTier: 2, desc: 'Ein reicher Sammler will einen Sportwagen – heute Nacht, ohne Kratzer.',
    steps: [{ type: 'steal', vclass: 'sports', text: 'Klau einen Sportwagen' }, { type: 'drive', dist: [900, 1400], consume: true, text: 'Bring ihn in die Garage des Sammlers' }],
    reward: { dirty: 9000, respect: 22, xp: { knacken: 60, fahren: 30 } } },
  { id: 'fahren_konvoi', cat: 'fahren', name: 'Ware über die Stadtgrenze', minTier: 3, timeLimit: 150, desc: 'Ein Transporter voller Ware muss raus, bevor die Kontrolle steht.',
    steps: [{ type: 'steal', vclass: 'van', text: 'Besorg einen Transporter' }, { type: 'drive', dist: [1300, 1900], text: 'Fahr zum Umschlagplatz' }, { type: 'evade', text: 'Schüttel Verfolger ab' }],
    reward: { dirty: 11000, respect: 35, xp: { fahren: 60 } } },
  { id: 'gewalt_kopf', cat: 'gewalt', name: 'Kopf der Schlange', minTier: 3, desc: 'Der Boss eines verfeindeten Clans zeigt sich in seinem Revier. Jetzt oder nie.',
    steps: [{ type: 'goto', toKiez: 'rival', text: 'Ins Revier des Feindes' }, { type: 'fight', enemies: { count: 5, hp: 110, weapon: 'pistole', boss: 420, bossWeapon: 'mp' }, rival: true, text: 'Schalte den Boss und seine Leibwache aus' }, { type: 'evade', text: 'Raus, bevor Verstärkung kommt' }],
    reward: { dirty: 15000, respect: 160, inf: 25, rivalHit: 25, breakDefense: true, recruits: { count: 2, role: 'schlaeger', chance: 0.6 } } },
  { id: 'waffen_schiessstand', cat: 'training', name: 'Schießstand im Keller', minTier: 1, desc: 'Ivo leiht dir eine Pistole und ein paar Pappkameraden.',
    steps: [{ type: 'goto', dist: [150, 300], text: 'Zum Keller' }, { type: 'fight', enemies: { count: 5, hp: 30, weapon: 'none', dummy: true }, giveWeapon: 'pistole', text: 'Triff alle Ziele (mit der Maus zielen, Linksklick/{attack})' }],
    reward: { dirty: 0, respect: 4, attr: { schiessen: 1 }, xp: { schiessen: 40 } } },
  { id: 'waffen_lieferung', cat: 'deal', name: 'Waffenlieferung', minTier: 2, desc: 'Eine Kiste für einen Kunden. Jemand will sie abfangen.',
    steps: [{ type: 'goto', dist: [150, 300], text: 'Kiste abholen' }, { type: 'drive', dist: [500, 800], text: 'Fahr zum Kunden' }, { type: 'fight', enemies: { count: 3, hp: 80, weapon: 'pistole' }, rival: true, text: 'Überfall! Verteidige die Lieferung' }],
    reward: { dirty: 6000, respect: 25, weaponDiscount: true } },
  { id: 'zeuge_einschuechtern', cat: 'gewalt', name: 'Zeugen einschüchtern', minTier: 2, desc: 'Ein Zeuge will gegen deine Leute aussagen. Er soll es sich anders überlegen.',
    steps: [{ type: 'goto', dist: [200, 400], text: 'Finde den Zeugen' }, { type: 'hold', secs: 4, text: 'Rede mit ihm' }, { type: 'fight', enemies: { count: 2, hp: 100, weapon: 'pistole', look: 'guard' }, text: 'Sein Personenschutz greift ein' }],
    reward: { dirty: 1500, respect: 20, heat: -15 } },
  { id: 'beweise_vernichten', cat: 'raub', name: 'Beweise verschwinden lassen', minTier: 2, desc: 'Ein Asservatenlager. Ein Seiteneingang ist heute Nacht offen.',
    steps: [{ type: 'goto', dist: [250, 450], text: 'Zum Lager' }, { type: 'hold', secs: 6, text: 'Akten und Festplatten einsammeln' }, { type: 'goto', dist: [250, 450], wantedOnStart: 1, text: 'Verschwinde' }],
    reward: { dirty: 0, respect: 15, heat: -22 } }
];

// ---------------------------------------------------------------------------
// Dauer-Aufgaben für Crewmitglieder (Einnahmen pro Stunde in die Kasse)
// ---------------------------------------------------------------------------
export const TASKS = [
  { id: 'wache', name: 'Revier bewachen', skill: 'kampf', income: 0, risk: 0, heat: 0, minTier: 2, ownOnly: true, desc: 'Verteidigt den Kiez gegen Angriffe.' },
  { id: 'leibwache', name: 'Leibwache', skill: 'kampf', income: 0, risk: 0, heat: 0, minTier: 1, noKiez: true, desc: 'Begleitet dich auf der Straße und kämpft an deiner Seite.' },
  { id: 'dealen', name: 'Drogen dealen', skill: 'geschick', income: 75, risk: 0.006, heat: 0.05, minTier: 1, racket: 'ecke', desc: 'Verkauft auf der Straße. Dealer-Ecke im Kiez: +40 %.' },
  { id: 'schutzgeld', name: 'Schutzgeld eintreiben', skill: 'kampf', income: 60, risk: 0.004, heat: 0.035, minTier: 1, racket: 'schutzgeld', desc: 'Kassiert bei Läden und Imbissen.' },
  { id: 'rotlicht', name: 'Rotlichtmilieu (Zuhälterei)', skill: 'kampf', income: 95, risk: 0.005, heat: 0.05, minTier: 3, ownOnly: true, desc: 'Kontrolle über Bars und Wohnungen im Milieu. Nur in eigenen Revieren.' },
  { id: 'ueberfall', name: 'Überfälle', skill: 'kampf', income: 120, risk: 0.012, heat: 0.12, minTier: 1, injury: 0.01, desc: 'Raubt Läden, Tankstellen und Passanten aus. Viel Geld, viel Risiko.' },
  { id: 'autoklau', name: 'Autos klauen', skill: 'geschick', income: 85, risk: 0.008, heat: 0.06, minTier: 1, desc: 'Klaut Fahrzeuge für die Hehler.' },
  { id: 'hehlerei', name: 'Hehlerei', skill: 'geschick', income: 65, risk: 0.003, heat: 0.03, minTier: 2, racket: 'hehlerei', desc: 'Verkauft Beute weiter.' },
  { id: 'anwerben', name: 'Leute anwerben', skill: 'geschick', income: 0, risk: 0.001, heat: 0.01, minTier: 1, desc: 'Findet neue Leute – regelmäßig kommen Bewerber dazu.' },
  { id: 'spionage', name: 'Kompromat sammeln', skill: 'geschick', income: 0, risk: 0.003, heat: 0.02, minTier: 3, desc: 'Sammelt Material gegen Beamte und Rivalen.' },
  { id: 'training', name: 'Training', skill: 'kampf', income: 0, risk: 0, heat: 0, minTier: 1, noKiez: true, desc: 'Sammelt Erfahrung statt Geld.' }
];

// Polizei und Justiz werden mit jeder Stufe härter
export const POLICE_LEVELS = {
  1: { name: 'Polizeiabschnitt', heatMult: 1.0, decay: 1.0, gunStars: 3, sekStars: 6, acc: 0.32, hp: 80, raidMult: 1.0, indict: 85, caseChance: 0 },
  2: { name: 'Kripo & Hundertschaft', heatMult: 1.12, decay: 0.92, gunStars: 3, sekStars: 5, acc: 0.38, hp: 90, raidMult: 1.15, indict: 85, caseChance: 0.05 },
  3: { name: 'LKA – Organisierte Kriminalität', heatMult: 1.3, decay: 0.82, gunStars: 2, sekStars: 4, acc: 0.45, hp: 110, raidMult: 1.35, indict: 80, caseChance: 0.1 },
  4: { name: 'Soko & SEK', heatMult: 1.55, decay: 0.72, gunStars: 2, sekStars: 3, acc: 0.52, hp: 130, raidMult: 1.6, indict: 75, caseChance: 0.15 },
  5: { name: 'LKA, BKA & Bundesanwaltschaft', heatMult: 1.85, decay: 0.62, gunStars: 1, sekStars: 3, acc: 0.6, hp: 150, raidMult: 1.9, indict: 70, caseChance: 0.2 }
};

// Startbeziehungen zwischen Rivalen (Rest zufällig um 0)
export const RIVAL_TENSIONS = [
  ['so36_erben', 'al_mansoor', -45],
  ['spree_wolves', 'ost_logistik', -40],
  ['city_west', 'kudamm_altmilieu', -30],
  ['al_mansoor', 'kudamm_altmilieu', 35],
  ['ost_logistik', 'nordost_holding', 40],
  ['havel_bruderschaft', 'spree_wolves', 30]
];

// Söldner-Rollen (teurer, aber stark; gehen sofort, wenn nicht bezahlt)
export const MERC_ROLES = ['vollstrecker', 'schlaeger', 'fahrer'];
// Erpressbare Spezialisten
export const BLACKMAIL_ROLES = ['anwalt', 'buchhalter', 'hacker', 'fahrer'];

// ---------------------------------------------------------------------------
// Übersetzung (nur bei LANG === 'en'; Schlüssel sind die deutschen Texte)
// ---------------------------------------------------------------------------
localize(ATTRS, ['name', 'desc']);
localize(BACKGROUNDS, ['name', 'perk', 'desc']);
localize(WEAPONS, ['name']);
localize(ARMOR, ['name']);
localize(VEHICLE_STATS, ['name']);
localize(CHOP_SHOPS, ['name']);
localize(CONTACTS, ['name', 'role', 'desc']);
localize(STREET_NPCS, ['name']);
localize(MISSION_CATS, ['name']);
localize(MISSIONS, ['name', 'desc']);
MISSIONS.forEach((m) => localize(m.steps, ['text']));
MISSIONS.push(...WEATHER_JOBS);          // schon übersetzt
localize(TASKS, ['name', 'desc']);
localize(POLICE_LEVELS, ['name']);
