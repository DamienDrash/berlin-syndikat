import { GameEngine } from '../src/engine/gameState.js';
import { SaveStore } from '../src/engine/saveStore.js';
import { Talk } from '../src/engine/talk.js';

export class MemStorage {
  constructor() { this.m = new Map(); this.quota = Infinity; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    const size = [...this.m.entries()].filter(([x]) => x !== k).reduce((a, [, x]) => a + x.length, 0) + String(v).length;
    if (size > this.quota) { const e = new Error('QuotaExceeded'); e.name = 'QuotaExceededError'; throw e; }
    this.m.set(k, String(v));
  }
  removeItem(k) { this.m.delete(k); }
  key(i) { return [...this.m.keys()][i] ?? null; }
  get length() { return this.m.size; }
}

export function makeEngine(opts = {}) {
  const storage = opts.storage || new MemStorage();
  const store = new SaveStore(storage);
  const engine = new GameEngine({ store, onEvent: () => {} });
  engine.startNewGame({ orgName: 'Testbande', bossName: 'Testboss', homeKiezId: opts.homeKiezId || 'sonnenallee', background: opts.background || 'schlaeger' });
  return { engine, store, storage };
}

// Ereignisse automatisch mit der ersten möglichen Wahl beantworten
export function autoEvents(engine) {
  engine.cb.onEvent = () => {
    const ev = engine.activeEvent;
    if (!ev) return;
    const c = ev.choices.find((x) => !x.canUse || x.canUse(engine)) || ev.choices[ev.choices.length - 1];
    try { c.effect(engine); } catch { /* egal */ }
    engine.activeEvent = null;
  };
}

export function advance(engine, hours) {
  for (let h = 0; h < hours; h++) {
    engine._advanceHour();
    if (engine.activeEvent && engine.cb.onEvent) engine.cb.onEvent(engine.activeEvent);
  }
}

// Ein begonnenes Kapitel (run von story.begin) mit zufälligen Antworten durchspielen; pick(n) wählt 0 bis n-1.
// Gibt false zurück, wenn es unterwegs auf Uhrzeit oder Wetter warten muss.
export function playChapter(engine, run, pick, seen = new Set()) {
  const book = engine.story;
  let i = run.from, paused = false;
  for (; i < run.job.steps.length; i++) {
    const st = run.job.steps[i];
    if (st.if && !book.test(st.if)) continue;
    if (st.need && !book.needMet(st.need)) { book.checkpoint(i); book.interrupt(); paused = true; break; }
    const lists = st.type === 'choice' ? [book.choiceLines(st)] : st.type === 'talk' ? [st.lines] : st.spots ? st.spots.map((x) => x.lines) : [];
    lists.forEach((lines) => {
      const talk = new Talk(lines, { test: (c) => book.test(c), apply: (f) => book.apply(f), canPay: (n) => book.canPay(n) });
      let n = 0;
      while (!talk.done) {
        if (++n > 300) throw new Error(`${engine.story.running?.arc}: Gespräch endet nicht`);
        if (talk.cur.ask) {
          const can = talk.cur.ask.map((_, k) => k).filter((k) => talk.usable(k));
          const k = can[pick(can.length)];
          seen.add(talk.cur.ask[k]);
          talk.choose(k);
        } else talk.next();
      }
    });
    if (st.duel) book.apply({ set: { [st.duel]: ['gewonnen', 'verloren', 'abgebrochen'][pick(3)] } });
    if (st.type === 'race' && st.flag) book.apply({ set: { [st.flag]: ['gewonnen', 'verloren'][pick(2)] } });
    if (st.score) book.apply({ set: { [st.score]: pick(2) ? 95 : 20 } });
  }
  return !paused;
}
