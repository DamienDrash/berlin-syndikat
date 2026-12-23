import berlinData from '../../knowledge/berlin-data.json';
import { t, eur, localize } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Berlin Syndikat – Spielkatalog
// Vom Einzelgänger (Deals, Raub, Gewalt) über die Straßenbande (Reviere)
// bis zur Großfamilie, die die Unterwelt regiert und Teile von Verwaltung,
// Justiz und Politik auf ihrer Gehaltsliste hat. Alle Figuren sind fiktiv.
// ---------------------------------------------------------------------------

export const DISTRICTS = berlinData.districts;
export const RIVALS = berlinData.rivals;

// Aufstiegsstufen: Bedingungen werden als Checkliste geprüft
export const TIERS = [
  {
    id: 1, name: 'Einzelgänger', subtitle: 'Allein auf der Straße',
    maxCrew: 1,
    req: {},
    description: 'Du hast nichts außer deinem Namen. Deals an der Ecke, schnelle Überfälle, Schulden eintreiben – verdiene dir Respekt und das erste Geld.'
  },
  {
    id: 2, name: 'Clique', subtitle: 'Die Jungs aus dem Block',
    maxCrew: 6,
    req: { respect: 150, crew: 4, dirty: 6000 },
    description: 'Deine ersten Leute stehen hinter dir. Ihr könnt Kieze sichern, Dealer-Ecken und Schutzgeld aufziehen und erste Crew-Aufträge erledigen.'
  },
  {
    id: 3, name: 'Straßenbande', subtitle: 'Euer Name zählt im Bezirk',
    maxCrew: 14,
    req: { respect: 1400, crew: 9, kieze: 4 },
    description: 'Ihr greift Reviere von Rivalen an, überfallt Geldtransporter und kauft die ersten Beamten. Tarnfirmen waschen euer Geld.'
  },
  {
    id: 4, name: 'Syndikat', subtitle: 'Organisiert über Bezirksgrenzen',
    maxCrew: 30,
    req: { respect: 7000, crew: 20, kieze: 12, fronts: 5, officials: 4 },
    description: 'Arbeitsteilig und diskret: Container-Logistik, Türsteher-Monopole, Staatsanwälte und Richter auf der Gehaltsliste.'
  },
  {
    id: 5, name: 'Großfamilie', subtitle: 'Die Unterwelt Berlins',
    maxCrew: 60,
    req: { respect: 18000, crew: 40, kieze: 22, fronts: 8, officials: 8, highOfficial: true },
    description: 'Die Familie regiert die Berliner Unterwelt. Bürgermeister, Senatsverwaltung und Abgeordnete stehen auf deiner Gehaltsliste.'
  }
];

// Siegbedingung: die Stadt in der Unterwelt regieren
export const VICTORY = { kieze: 33, officials: ['senat'], tier: 5 };

