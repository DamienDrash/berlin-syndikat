// Wochenmärkte, Feste, feste Ausstattung der Kieze und Leute vom Schwarzmarkt. Alles hängt an der Spieluhr:
// Tag 1 ist ein Montag, der Festkalender läuft in 28 Tagen einmal durch.
export const YEAR = 28;

// days: 1 = Montag … 7
export const MARKETS = [
  { at: 'maybachufer', days: [2, 5], hours: [9, 18], stalls: 7, name: ['Markt am Maybachufer', 'Market on Maybachufer'] },
  { at: 'boxi', days: [6], hours: [9, 16], stalls: 6, name: ['Wochenmarkt am Boxhagener Platz', 'Weekly market on Boxhagener Platz'] },
  { at: 'kollwitzplatz', days: [4, 6], hours: [10, 17], stalls: 6, name: ['Markt am Kollwitzplatz', 'Market on Kollwitzplatz'] },
  { at: 'mauerpark', days: [7], hours: [10, 18], stalls: 7, flea: true, name: ['Flohmarkt am Mauerpark', 'Flea market by Mauerpark'] },
  { at: 'hermannplatz', days: [1, 3, 4], hours: [10, 18], stalls: 4, name: ['Markt am Hermannplatz', 'Market on Hermannplatz'] },
  { at: 'leopoldplatz', days: [2, 5], hours: [9, 15], stalls: 5, name: ['Markt am Leopoldplatz', 'Market on Leopoldplatz'] },
  { at: 'spandau', days: [3, 6], hours: [8, 14], stalls: 5, name: ['Markt in der Spandauer Altstadt', 'Market in Spandau old town'] },
  { at: 'marzahn', days: [2, 4], hours: [9, 16], stalls: 5, name: ['Markt an der Marzahner Promenade', 'Market on Marzahner Promenade'] }
];

// from / to: Tag im Festjahr (1–28)
export const FEASTS = [
  { id: 'kiezfest', from: 3, to: 4, hours: [14, 24], spots: ['reuterplatz', 'boxi', 'kotti'], music: 'beats', name: ['Kiezfest', 'Neighbourhood party'],
    news: ['Kiezfest! Zwei Tage lang gibt es Musik und Dinge vom Grill, die niemand genauer erklärt.', 'Neighbourhood party! Two days of music and grilled things nobody explains in detail.'] },
  { id: 'fluss', from: 10, to: 11, hours: [12, 23], spots: ['maybachufer', 'treptow_ufer', 'koepenick'], music: 'swing', name: ['Uferfest', 'Riverside festival'],
    news: ['Uferfest an Spree und Kanal. Die Wasserschutzpolizei bittet, nicht mit Sofas zu fahren.', 'Riverside festival on the Spree and canal. Water police ask you not to sail on sofas.'] },
  { id: 'laternen', from: 17, to: 18, hours: [16, 23], spots: ['richardplatz', 'spandau', 'kollwitzplatz'], music: 'tape', name: ['Laternenfest', 'Lantern festival'],
    news: ['Laternenfest. Wer keine Laterne hat, bekommt eine. Wer zwei hat, wird gefragt, woher.', 'Lantern festival. No lantern? You get one. Two lanterns? You get questions.'] },
  { id: 'lichter', from: 24, to: 26, hours: [15, 24], spots: ['alex', 'charlottenburg_schloss', 'hermannplatz'], music: 'schlager', name: ['Lichtermarkt', 'Market of lights'],
    news: ['Der Lichtermarkt hat geöffnet. Der Punsch ist heiß, der Glühweinstand kassiert nur bar.', 'The market of lights is open. The punch is hot and the stall takes cash only.'] }
];

// Feste Ausstattung nach Art des Kiezes; tone: Klangbild in der Nähe
export const SETS = [
  { tone: 'spaeti', at: ['weserstrasse', 'elbestrasse', 'schlesisches_tor', 'warschauer', 'eberswalder', 'moabit', 'karl_marx_str'], kits: ['bench', 'coolbox', 'bottles', 'bench'] },
  { tone: 'werkstatt', at: ['herzbergstrasse', 'werkstatt', 'westhafen_halle', 'schoeneweide', 'suedkreuz'], kits: ['tyres', 'toolbox', 'barrels', 'tyres'] },
  { tone: 'ufer', at: ['maybachufer', 'treptow_ufer', 'koepenick_werft', 'mueggelsee', 'tegel', 'neuer_see'], kits: ['angler', 'canoe', 'bench'] },
  { tone: 'platte', at: ['marzahn', 'mv', 'mv_hof', 'hohenschoenhausen', 'lichtenberg_bhf', 'ivo_stand'], kits: ['washing', 'pingpong', 'bench'] },
  { tone: 'platz', at: ['richardplatz', 'savignyplatz', 'zehlendorf', 'spandau', 'schlossstrasse'], kits: ['flowers', 'bench', 'chess'] }
];

// Je Bezirk eine Person, die An- und Verkauf ohne Quittung betreibt
export const TRADERS = {
  mitte: 'gesundbrunnen', friedrichshain_kreuzberg: 'goerli_nord', neukoelln: 'donaustrasse', charlottenburg_wilmersdorf: 'parkhaus', pankow: 'weissensee',
  tempelhof_schoeneberg: 'suedkreuz', treptow_koepenick: 'schoeneweide', lichtenberg: 'lichtenberg_bhf', marzahn_hellersdorf: 'marzahn', reinickendorf: 'archiv', spandau: 'heerstrasse', steglitz_zehlendorf: 'schlossstrasse'
};

export const yearDay = (day) => ((day - 1) % YEAR) + 1;
export const feastOn = (day) => FEASTS.find((f) => yearDay(day) >= f.from && yearDay(day) <= f.to) || null;
export const inHours = ([a, b], h) => h >= a && h < b;
export const marketsOn = (day, hour = null) => MARKETS.filter((m) => m.days.includes(((day - 1) % 7) + 1) && (hour === null || inHours(m.hours, hour)));
