// Dauerhafte Folgen der Geschichten. mods wirken wie die der Beamten (GameEngine.mods), daily je Runde.
export const PERKS = {
  zwoelf_meinungen: {
    name: ['Zwölf Meinungen', 'Twelve opinions'], desc: ['Zwölf Bezirke im Bauch. Du hältst mehr aus und bist schneller zu Fuß.', 'Twelve districts in your belly. You can take more and you are faster on foot.'],
    mods: { hp: 25, foot: 0.06 }
  },
  gruene_welle: {
    name: ['Grüne Welle', 'Green wave'], desc: ['Du weißt, wann jede Ampel umspringt. Verfolger verlieren dich schneller.', 'You know when every light will change. Pursuers lose you faster.'],
    mods: { wantedDecay: 0.1 }
  },
  alte_fahrkarte: {
    name: ['Die alte Fahrkarte', 'The old ticket'], desc: ['Gilt bis auf Weiteres. Taxifahrer sehen sie an und wollen kein Geld.', 'Valid until further notice. Taxi drivers look at it and won\'t take your money.'],
    mods: { freeTaxi: true }
  },
  neukoelln_schweigt: {
    name: ['Neukölln schweigt', 'Neukölln keeps quiet'], desc: ['Aus Neukölln kommen kaum noch Hinweise bei der Polizei an.', 'Hardly any tips reach the police from Neukölln.'],
    mods: { heatDaily: -0.6, wantedDecay: 0.08 }
  },
  hassans_heft: {
    name: ['Hassans Heft', 'Hassan\'s ledger'], desc: ['Die Schulden der Sonnenallee gehören dir. Es kommt laufend Geld herein.', 'Sonnenallee\'s debts belong to you. The money keeps coming in.'],
    daily: { dirty: 180 }, mods: { heatDaily: 0.3 }
  },
  funk_47: {
    name: ['Funk von Wagen 47', 'Car 47\'s radio'], desc: ['Du hörst den Taxifunk mit und verlierst Verfolger schneller.', 'You listen in on the taxi radio and shake pursuers faster.'],
    mods: { wantedDecay: 0.12 }
  },
  dragans_dank: {
    name: ['Dragans Dank', 'Dragan\'s thanks'], desc: ['Dragan zahlt dir für jeden Wagen etwas mehr.', 'Dragan pays you a little more for every car.'],
    mods: { chopMult: 0.12 }
  },
  jugendtreff: {
    name: ['Kalles Jugendtreff', 'Kalle\'s youth club'], desc: ['Der Keller kostet jede Runde Geld. Deine Leute sind stolz darauf und bleiben treu.', 'The basement costs money every round. Your people are proud of it and stay loyal.'],
    daily: { cost: 60 }, mods: { crewLoyal: 1, respectDaily: 1 }
  },
  kampfgrube: {
    name: ['Die Grube', 'The Pit'], desc: ['Verbotene Kämpfe bringen viel Schwarzgeld und Ärger.', 'Illegal fights bring in plenty of dirty money, and trouble.'],
    daily: { dirty: 420 }, mods: { heatDaily: 0.8 }
  },
  lenas_wort: {
    name: ['Lenas Wort', 'Lena\'s word'], desc: ['Lena gibt dir ihre besten Preise. Deals bringen mehr.', 'Lena gives you her best prices. Deals pay more.'],
    mods: { dealMult: 0.15 }
  },
  revierkrieg_ware: {
    name: ['Untergeschobene Ware', 'Planted goods'], desc: ['Die Ware liegt bei den Rivalen. Sie sind geschwächt und wissen nicht genau, wem sie das verdanken.', 'The goods are with your rivals. They are weaker, and not quite sure whom to thank.'],
    mods: { heatDaily: 0.2 }
  },
  leere_kisten: {
    name: ['Leere Kisten', 'Empty crates'], desc: ['Ivos Lager gibt es nicht mehr. Keine Rabatte, aber auch weniger Fragen.', 'Ivo\'s stock is gone. No discounts, but fewer questions too.'],
    mods: { heatDaily: -0.8 }
  },
  ivos_lager: {
    name: ['Ivos Lager', 'Ivo\'s stockroom'], desc: ['Das Lager gehört dir. Es wirft Geld ab und wiegt schwer in der Akte.', 'The stockroom is yours. It makes money and weighs on your file.'],
    daily: { dirty: 520 }, mods: { heatDaily: 0.9 }
  },
  wiederaufnahme: {
    name: ['Wiederaufnahme', 'Retrial'], desc: ['Du hast einem Unschuldigen seinen Namen zurückgegeben. Das spricht sich herum.', 'You gave an innocent man his name back. Word gets around.'],
    mods: { respectDaily: 3 }
  },
  sommerfelds_schuld: {
    name: ['Sommerfelds Schuld', 'Sommerfeld\'s debt'], desc: ['Sommerfeld verteidigt dich bei jeder Anklage umsonst.', 'Sommerfeld defends you for free against every charge.'],
    mods: { lawyerFree: true, jailMult: -0.15 }
  },
  aziz_friede: {
    name: ['Der erneuerte Friede', 'The peace renewed'], desc: ['Die Gruppen halten sich an die alte Abmachung. Überfälle auf deine Kieze werden seltener.', 'The crews honour the old agreement. Attacks on your turf become rarer.'],
    mods: { rivalCalm: 0.35, respectDaily: 2 }
  },
  aziz_bruch: {
    name: ['Der gebrochene Friede', 'The peace broken'], desc: ['Es gibt keine Abmachung mehr. Alle fürchten dich, und alle rüsten auf.', 'There is no agreement any more. Everyone fears you, and everyone is arming.'],
    mods: { rivalCalm: -0.25, racketMult: 0.12 }
  },
  overbeck_frei: {
    name: ['Overbeck ist raus', 'Overbeck is out'], desc: ['Die zweite Akte ist Asche. Niemand warnt dich mehr, aber niemand hat dich in der Hand.', 'The second file is ash. Nobody warns you any more, but nobody owns you either.'],
    mods: { heatDaily: -0.4 }
  },
  overbeck_gedeckt: {
    name: ['Overbeck steht zu dir', 'Overbeck stands by you'], desc: ['Du hast ihn gedeckt. Vor Razzien klingelt jetzt dein Telefon.', 'You covered for him. Your phone rings before the raids do.'],
    mods: { raidWarn: 0.25, heatDaily: -0.3 }
  },
  overbeck_leine: {
    name: ['Overbeck an der Leine', 'Overbeck on a leash'], desc: ['Du hast seine Akte. Er tut, was du sagst, und er vergisst es dir nie.', 'You have his file. He does as you say, and he will never forgive it.'],
    mods: { heatGrowth: -0.12, wantedDecay: 0.1 }
  }
};