// ---------------------------------------------------------------------------
// Kieze (Reviere) mit echten Orten – wealth 1 (arm) bis 3 (reich)
// ---------------------------------------------------------------------------
export const KIEZE = [
  { id: 'alex', name: 'Alexanderplatz', districtId: 'mitte', lat: 52.5219, lon: 13.4132, wealth: 3 },
  { id: 'leopoldplatz', name: 'Leopoldplatz', districtId: 'mitte', lat: 52.5464, lon: 13.3593, wealth: 1 },
  { id: 'turmstrasse', name: 'Moabit / Turmstraße', districtId: 'mitte', lat: 52.5263, lon: 13.3416, wealth: 2 },
  { id: 'kotti', name: 'Kottbusser Tor', districtId: 'friedrichshain_kreuzberg', lat: 52.4993, lon: 13.4183, wealth: 2 },
  { id: 'goerli', name: 'Görlitzer Park', districtId: 'friedrichshain_kreuzberg', lat: 52.4964, lon: 13.4373, wealth: 2 },
  { id: 'warschauer', name: 'Warschauer Straße', districtId: 'friedrichshain_kreuzberg', lat: 52.5058, lon: 13.4495, wealth: 3 },
  { id: 'sonnenallee', name: 'Sonnenallee', districtId: 'neukoelln', lat: 52.4815, lon: 13.4405, wealth: 1 },
  { id: 'hermannplatz', name: 'Hermannplatz', districtId: 'neukoelln', lat: 52.4868, lon: 13.4246, wealth: 2 },
  { id: 'gropiusstadt', name: 'Gropiusstadt', districtId: 'neukoelln', lat: 52.4250, lon: 13.4630, wealth: 1 },
  { id: 'kudamm', name: 'Kurfürstendamm', districtId: 'charlottenburg_wilmersdorf', lat: 52.5033, lon: 13.3285, wealth: 3 },
  { id: 'zoo', name: 'Bahnhof Zoo', districtId: 'charlottenburg_wilmersdorf', lat: 52.5069, lon: 13.3323, wealth: 2 },
  { id: 'wilmersdorfer', name: 'Wilmersdorfer Straße', districtId: 'charlottenburg_wilmersdorf', lat: 52.5094, lon: 13.3060, wealth: 2 },
  { id: 'nolli', name: 'Nollendorfplatz', districtId: 'tempelhof_schoeneberg', lat: 52.4994, lon: 13.3536, wealth: 2 },
  { id: 'potse', name: 'Potsdamer Straße', districtId: 'tempelhof_schoeneberg', lat: 52.5024, lon: 13.3625, wealth: 2 },
  { id: 'tempelhofer_damm', name: 'Tempelhofer Damm', districtId: 'tempelhof_schoeneberg', lat: 52.4700, lon: 13.3850, wealth: 1 },
  { id: 'schoenhauser', name: 'Schönhauser Allee', districtId: 'pankow', lat: 52.5413, lon: 13.4123, wealth: 3 },
  { id: 'mauerpark', name: 'Mauerpark', districtId: 'pankow', lat: 52.5430, lon: 13.4025, wealth: 2 },
  { id: 'weissensee', name: 'Weißensee', districtId: 'pankow', lat: 52.5530, lon: 13.4650, wealth: 1 },
  { id: 'frankfurter_allee', name: 'Frankfurter Allee', districtId: 'lichtenberg', lat: 52.5141, lon: 13.4985, wealth: 1 },
  { id: 'herzberg', name: 'Herzbergstraße (Großmarkt)', districtId: 'lichtenberg', lat: 52.5250, lon: 13.5000, wealth: 2 },
  { id: 'hohenschoenhausen', name: 'Hohenschönhausen', districtId: 'lichtenberg', lat: 52.5540, lon: 13.5040, wealth: 1 },
  { id: 'mv', name: 'Märkisches Viertel', districtId: 'reinickendorf', lat: 52.6000, lon: 13.3570, wealth: 1 },
  { id: 'tegel', name: 'Tegel', districtId: 'reinickendorf', lat: 52.5880, lon: 13.2880, wealth: 2 },
  { id: 'kutschi', name: 'Kurt-Schumacher-Platz', districtId: 'reinickendorf', lat: 52.5633, lon: 13.3283, wealth: 1 },
  { id: 'spandau_altstadt', name: 'Altstadt Spandau', districtId: 'spandau', lat: 52.5367, lon: 13.2035, wealth: 2 },
  { id: 'falkenhagen', name: 'Falkenhagener Feld', districtId: 'spandau', lat: 52.5520, lon: 13.1700, wealth: 1 },
  { id: 'siemensstadt', name: 'Siemensstadt', districtId: 'spandau', lat: 52.5390, lon: 13.2650, wealth: 1 },
  { id: 'schlossstrasse', name: 'Schloßstraße', districtId: 'steglitz_zehlendorf', lat: 52.4580, lon: 13.3215, wealth: 3 },
  { id: 'zehlendorf', name: 'Zehlendorf Mitte', districtId: 'steglitz_zehlendorf', lat: 52.4310, lon: 13.2590, wealth: 3 },
  { id: 'wannsee', name: 'Wannsee', districtId: 'steglitz_zehlendorf', lat: 52.4210, lon: 13.1790, wealth: 3 },
  { id: 'koepenick', name: 'Altstadt Köpenick', districtId: 'treptow_koepenick', lat: 52.4450, lon: 13.5750, wealth: 2 },
  { id: 'treptower_park', name: 'Treptower Park', districtId: 'treptow_koepenick', lat: 52.4880, lon: 13.4700, wealth: 2 },
  { id: 'adlershof', name: 'Adlershof', districtId: 'treptow_koepenick', lat: 52.4350, lon: 13.5420, wealth: 2 },
  { id: 'marzahn', name: 'Marzahner Promenade', districtId: 'marzahn_hellersdorf', lat: 52.5445, lon: 13.5455, wealth: 1 },
  { id: 'hellersdorf', name: 'Hellersdorf', districtId: 'marzahn_hellersdorf', lat: 52.5360, lon: 13.6030, wealth: 1 },
  { id: 'springpfuhl', name: 'Springpfuhl', districtId: 'marzahn_hellersdorf', lat: 52.5270, lon: 13.5370, wealth: 1 }
];

