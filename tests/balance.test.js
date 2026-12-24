// Balance-Simulation: ein Computerspieler ohne Geldspritzen.
// Läuft nur mit BALANCE=1 (npm run sim:balance), weil sie zufallsabhängig und langsam ist.
import { describe, it } from 'vitest';
import { FRONTS, OFFICIALS, TIERS } from '../src/data/gameCatalog.js';
import { ARCS, PLACES } from '../src/data/story/index.js';
import * as CREW from '../src/data/crew/index.js';
import * as COUPS from '../src/data/coups/index.js';
import { makeEngine, autoEvents, playChapter } from './helpers.js';

const SEC_PER_DAY = 1.6 * 24;
const MISSIONS_PER_DAY = 0.4;     // ein Auftrag dauert real 1–3 Minuten
const SUCCESS = 0.85;

function playDay(engine) {
  const s = engine.state;
  // Aufträge
  if (!engine.isJailed() && Math.random() < MISSIONS_PER_DAY) {
    const offers = engine.openOffers().filter((o) => engine.canStartMission(o.uid).ok)
      .sort((a, b) => engine.offerPay(b) - engine.offerPay(a));
    const o = offers[0];
    if (o) {
      const st = engine.startMission(o.uid);
      if (st && st.ok !== false && engine.activeJob) {
        if (Math.random() < SUCCESS) engine.completeMission(o.uid, o.kiezId, []);
        else engine.failMission(o.uid, Math.random() < 0.3 ? 'Festnahme' : 'gescheitert');
      }
    }
  }
  // Geschichten (STORIES=1): etwa ein Kapitel auf vier Aufträge, Antworten zufällig
  if (process.env.STORIES && !engine.isJailed() && !engine.activeJob && Math.random() < 0.1) {
    const open = engine.story.open();
    const arc = open[Math.floor(Math.random() * open.length)];
    if (arc) {
      if (engine.story.status(arc) === 'wartet') { const m = engine.story.waitFor(arc); if (m !== null && m < 1440) engine.skipMinutes(m + 1); }
      const run = engine.story.begin(arc.id);
      if (run && playChapter(engine, run, (n) => Math.floor(Math.random() * n))) engine.completeMission('story', null, []);
    }
  }
  // Crew: ab und zu ein Gespräch; mit STORIES=1 auch persönliche Aufträge
  if (!engine.crewLife.data) engine.crewLife.load(CREW);
  engine.crewLife.ensure();
  if (Math.random() < 0.15) {
    const b = engine.crewLife, m = b.people.slice().sort((x, y) => Boolean(y.per.worry) - Boolean(x.per.worry) || x.loyal - y.loyal)[0];
    if (m) { b.talked(m); if (m.per.worry) b.settle(m, 'zuhoeren'); }
    const q = process.env.STORIES && !engine.activeJob && !engine.isJailed() && b.people.find((x) => b.questOpen(x));
    if (q && Math.random() < 0.3) { const run = b.begin(q.uid); if (run && playChapter(engine, { job: run.job, from: 0 }, (n) => Math.floor(Math.random() * n))) engine.completeMission('crew', null, []); }
  }
  // Coups (COUPS=1): alle paar Tage den besten offenen, samt Ausspähen
  if (process.env.COUPS && !engine.isJailed() && !engine.activeJob && Math.random() < 0.07) {
    if (!engine.coups.data) engine.coups.load(COUPS);
    const c = engine.coups.available()[0];
    if (c) engine.coups.auto(c.id, ['leise', 'laut', 'getarnt'][Math.floor(Math.random() * 3)]);
  }
  // Kieze sichern / angreifen
  s.kieze.filter((k) => !k.owner && k.inf >= 100).forEach((k) => { const r = engine.claimKiez(k.id); if (process.env.DIAG && !r.ok) console.log('claim', k.id, r.msg); });
  if (s.tier >= 2) {
    // Kein einziger Kiez: die acht Stärksten vom Dealen abziehen, statt mit dem Rest auf eine gute Gelegenheit zu warten
    if (!engine.ownedKieze().length) {
      s.crew.filter((m) => m.uid !== 'boss' && ['frei', 'aufgabe'].includes(m.status)).sort((a, c) => c.kampf - a.kampf).slice(0, 8)
        .forEach((m) => { if (m.status === 'aufgabe') engine.clearTask(m.uid, true); });
    }
    const t = s.kieze.filter((k) => k.owner && k.owner !== 'player' && !(engine.rival(k.owner)?.relation >= 25 && !engine.rival(k.owner).war))
      .map((k) => ({ k, pv: engine.attackPreview(k.id) })).sort((a, b) => b.pv.chance - a.pv.chance)[0];
    if (process.env.DIAG && s.day % 50 === 0) console.log('DIAG Tag', s.day, 'best', t && t.k.id, t && t.pv.chance.toFixed(2), 'team', t && t.pv.team.length, 'inf', s.kieze.filter((k) => !k.owner || k.owner === 'player').map((k) => k.id + ':' + Math.round(k.inf) + (k.owner ? 'P' : '')).join(' '));
    if (t && t.pv.chance > 0.45 && t.pv.team.length >= engine.minAttackTeam()) { const r = engine.attackKiez(t.k.id); if (process.env.DIAG) console.log('attack', r.ok, r.msg.slice(0, 60)); }
  }
  // Fehlt zum Sieg nur noch, was Verbündete halten: Bündnis lösen, wie es das Spiel vorschlägt
  if (s.tier >= 5 && engine.ownedKieze().length < 33 && s.kieze.every((k) => k.owner === 'player' || engine.rival(k.owner)?.relation >= 25)) {
    const r = s.rivals.find((x) => x.alive && x.allied);
    if (r) engine.rivalAction(r.id, 'breakAlliance');
  }
  // Leute: nur einstellen, wenn eine Woche Lohn gedeckt ist
  const daily = engine.getDailySummary();
  const burn = daily.crewWages + daily.officialWages + daily.upkeep + daily.overhead;
  (s.recruits || []).slice().forEach((r) => {
    if (s.crew.length >= 8 + s.tier * 8) return;
    const cost = engine.recruitCost(r);
    // Löhne gehen notfalls auch vom sauberen Konto ab, nur das Handgeld muss schwarz da sein
    if (s.dirtyCash >= cost && s.dirtyCash + s.cleanCash - cost > burn * 7 + 500 && s.respect >= (r.minRespect || 0)) engine.hireRecruit(r.uid);
  });
  // Aufgaben verteilen
  const ks = engine.ownedKieze();
  const home = ks[0] ? ks[0].id : s.homeKiezId;
  // Reserve für Angriffe frei lassen; ein Teil dealt im aussichtsreichsten freien Kiez
  const target = s.kieze.filter((k) => !k.owner).sort((a, b) => b.inf - a.inf)[0];
  const freeCrew = s.crew.filter((m) => m.uid !== 'boss' && m.status === 'frei');
  freeCrew.slice(engine.minAttackTeam() + 1).forEach((m, i) => {
    if (target && i % 3 === 0 && engine.assignTask(m.uid, 'dealen', target.id).ok) return;
    const opts = i % 4 === 3 && ks.length ? ['wache'] : ['dealen', 'schutzgeld', 'autoklau', 'rotlicht', 'ueberfall'];
    for (const tk of opts) if (engine.assignTask(m.uid, tk, ks.length ? ks[i % ks.length].id : home).ok) break;
  });
  // Firmen und Beamte
  FRONTS.forEach((f) => {
    if (s.fronts.length >= 8) return;
    if (s.fronts.some((x) => (x.type || x.frontId || x.defId) === f.id)) return;
    const c = engine.frontCost(f);
    if (s.dirtyCash > c.dirty + burn * 5 && s.cleanCash >= c.clean) engine.buyFront(f.id, ks[0] ? ks[0].id : s.homeKiezId);
  });
  OFFICIALS.forEach((o) => {
    if (s.officials[o.id]) return;
    const cost = engine.officialCost(o);
    if (s.dirtyCash >= cost && s.dirtyCash + s.cleanCash > cost + burn * 5) engine.approachOfficial(o.id);
  });
  engine.upgradeTier();
  for (let h = 0; h < 24; h++) {
    engine._advanceHour();
    if (engine.activeEvent && engine.cb.onEvent) engine.cb.onEvent(engine.activeEvent);
  }
}

