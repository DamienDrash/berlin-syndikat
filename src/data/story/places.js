// Feste Schauplätze. Breite und Länge zeigen auf eine Straße in der Nähe; im Spiel rückt der Punkt auf den
// nächsten Straßenpunkt (meetingPoint). tests/story.test.js prüft das für jeden Ort an den echten Kacheln.
const p = (lat, lon, de, en = de) => ({ lat, lon, name: [de, en] });

// Hassans erste Runde führt in die Steuerung ein und spielt deshalb da, wo man anfängt: rund um die Sonnenallee
// an den genannten Punkten, in allen anderen Startkiezen im Abstand home (Meter Ost, Süd) von der Kiezmitte.
// near nennt eigene Abstände für Kieze, in denen dort Park, Bahn oder Wasser liegt.
const nah = (lat, lon, home, de, en = de, near = {}) => ({ ...p(lat, lon, de, en), home, near });

export const PLACES = {
  intro_hassan: nah(52.4822, 13.4392, [50, -40], 'Hassan', 'Hassan', { treptower_park: [-87, -226] }),
  intro_kowalke: nah(52.4838, 13.4389, [40, -230], 'Bei Frau Kowalke', 'Frau Kowalke\'s place', { weissensee: [171, -222] }),
  intro_yusuf: nah(52.4893, 13.4302, [-420, -480], 'Bei Yusuf', 'Yusuf\'s place', { wannsee: [-261, 282], koepenick: [344, 328] }),
  intro_brandt: nah(52.4808, 13.4372, [-170, 130], 'Bei Herrn Brandt', 'Herr Brandt\'s place', { treptower_park: [-262, 228] }),
  // Neukölln und Kreuzberg
  hassan_kiosk: p(52.4822, 13.4392, 'Hassans Kiosk, Sonnenallee', 'Hassan\'s kiosk, Sonnenallee'),
  hassan_hof: p(52.4829, 13.4378, 'Hof hinter dem Kiosk', 'Yard behind the kiosk'),
  weserstrasse: p(52.4853, 13.4352, 'Weserstraße'),
  elbestrasse: p(52.4838, 13.4389, 'Elbestraße'),
  richardplatz: p(52.4738, 13.4440, 'Richardplatz'),
  donaustrasse: p(52.4808, 13.4372, 'Donaustraße'),
  hermannplatz: p(52.4868, 13.4246, 'Hermannplatz'),
  hasenheide: p(52.4872, 13.4165, 'Hasenheide'),
  reuterplatz: p(52.4893, 13.4302, 'Reuterplatz'),
  maybachufer: p(52.4926, 13.4300, 'Maybachufer'),
  karl_marx_str: p(52.4770, 13.4395, 'Karl-Marx-Straße'),
  karl_marx_nord: p(52.4843, 13.4283, 'Karl-Marx-Straße, Ecke Hermannplatz', 'Karl-Marx-Straße, near Hermannplatz'),
  werkstatt: p(52.4690, 13.4320, 'Werkstatt, Hermannstraße', 'Garage, Hermannstraße'),
  oranienplatz: p(52.5023, 13.4157, 'Oranienplatz'),
  aziz_lokal: p(52.4990, 13.4262, 'Restaurant von Onkel Aziz', 'Uncle Aziz\'s restaurant'),
  aziz_haus: p(52.4965, 13.4215, 'Wohnung von Onkel Aziz', 'Uncle Aziz\'s flat'),
  goerli_nord: p(52.4982, 13.4365, 'Görlitzer Park'),
  schlesisches_tor: p(52.5010, 13.4418, 'Schlesisches Tor'),
  oberbaum_west: p(52.5006, 13.4432, 'Oberbaumbrücke, Kreuzberger Seite', 'Oberbaumbrücke, Kreuzberg side'),
  oberbaum_ost: p(52.5035, 13.4470, 'Oberbaumbrücke, Friedrichshainer Seite', 'Oberbaumbrücke, Friedrichshain side'),
  warschauer: p(52.5070, 13.4490, 'Warschauer Straße'),
  boxi: p(52.5108, 13.4590, 'Boxhagener Platz'),
  ostbahnhof: p(52.5100, 13.4330, 'Ostbahnhof'),
  kotti: p(52.4993, 13.4183, 'Kottbusser Tor'),

  // Tempelhof, Schöneberg, Treptow, Köpenick
  taxizentrale: p(52.4845, 13.3870, 'Taxizentrale, Platz der Luftbrücke', 'Taxi office, Platz der Luftbrücke'),
  schoeneberg_rathaus: p(52.4846, 13.3440, 'Rathaus Schöneberg'),
  suedkreuz: p(52.4756, 13.3650, 'Südkreuz'),
  gewahrsam: p(52.4760, 13.3853, 'Tempelhofer Damm'),
  treptow_laube: p(52.4835, 13.4760, 'Kleingärten am Treptower Park', 'Allotments by Treptower Park'),
  treptow_ufer: p(52.4898, 13.4690, 'Treptower Park'),
  schoeneweide: p(52.4590, 13.5080, 'Schöneweide'),
  adlershof: p(52.4330, 13.5400, 'Adlershof, altes Flugfeld', 'Adlershof, the old airfield'),
  adlershof_2: p(52.4290, 13.5290, 'Adlershof, Windkanal', 'Adlershof, wind tunnel'),
  adlershof_3: p(52.4350, 13.5300, 'Adlershof, Rudower Chaussee'),
  adlershof_4: p(52.4372, 13.5450, 'Adlershof, Bahnhof', 'Adlershof, station'),
  koepenick: p(52.4457, 13.5748, 'Altstadt Köpenick', 'Köpenick old town'),
  koepenick_werft: p(52.4474, 13.5785, 'Bootswerft in Köpenick', 'Boatyard in Köpenick'),
  mueggelsee: p(52.4465, 13.6250, 'Müggelsee, Friedrichshagen'),
  plaenterwald: p(52.4796, 13.4838, 'Plänterwald'),

  // Mitte, Wedding, Pankow
  landgericht: p(52.5188, 13.4155, 'Landgericht, Littenstraße', 'Regional court, Littenstraße'),
  alex: p(52.5210, 13.4155, 'Alexanderplatz'),
  charite: p(52.5250, 13.3780, 'Charité'),
  grosser_stern: p(52.5145, 13.3520, 'Großer Stern'),
  tiergarten_sued: p(52.5095, 13.3600, 'Tiergarten, Südrand', 'Tiergarten, southern edge'),
  neuer_see: p(52.5136, 13.3425, 'Tiergarten, am Neuen See', 'Tiergarten, by the Neuer See'),
  westhafen: p(52.5385, 13.3440, 'Westhafen'),
  westhafen_halle: p(52.5400, 13.3390, 'Lagerhalle am Westhafen', 'Warehouse at Westhafen'),
  moabit: p(52.5263, 13.3416, 'Turmstraße'),
  boxkeller: p(52.5480, 13.3590, 'Kalles Boxkeller, Wedding', 'Kalle\'s boxing basement, Wedding'),
  leopoldplatz: p(52.5464, 13.3593, 'Leopoldplatz'),
  gesundbrunnen: p(52.5490, 13.3880, 'Gesundbrunnen'),
  mauerpark_sued: p(52.5408, 13.4070, 'Mauerpark, Südrand', 'Mauerpark, southern edge'),
  seestrasse: p(52.5497, 13.3553, 'Müllerstraße, kurz vor der Seestraße', 'Müllerstraße, just before Seestraße'),
  tiergarten_weg: p(52.5140, 13.3465, 'Tiergarten, Weg am Neuen See', 'Tiergarten, path by Neuer See'),
  mauerpark: p(52.5420, 13.4030, 'Mauerpark'),
  eberswalder: p(52.5412, 13.4120, 'Eberswalder Straße'),
  kollwitzplatz: p(52.5362, 13.4175, 'Kollwitzplatz'),
  bernauer: p(52.5375, 13.3960, 'Bernauer Straße'),
  weissensee: p(52.5530, 13.4650, 'Weißensee'),
  tuer_club: p(52.5085, 13.4440, 'Clubtür an der Revaler Seite', 'Club door off Revaler Straße'),

  // Lichtenberg, Marzahn
  herzbergstrasse: p(52.5262, 13.4960, 'Halle in der Herzbergstraße', 'Warehouse on Herzbergstraße'),
  lichtenberg_bhf: p(52.5105, 13.4985, 'Bahnhof Lichtenberg', 'Lichtenberg station'),
  ivo_stand: p(52.5290, 13.5330, 'Ivos Schießstand, Springpfuhl', 'Ivo\'s shooting range, Springpfuhl'),
  marzahn: p(52.5445, 13.5455, 'Marzahner Promenade'),
  hohenschoenhausen: p(52.5540, 13.5040, 'Hohenschönhausen'),

  // Norden und Westen
  mv: p(52.6000, 13.3570, 'Märkisches Viertel'),
  mv_hof: p(52.5985, 13.3530, 'Hof im Märkischen Viertel', 'Courtyard in Märkisches Viertel'),
  archiv: p(52.5790, 13.3190, 'Archiv am Eichborndamm', 'Archive on Eichborndamm'),
  tegel: p(52.5880, 13.2880, 'Alt-Tegel'),
  savignyplatz: p(52.5053, 13.3220, 'Savignyplatz'),
  nollendorf: p(52.4993, 13.3535, 'Nollendorfplatz'),
  nollendorf_sued: p(52.4968, 13.3548, 'Winterfeldtplatz'),
  spandau_nord: p(52.5412, 13.2065, 'Spandau, nördlich der Altstadt', 'Spandau, north of the old town'),
  // Schauplätze der Coups
  coup_kutschi: p(52.5640, 13.3288, 'Kurt-Schumacher-Platz'),
  coup_halensee: p(52.4966, 13.2905, 'Halensee, an der Stadtautobahn', 'Halensee, by the city motorway'),
  coup_westend: p(52.5068, 13.2810, 'Messedamm'),
  coup_umladen: p(52.5008, 13.2745, 'Am Eichkamp', 'By the Eichkamp estate'),
  coup_kudamm: p(52.5008, 13.3130, 'Auktionshaus am Kurfürstendamm', 'Auction house on Kurfürstendamm'),
  kanzlei: p(52.5020, 13.3225, 'Kanzlei am Kurfürstendamm', 'Law office on Kurfürstendamm'),
  parkhaus: p(52.5030, 13.3345, 'Parkhaus am Kurfürstendamm', 'Car park off Kurfürstendamm'),
  charlottenburg_schloss: p(52.5190, 13.2950, 'Schloss Charlottenburg', 'Charlottenburg Palace'),
  spandau: p(52.5367, 13.2035, 'Altstadt Spandau', 'Spandau old town'),
  staaken: p(52.5330, 13.1450, 'Stadtgrenze bei Staaken', 'City limits near Staaken'),
  heerstrasse: p(52.5120, 13.2100, 'Heerstraße'),
  zehlendorf_villa: p(52.4340, 13.2450, 'Villa in Zehlendorf', 'Villa in Zehlendorf'),
  zehlendorf: p(52.4335, 13.2590, 'Zehlendorf Mitte'),
  schlossstrasse: p(52.4600, 13.3250, 'Schloßstraße')
};