// Startbesitz der Rivalen (der Rest ist unorganisiert)
export const RIVAL_START_KIEZE = {
  al_mansoor: ['hermannplatz', 'gropiusstadt'],
  so36_erben: ['kotti', 'goerli'],
  spree_wolves: ['leopoldplatz', 'turmstrasse', 'kutschi'],
  kudamm_altmilieu: ['nolli', 'potse'],
  ost_logistik: ['herzberg', 'frankfurter_allee', 'marzahn', 'adlershof'],
  havel_bruderschaft: ['spandau_altstadt'],
  nordost_holding: ['schoenhauser'],
  city_west: ['kudamm', 'zoo', 'schlossstrasse']
};

// ---------------------------------------------------------------------------
// Straßenjobs: selbst gespielt in der 3D-Stadt (Straßenebene)
// Schritte: goto (Ziel erreichen), hold (im Kreis bleiben), fight (Gegner ausschalten),
//           evade (Fahndung abschütteln), drive (im Fahrzeug zum Ziel)
// ---------------------------------------------------------------------------
export const CREW_ROLES = [
  { id: 'schlaeger', name: 'Schläger', minTier: 1, kampf: [10, 18], geschick: [3, 8], wage: 90, cost: 900, desc: 'Muskeln für Reviere, Schutzgeld und Straßenschlachten.' },
  { id: 'laeufer', name: 'Läufer', minTier: 1, kampf: [4, 9], geschick: [9, 16], wage: 70, cost: 700, desc: 'Schnell und unauffällig. Steigert Einnahmen von Dealer-Ecken.' },
  { id: 'fahrer', name: 'Fahrer', minTier: 1, kampf: [5, 10], geschick: [12, 20], wage: 120, cost: 1400, desc: 'Fluchtwagen und Überführungen. Unverzichtbar bei Überfällen.' },
  { id: 'dealer', name: 'Dealer', minTier: 1, kampf: [5, 10], geschick: [10, 17], wage: 110, cost: 1200, desc: 'Organisiert den Straßenverkauf. Jede Wache als Dealer erhöht das Racket-Einkommen.' },
  { id: 'vollstrecker', name: 'Vollstrecker', minTier: 3, kampf: [20, 32], geschick: [6, 12], wage: 260, cost: 4500, desc: 'Gefürchtet im ganzen Bezirk. Stark in jeder Auseinandersetzung.' },
  { id: 'hacker', name: 'Hacker', minTier: 3, kampf: [1, 4], geschick: [22, 32], wage: 300, cost: 6000, desc: 'Sammelt Kompromat über Beamte und knackt Sicherheitssysteme.' },
  { id: 'buchhalter', name: 'Buchhalter', minTier: 3, kampf: [1, 3], geschick: [16, 26], wage: 380, cost: 8000, desc: 'Scheinrechnungen und Strohmänner: +15 % Waschkapazität.' },
  { id: 'anwalt', name: 'Anwalt', minTier: 3, kampf: [1, 3], geschick: [18, 28], wage: 520, cost: 12000, desc: 'Senkt die LKA-Akte jede Runde und holt Leute schneller aus der U-Haft.' },
  { id: 'leutnant', name: 'Leutnant', minTier: 4, kampf: [24, 36], geschick: [16, 26], wage: 700, cost: 20000, desc: 'Führt ein Revier selbstständig. Als Wache verdoppelt er die Verteidigung.' }
];

export const CREW_NAMES = ['Murat', 'Dennis', 'Sami', 'Kadir', 'Lukas', 'Eren', 'Timo', 'Yusuf', 'Basti', 'Rami', 'Niko', 'Farid', 'Hakan', 'Marek', 'Jonas', 'Can', 'Kevin', 'Ali', 'Dragan', 'Pawel', 'Mehmet', 'Sascha', 'Ilias', 'Benny', 'Ömer', 'Robin', 'Tarik', 'Vito', 'Enes', 'Jannik', 'Leyla', 'Aylin', 'Jessica', 'Nadia', 'Mira', 'Selin'];
export const CREW_NICKS = ['der Kleine', 'Messer', 'Schatten', 'Professor', 'Bulle', 'Kralle', 'Turbo', 'Eisen', 'Brille', 'Kobra', 'Löwe', 'Joker', 'Hammer', 'Geist', 'Fuchs'];

