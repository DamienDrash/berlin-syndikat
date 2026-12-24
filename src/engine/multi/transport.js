// ---------------------------------------------------------------------------
// Leitung zwischen den Mitspielenden. Diese hier verbindet Fenster desselben Browsers:
// Das Dokument liegt in localStorage, schnelle Nachrichten laufen über BroadcastChannel.
// Eine Leitung über das Internet braucht dieselben fünf Methoden: read, commit, open, send, close.
// ---------------------------------------------------------------------------
import { mergeLobby } from './lobby.js';

const KEY = 'berlin_syndikat_stadt_';
// Nur wenn sich etwas Sichtbares ändert, sehen die anderen sofort nach
const mark = (l) => (l ? JSON.stringify([l.owners, l.post, l.log.length, Object.keys(l.members)]) : '');

export class LocalTransport {
  constructor(storage = globalThis.localStorage, Channel = globalThis.BroadcastChannel) { this.storage = storage; this.Channel = Channel; this.ch = null; }

  list() {
    return Array.from({ length: this.storage.length }, (_, i) => this.storage.key(i)).filter((k) => k && k.startsWith(KEY)).map((k) => this.read(k.slice(KEY.length))).filter(Boolean);
  }
  read(code) { try { return JSON.parse(this.storage.getItem(KEY + code)); } catch { return null; } }
  remove(code) { this.storage.removeItem(KEY + code); }

  // fn bekommt die aktuelle Fassung und liefert die neue; das Ergebnis wird immer zusammengeführt, nie überschrieben
  async commit(code, fn) {
    const work = () => this._write(code, fn);
    const locks = globalThis.navigator && globalThis.navigator.locks;
    return locks ? locks.request(KEY + code, work) : work();
  }

  // Sofort und ohne Sperre, nur für das Schließen des Fensters
  _write(code, fn) {
    const now = this.read(code), next = fn(now);
    if (next && next !== now) {
      const m = mergeLobby(now, next);
      this.storage.setItem(KEY + code, JSON.stringify(m));
      if (mark(m) !== mark(now)) this.send({ k: 'neu' });
      return m;
    }
    return now;
  }

  open(code, onMsg) {
    this.close();
    if (!this.Channel) return;
    this.ch = new this.Channel(KEY + code);
    this.ch.onmessage = (e) => { if (e.data && typeof e.data === 'object') onMsg(e.data); };
  }
  send(msg) { if (this.ch) this.ch.postMessage(msg); }
  close() { if (this.ch) { this.ch.onmessage = null; this.ch.close(); this.ch = null; } }
}