describe.runIf(process.env.BALANCE)('Balance', () => {
  it('Zeit bis zu jeder Stufe', async () => {
    const RUNS = Number(process.env.RUNS || 6);
    const MAX_DAYS = Number(process.env.DAYS || 900);
    const results = [], gaps = {};
    for (let r = 0; r < RUNS; r++) {
      await new Promise((done) => setImmediate(done));   // Vitest zwischendurch zu Wort kommen lassen
      const { engine } = makeEngine({ background: ['schlaeger', 'dealer', 'taxifahrer', 'ex_soldat'][r % 4] });
      if (process.env.STORIES) engine.story.attach({ ARCS, PLACES });
      autoEvents(engine);
      // Haftbefehl wie ein vernünftiger Spieler: Kanzlei, sonst stellen (nicht endlos untertauchen)
      const ae = engine.cb.onEvent;
      engine.cb.onEvent = () => {
        const ev = engine.activeEvent;
        if (ev && ev.id === 'anklage') {
          const c = ev.choices.find((x) => !x.canUse || x.canUse(engine));
          const pickC = c && c.canUse ? c : ev.choices[2];
          try { pickC.effect(engine); } catch { /* egal */ }
          engine.activeEvent = null;
          return;
        }
        ae();
      };
      const reached = { 1: 1 };
      let broke = 0;
      for (let d = 0; d < MAX_DAYS && !engine.state.victory; d++) {
        playDay(engine);
        if (!reached[engine.state.tier]) reached[engine.state.tier] = engine.state.day;
        if (engine.state.dirtyCash < 0) broke += 1;
        if (process.env.LUECKEN && !engine.state.victory) engine.tierChecklist().filter((c) => !c.ok).forEach((c) => { const k = `${engine.state.tier} ${c.label}`; gaps[k] = (gaps[k] || 0) + 1; });
        if (process.env.TRACE && d % 100 === 0) { const st = engine.state; const ch = engine.tierCheck ? engine.tierCheck() : null; console.log('T', st.day, 'tier', st.tier, 'resp', Math.round(st.respect), 'crew', st.crew.length, 'kieze', engine.ownedKieze().length, 'dirty', Math.round(st.dirtyCash), ch ? JSON.stringify(ch).slice(0, 200) : ''); }
      }
      const s = engine.state;
      results.push({ bg: s.player.background, reached, tier: s.tier, day: s.day, kieze: engine.ownedKieze().length, crew: s.crew.length, fronts: s.fronts.length, officials: Object.keys(s.officials).length, cash: Math.round(s.dirtyCash + s.cleanCash), heat: Math.round(s.heat), broke, victory: s.victory, open: s.victory ? '' : JSON.stringify({ resp: Math.round(s.respect), dirty: Math.round(s.dirtyCash), clean: Math.round(s.cleanCash), rivals: s.rivals.filter((r) => r.alive).length, check: engine.tierChecklist().filter((c) => !c.ok) }).slice(0, 700), chapters: Object.values(s.story.arcs).reduce((n, x) => n + x.ch, 0), missions: s.stats.missions, arrests: s.stats.arrests });
    }
    const fmtH = (d) => (d ? `${d} (${(d * SEC_PER_DAY / 3600).toFixed(1)} h)` : '—');
    console.log(results.map((x) => `${x.bg.padEnd(10)} ` + [2, 3, 4, 5].map((t) => `S${t}: ${fmtH(x.reached[t])}`).join(' | ')
      + ` | Ende Tag ${x.day}: Stufe ${x.tier}, ${x.kieze} Kieze, ${x.crew} Leute, ${x.fronts} Firmen, ${x.officials} Beamte, ${x.cash.toLocaleString('de-DE')} €, Akte ${x.heat}, pleite ${x.broke}, Kapitel ${x.chapters}, Aufträge ${x.missions}, Festnahmen ${x.arrests}${x.victory ? ', SIEG' : `, offen: ${x.open}`}`).join('\n'));
    if (process.env.LUECKEN) console.log('Tage je fehlender Bedingung', JSON.stringify(gaps, null, 1));
    void TIERS;
  }, 600000);
});