// Crew-Aufträge: laufen im Hintergrund über Spielstunden
export const CREW_OPS = [
  {
    id: 'op_dealerrunde', name: 'Dealer-Runde', minTier: 2, members: 1, hours: 6, diff: 14, skill: 'geschick',
    reward: { dirty: 900, respect: 4, inf: 6 }, heat: 1.5, risk: 0.1,
    desc: 'Ein Crewmitglied verkauft im ausgewählten Kiez.'
  },
  {
    id: 'op_praesenz', name: 'Präsenz zeigen', minTier: 2, members: 2, hours: 8, diff: 18, skill: 'kampf',
    reward: { dirty: 0, respect: 8, inf: 25 }, heat: 1, risk: 0.06,
    desc: 'Deine Leute hängen im Kiez ab, reden mit Ladenbesitzern und zeigen, wer hier das Sagen hat.'
  },
  {
    id: 'op_einbruch', name: 'Einbruch in Lagerhalle', minTier: 2, members: 2, hours: 10, diff: 30, skill: 'geschick',
    reward: { dirty: 3200, respect: 10 }, heat: 4, risk: 0.18,
    desc: 'Elektronik aus einem Gewerbehof. Ein Fahrer erhöht die Chance.', bonusRole: 'fahrer'
  },
  {
    id: 'op_autoschieber', name: 'Autoschieberei', minTier: 3, members: 2, hours: 12, diff: 45, skill: 'geschick',
    reward: { dirty: 7500, respect: 14 }, heat: 5, risk: 0.2,
    desc: 'Hochwertige Wagen verschwinden über Nacht Richtung Osten.', bonusRole: 'fahrer'
  },
  {
    id: 'op_lagerueberfall', name: 'Rivalen-Lager überfallen', minTier: 3, members: 3, hours: 10, diff: 60, skill: 'kampf', targetRival: true,
    reward: { dirty: 9000, respect: 30, rivalHit: 10 }, heat: 6, risk: 0.25,
    desc: 'Trefft die Rivalen, denen der ausgewählte Kiez gehört, wo es wehtut: bei Ware und Kasse.'
  },
  {
    id: 'op_kompromat', name: 'Kompromat sammeln', minTier: 3, members: 1, hours: 16, diff: 40, skill: 'geschick',
    reward: { kompromat: 1, respect: 6 }, heat: 1, risk: 0.08,
    desc: 'Observation, Handys, Spesenabrechnungen: Material, mit dem sich Beamte erpressen lassen.', bonusRole: 'hacker'
  },
  {
    id: 'op_geldtransport', name: 'Geldtransport-Coup', minTier: 3, members: 4, hours: 14, diff: 90, skill: 'kampf',
    reward: { dirty: 30000, respect: 60 }, heat: 14, risk: 0.3,
    desc: 'Generalstabsmäßig geplant: Wachleute, Fluchtwagen, Umladeplatz.', bonusRole: 'fahrer'
  },
  {
    id: 'op_container', name: 'Container im Westhafen', minTier: 4, members: 4, hours: 24, diff: 110, skill: 'geschick',
    reward: { dirty: 60000, respect: 50 }, heat: 9, risk: 0.18,
    desc: 'Eine Lieferung geht am Zoll vorbei. Mit dem Zollbeamten auf der Gehaltsliste viel sicherer.', needsOfficial: 'zoll'
  },
  {
    id: 'op_juwelen', name: 'Juwelier-Coup am Ku\'damm', minTier: 4, members: 5, hours: 18, diff: 140, skill: 'geschick',
    reward: { dirty: 95000, respect: 120 }, heat: 22, risk: 0.3,
    desc: 'Der große Schlag: Tresorraum, Alarmanlage, perfekte Fluchtroute.', bonusRole: 'hacker'
  }
];

// ---------------------------------------------------------------------------
// Rackets: laufende Einnahmen in eigenen Kiezen (Schwarzgeld pro Tag)
// ---------------------------------------------------------------------------
export const RACKETS = [
  { id: 'ecke', name: 'Dealer-Ecke', minTier: 2, cost: 1500, perDay: 1600, heat: 1.0, desc: 'Fester Verkaufspunkt mit Läufern und Aufpassern.' },
  { id: 'schutzgeld', name: 'Schutzgeld', minTier: 2, cost: 2000, perDay: 1300, heat: 0.5, desc: 'Läden und Imbisse zahlen für „Sicherheit“.' },
  { id: 'zigaretten', name: 'Schwarzmarkt-Zigaretten', minTier: 2, cost: 2500, perDay: 1500, heat: 0.4, desc: 'Unverzollte Ware über Spätis und Imbisse.' },
  { id: 'hehlerei', name: 'Hehlerei', minTier: 3, cost: 6000, perDay: 3400, heat: 0.8, desc: 'Gestohlene Ware wird umgeschlagen.' },
  { id: 'gluecksspiel', name: 'Hinterzimmer-Glücksspiel', minTier: 3, cost: 9000, perDay: 4800, heat: 0.9, desc: 'Illegale Pokerrunden und Automaten.' },
  { id: 'tuersteher', name: 'Türsteher-Monopol', minTier: 4, cost: 16000, perDay: 7800, heat: 0.7, desc: 'Kein Club öffnet ohne deine Security.' },
  { id: 'bau', name: 'Baustellen-Schwarzarbeit', minTier: 4, cost: 25000, perDay: 11000, heat: 0.6, desc: 'Subunternehmer, Barlohn, Scheinfirmen.', needsOfficial: 'baustadtrat' },
  { id: 'import', name: 'Container-Logistik', minTier: 5, cost: 60000, perDay: 26000, heat: 1.4, desc: 'Großhandel über Hafen und Spedition.', needsOfficial: 'zoll' }
];
export const RACKET_SLOTS = { 1: 2, 2: 3, 3: 4 }; // nach Wohlstand des Kiezes

