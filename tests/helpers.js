import { GameEngine } from '../src/engine/gameState.js';
import { SaveStore } from '../src/engine/saveStore.js';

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
  const storage = new MemStorage();
  const store = new SaveStore(storage);
  const engine = new GameEngine({ store, onEvent: () => {} });
  engine.startNewGame({ orgName: 'Testbande', bossName: 'Testboss', homeKiezId: 'sonnenallee', background: opts.background || 'schlaeger' });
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