// ---------------------------------------------------------------------------
// Tarnfirmen: waschen Schwarzgeld und bringen sauberes Geld
// ---------------------------------------------------------------------------
export const FRONTS = [
  { id: 'spaeti', name: 'Späti 24/7', minTier: 1, costDirty: 4000, costClean: 0, cleanPerDay: 180, launderPerDay: 900, heat: 0.2, neonColor: '#00e5ff', desc: 'Bargeldgeschäft rund um die Uhr. Der erste legale Anker.' },
  { id: 'barber', name: 'Barbershop', minTier: 2, costDirty: 7000, costClean: 2000, cleanPerDay: 350, launderPerDay: 1800, heat: 0.3, neonColor: '#ff9f1c', desc: 'Hohe Kundenfrequenz in bar – ideal zum Waschen.' },
  { id: 'shisha', name: 'Shisha-Bar', minTier: 2, costDirty: 12000, costClean: 4000, cleanPerDay: 600, launderPerDay: 3200, heat: 0.6, neonColor: '#ff2e93', desc: 'Treffpunkt im Milieu mit hohem Umsatz.' },
  { id: 'waschanlage', name: 'Autowaschanlage', minTier: 3, costDirty: 18000, costClean: 12000, cleanPerDay: 900, launderPerDay: 5200, heat: 0.3, neonColor: '#4cc9f0', desc: 'Der Klassiker: Wer zählt schon die Autos?' },
  { id: 'wettbuero', name: 'Wettbüro', minTier: 3, costDirty: 22000, costClean: 15000, cleanPerDay: 1300, launderPerDay: 7000, heat: 0.7, neonColor: '#f4c430', desc: 'Gewinne lassen sich beliebig erfinden.' },
  { id: 'restaurant', name: 'Restaurant', minTier: 3, costDirty: 15000, costClean: 25000, cleanPerDay: 1600, launderPerDay: 5600, heat: 0.2, neonColor: '#e9c46a', desc: 'Seriöse Fassade für Geschäftsessen mit Beamten.' },
  { id: 'autohaus', name: 'Autohaus', minTier: 4, costDirty: 30000, costClean: 60000, cleanPerDay: 3200, launderPerDay: 14000, heat: 0.4, neonColor: '#4895ef', desc: 'Hochpreisige Fahrzeuge, bar bezahlt.' },
  { id: 'club', name: 'Techno-Club', minTier: 4, costDirty: 50000, costClean: 70000, cleanPerDay: 4800, launderPerDay: 18000, heat: 0.8, neonColor: '#b5179e', desc: 'Wochenend-Cashflows, die niemand nachprüfen kann.' },
  { id: 'security', name: 'Sicherheitsfirma', minTier: 4, costDirty: 20000, costClean: 50000, cleanPerDay: 3600, launderPerDay: 9000, heat: 0.1, neonColor: '#94a3b8', desc: 'Legale Verträge mit Bezirk und Messe – und offizielle Uniformen für deine Leute.' },
  { id: 'immobilien', name: 'Immobilien-GmbH', minTier: 5, costDirty: 0, costClean: 250000, cleanPerDay: 14000, launderPerDay: 40000, heat: 0.1, neonColor: '#38d9a9', desc: 'Ganze Häuserblöcke. Das Fundament jeder Dynastie.' }
];

// ---------------------------------------------------------------------------
// Gehaltsliste: Beamte und Politiker (fiktive Personen)
// cost = Antrittsgeld, wage = Zahlung pro Woche (Schwarzgeld)
// ---------------------------------------------------------------------------
export const OFFICIALS = [
  { id: 'streife', name: 'Streifenbeamter', person: 'POK Ralf Dittmann', rank: 'Polizeiabschnitt', minTier: 2, minRespect: 60, cost: 3000, wage: 700, effects: { wantedDecay: 0.3 }, desc: 'Schaut weg und meldet Streifen-Routen. Fahndung sinkt schneller.' },
  { id: 'ordnungsamt', name: 'Sachbearbeiterin Ordnungsamt', person: 'Sabine Krull', rank: 'Bezirksamt', minTier: 2, minRespect: 120, cost: 4500, wage: 900, effects: { frontHeat: -0.4, raidWarn: 0.15 }, desc: 'Kontrollen in deinen Läden werden angekündigt oder fallen aus.' },
  { id: 'zoll', name: 'Zollbeamter', person: 'ZOI Holger Brandt', rank: 'Hauptzollamt Westhafen-Nord', minTier: 3, minRespect: 300, cost: 12000, wage: 2500, effects: { racketMult: 0.15 }, desc: 'Ware passiert den Hafen ungeprüft. Racket-Einnahmen +15 %, schaltet Container-Geschäfte frei.' },
  { id: 'finanzamt', name: 'Betriebsprüferin', person: 'Dr. Ines Wolter', rank: 'Finanzamt für Körperschaften V', minTier: 3, minRespect: 350, cost: 15000, wage: 3000, effects: { launderMult: 0.3 }, desc: 'Prüfungen deiner Firmen gehen glatt durch. Waschkapazität +30 %.' },
  { id: 'lka', name: 'Kommissar beim LKA', person: 'KHK Jens Overbeck', rank: 'LKA 47 – Organisierte Kriminalität', minTier: 3, minRespect: 450, cost: 25000, wage: 5000, effects: { heatGrowth: -0.35, raidWarn: 0.6 }, desc: 'Ein Maulwurf in der Ermittlungsgruppe. Warnt vor Razzien, Akte wächst langsamer.' },
  { id: 'staatsanwalt', name: 'Staatsanwältin', person: 'StA Kerstin Lahm', rank: 'Abteilung Organisierte Kriminalität', minTier: 4, minRespect: 900, cost: 60000, wage: 9000, effects: { heatDaily: -2, jailMult: -0.5 }, high: true, desc: 'Verfahren versanden. Akte sinkt jede Runde, U-Haft deiner Leute halbiert.' },
  { id: 'richter', name: 'Richter am Landgericht', person: 'VRiLG Bernd Achterberg', rank: 'Landgericht Berlin III', minTier: 4, minRespect: 1100, cost: 80000, wage: 11000, effects: { blocksIndictment: true, bailMult: -0.6 }, high: true, desc: 'Anklagen gegen dich scheitern. Kautionen werden billiger.' },
  { id: 'baustadtrat', name: 'Bezirksstadtrat für Bauen', person: 'Frank Liebig', rank: 'Bezirksamt', minTier: 4, minRespect: 1000, cost: 50000, wage: 8000, effects: { frontCost: -0.25, cleanMult: 0.1 }, desc: 'Baugenehmigungen und Ausschreibungen. Tarnfirmen 25 % billiger, schaltet Baustellen-Racket frei.' },
  { id: 'buergermeister', name: 'Bezirksbürgermeister', person: 'Dr. Thomas Reuß', rank: 'Rathaus', minTier: 5, minRespect: 1800, cost: 150000, wage: 18000, effects: { policeMult: -0.3, cleanMult: 0.15 }, high: true, desc: 'Ein ganzer Bezirk sieht weg. Polizeidruck berlinweit –30 %.' },
  { id: 'senat', name: 'Staatssekretär für Inneres', person: 'Carsten Fehling', rank: 'Senatsverwaltung für Inneres und Ordnung', minTier: 5, minRespect: 2500, cost: 300000, wage: 35000, effects: { heatDaily: -4, wantedDecay: 1.0, raidWarn: 0.95 }, high: true, desc: 'Die Polizeiführung bekommt ihre Prioritäten von oben. Razzien gibt es nur noch mit Vorwarnung.' },
  { id: 'abgeordneter', name: 'Bundesabgeordnete', person: 'Annette Vogelsang', rank: 'Deutsches Bundesparlament', minTier: 5, minRespect: 3000, cost: 400000, wage: 40000, effects: { respectDaily: 50, cleanMult: 0.25 }, high: true, desc: 'Staatsaufträge für deine Firmen und politische Rückendeckung.' }
];

// ---------------------------------------------------------------------------
// Ereignisse – effect(engine) gibt den Ergebnistext zurück
// ---------------------------------------------------------------------------
const fmt = eur;

export const EVENTS = [
  {
    id: 'verbundeinsatz', title: 'Verbundeinsatz: Polizei, Zoll & Ordnungsamt', tag: 'RAZZIA',
    when: (e) => e.state.heat >= 30 && e.ownedKieze().some((k) => k.rackets.length > 0),
    desc: 'Polizei, Zoll und Ordnungsamt kontrollieren gleichzeitig Läden in deinen Revieren.',
    choices: [
      { label: 'Bußgelder zahlen und kooperieren', effect: (e) => { const loss = Math.round(e.state.dirtyCash * 0.15); e.state.dirtyCash -= loss; e.addHeat(-12); return t('Bußgelder und sichergestellte Kassen: –{amount}. Die Lage beruhigt sich.', { amount: fmt(loss) }); } },
      { label: 'Anwalt einschalten (5.000 € sauber)', canUse: (e) => e.state.cleanCash >= 5000, effect: (e) => { e.state.cleanCash -= 5000; e.addHeat(-18); e.state.respect += 10; return t('Dein Anwalt ficht die Durchsuchungen an. Akte –18.'); } },
      { label: 'Ware über den Hinterhof retten', effect: (e) => { e.addHeat(10); e.state.respect += 20; return t('Die Ware ist weg, bevor die Beamten im Laden sind. Der Kiez feiert euch – das LKA notiert alles.'); } }
    ]
  },
  {
    id: 'verrat', title: 'Ein Verräter in den eigenen Reihen', tag: 'CREW',
    when: (e) => e.state.crew.some((m) => m.uid !== 'boss' && m.loyal < 45),
    desc: 'Es gibt Gerüchte: Einer deiner Leute redet mit der Polizei.',
    setup: (e) => { const m = e.state.crew.filter((x) => x.uid !== 'boss').sort((a, b) => a.loyal - b.loyal)[0]; return { uid: m.uid, name: m.name }; },
    descFn: (e, d) => t('Es gibt Gerüchte: {name} trifft sich heimlich mit Ermittlern.', { name: d.name }),
    choices: [
      { label: 'Rauswerfen und Spuren verwischen (–20 Respekt)', effect: (e, d) => { e.removeMember(d.uid); e.state.respect = Math.max(0, e.state.respect - 20); e.addHeat(-5); return t('{name} ist raus. Niemand redet mehr über die Sache.', { name: d.name }); } },
      { label: 'Mit Geld zurückgewinnen (3.000 €)', canUse: (e) => e.state.dirtyCash >= 3000, effect: (e, d) => { e.state.dirtyCash -= 3000; const m = e.member(d.uid); if (m) m.loyal = 80; return t('{name} schwört dir neue Treue.', { name: d.name }); } },
      { label: 'Ignorieren', effect: (e) => { e.addHeat(18); return t('Die Ermittler wissen jetzt mehr über deine Organisation. Akte +18.'); } }
    ]
  },
  {
    id: 'rivalen_angebot', title: 'Ein Rivale bittet um ein Gespräch', tag: 'MILIEU',
    when: (e) => e.state.tier >= 2 && e.state.rivals.some((r) => r.alive && r.relation < 0),
    setup: (e) => { const r = e.state.rivals.filter((x) => x.alive && x.relation < 0).sort(() => Math.random() - 0.5)[0]; return { rid: r.id, name: r.name, price: 2000 * e.state.tier }; },
    descFn: (e, d) => t('{name} schlägt über einen Friedensrichter einen Waffenstillstand vor – gegen {price} Ausgleich.', { name: d.name, price: fmt(d.price) }),
    choices: [
      { label: 'Zahlen und Waffenstillstand', canUse: (e, d) => e.state.dirtyCash >= d.price, effect: (e, d) => { e.state.dirtyCash -= d.price; const r = e.rival(d.rid); r.relation = 30; r.war = false; return t('Waffenstillstand mit {name}. Eure Leute gehen sich aus dem Weg.', { name: d.name }); } },
      { label: 'Ablehnen und Stärke zeigen (+30 Respekt)', effect: (e, d) => { const r = e.rival(d.rid); r.relation -= 20; e.state.respect += 30; return t('Du lässt {name} abblitzen. Die Straße hat es gehört.', { name: d.name }); } }
    ]
  },
  {
    id: 'presse', title: 'Investigativ-Journalistin recherchiert', tag: 'PRESSE',
    when: (e) => e.state.tier >= 3,
    desc: 'Eine Reporterin einer großen Berliner Zeitung stellt Fragen über deine Firmen und deine Kontakte ins Rathaus.',
    choices: [
      { label: 'Anwälte schicken Unterlassungserklärungen (10.000 € sauber)', canUse: (e) => e.state.cleanCash >= 10000, effect: (e) => { e.state.cleanCash -= 10000; return t('Die Zeitung zieht den Artikel zurück.'); } },
      { label: 'Ihr „nahelegen“, aufzuhören', effect: (e) => { e.addHeat(15); e.state.respect += 25; return t('Die Recherche endet – aber die Polizei ermittelt jetzt wegen Bedrohung. Akte +15.'); } },
      { label: 'Ignorieren', effect: (e) => { e.addHeat(10); const lost = e.loseRandomOfficial(0.5); return lost ? t('Der Artikel erscheint. {official} lässt dich fallen. Akte +10.', { official: lost }) : t('Der Artikel erscheint. Akte +10.'); } }
    ]
  },
  {
    id: 'nachwuchs', title: 'Nachwuchs will mitmachen', tag: 'KIEZ',
    when: (e) => e.state.tier >= 2 && e.state.crew.length < e.maxCrew(),
    desc: 'Ein paar Jungs aus dem Kiez haben gesehen, was ihr erreicht habt, und wollen dazugehören.',
    choices: [
      { label: 'Einen aufnehmen (kostenlos)', effect: (e) => { const m = e.makeRecruit('schlaeger'); m.loyal = 85; e.state.crew.push(m); return t('{name} ist jetzt dabei.', { name: m.name }); } },
      { label: 'Wegschicken', effect: () => t('Du schickst sie nach Hause. Noch nicht.') }
    ]
  },
  {
    id: 'hochzeit', title: 'Große Hochzeit in der Familie', tag: 'FAMILIE',
    when: (e) => e.state.tier >= 4,
    desc: 'Ein Neffe heiratet. Halb Berlin erwartet eine Einladung – auch Leute aus Politik und Verwaltung.',
    choices: [
      { label: 'Prunkvoll feiern (40.000 € sauber, +150 Respekt)', canUse: (e) => e.state.cleanCash >= 40000, effect: (e) => { e.state.cleanCash -= 40000; e.state.respect += 150; Object.values(e.state.officials).forEach((o) => { o.loyal = Math.min(100, o.loyal + 20); }); return t('Ein Fest, über das die ganze Stadt redet. Deine Beamten sind dir noch enger verbunden.'); } },
      { label: 'Im kleinen Kreis (+20 Respekt)', effect: (e) => { e.state.respect += 20; return t('Eine ruhige Feier unter Familie.'); } }
    ]
  },
  {
    id: 'tipp', title: 'Insider-Tipp', tag: 'TIPP',
    when: (e) => e.state.tier >= 2,
    desc: 'Ein Bekannter aus der Logistikbranche bietet dir Route und Zeitplan eines Werttransports an.',
    choices: [
      { label: 'Kaufen (2.500 €) – nächster Raub bringt +50 %', canUse: (e) => e.state.dirtyCash >= 2500, effect: (e) => { e.state.dirtyCash -= 2500; e.state.nextRaubBonus = 1.5; return t('Der Tipp ist bezahlt. Der nächste Raub lohnt sich doppelt.'); } },
      { label: 'Ablehnen', effect: () => t('Du traust dem Typen nicht.') }
    ]
  }
];

// Tipp vom Maulwurf vor einer Razzia (wird direkt von der Engine aufgebaut)
export const RAID_WARNING = {
  id: 'razzia_warnung', title: 'Tipp vom Maulwurf: Razzia steht bevor', tag: 'WARNUNG'
};

export const INDICTMENT = {
  id: 'anklage', title: 'Haftbefehl gegen dich', tag: 'JUSTIZ'
};

// ---------------------------------------------------------------------------
// Übersetzung (nur bei LANG === 'en'; Schlüssel sind die deutschen Texte)
// ---------------------------------------------------------------------------
localize(DISTRICTS, ['landmark', 'description']);
localize(RIVALS, ['type', 'bio']);
localize(TIERS, ['name', 'subtitle', 'description']);
localize(CREW_ROLES, ['name', 'desc']);
CREW_NICKS.forEach((n, i) => { CREW_NICKS[i] = t(n); });
localize(CREW_OPS, ['name', 'desc']);
localize(RACKETS, ['name', 'desc']);
localize(FRONTS, ['name', 'desc']);
localize(OFFICIALS, ['name', 'rank', 'desc']);
localize(EVENTS, ['title', 'tag', 'desc']);
EVENTS.forEach((ev) => localize(ev.choices, ['label']));
localize([RAID_WARNING, INDICTMENT], ['title', 'tag']);
