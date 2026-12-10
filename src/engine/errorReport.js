// Fehlerberichte: erfasst Fehler lokal, ohne personenbezogene Daten.
// Nichts wird automatisch gesendet. Die Spielerin/der Spieler entscheidet pro Bericht:
// kopieren, als GitHub-Issue öffnen oder (nur mit Einwilligung) an REPORT_ENDPOINT senden.
import { APP_VERSION, BUILD_ID, GITHUB_REPO, REPORT_ENDPOINT } from '../config.js';

const STORE_KEY = 'berlin_syndikat_errors';
const MAX_STORED = 20;
const MAX_CRUMBS = 40;

// Namen, E-Mail-Adressen und Pfade aus Texten entfernen
export function scrub(text, secrets = []) {
  let t = String(text || '');
  secrets.filter((s) => s && s.length >= 2).forEach((s) => {
    t = t.split(s).join('[name]');
  });
  return t
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/(file|https?):\/\/[^\s)]+\/(src|assets)\//g, '$2/')
    .replace(/\/Users\/[^/\s]+/g, '~')
    .replace(/C:\\Users\\[^\\\s]+/gi, '~')
    .slice(0, 6000);
}

export function fingerprint(err) {
  const first = String(err.stack || '').split('\n').slice(0, 3).join('|');
  return `${err.name || 'Error'}:${String(err.message || '').slice(0, 120)}:${first}`.replace(/:\d+:\d+/g, '');
}

export class ErrorReporter {
  constructor({ storage = globalThis.localStorage, getContext = () => ({}), getSecrets = () => [], onFatal = null } = {}) {
    this.storage = storage;
    this.getContext = getContext;
    this.getSecrets = getSecrets;
    this.onFatal = onFatal;
    this.crumbs = [];
    this.seen = new Map();
    this.sessionCount = 0;
  }

  install(win = window) {
    win.addEventListener('error', (e) => {
      if (e.error) this.capture(e.error, { source: 'window.onerror' });
      else if (e.target && e.target !== win && (e.target.src || e.target.href)) {
        this.breadcrumb('resource', `Konnte nicht laden: ${e.target.src || e.target.href}`);
      } else if (e.message) this.capture(new Error(e.message), { source: 'window.onerror' });
    }, true);
    win.addEventListener('unhandledrejection', (e) => {
      const r = e.reason;
      this.capture(r instanceof Error ? r : new Error(String(r)), { source: 'promise' });
    });
    return this;
  }

  // Spur der letzten Aktionen (ohne Inhalte, die Personen betreffen)
  breadcrumb(kind, msg) {
    this.crumbs.push({ t: Math.round(performance.now() / 1000), kind, msg: String(msg).slice(0, 160) });
    if (this.crumbs.length > MAX_CRUMBS) this.crumbs.shift();
  }

  capture(err, extra = {}) {
    try {
      const fp = fingerprint(err);
      const now = Date.now();
      const last = this.seen.get(fp);
      // Gleicher Fehler höchstens alle 10 s erfassen, insgesamt max. 50 pro Sitzung
      if (last && now - last.at < 10000) { last.count += 1; return null; }
      if (this.sessionCount >= 50) return null;
      this.sessionCount += 1;
      this.seen.set(fp, { at: now, count: 1 });
      const secrets = this.getSecrets();
      const report = {
        id: Math.random().toString(36).slice(2, 10),
        at: new Date(now).toISOString(),
        version: APP_VERSION,
        build: BUILD_ID,
        name: err.name || 'Error',
        message: scrub(err.message, secrets),
        stack: scrub(err.stack, secrets),
        source: extra.source || 'manuell',
        fatal: Boolean(extra.fatal),
        env: this._env(),
        context: this._safeContext(),
        crumbs: this.crumbs.slice(-25).map((c) => ({ ...c, msg: scrub(c.msg, secrets) }))
      };
      this._store(report);
      if (report.fatal && this.onFatal) this.onFatal(report);
      return report;
    } catch {
      return null;   // Der Fehlerbericht selbst darf nie das Spiel stören
    }
  }

  _safeContext() {
    try { return this.getContext() || {}; } catch { return {}; }
  }

  _env() {
    const nav = globalThis.navigator || {};
    let gpu = 'unbekannt';
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl ? 'webgl' : 'kein WebGL');
    } catch { /* egal */ }
    return {
      ua: nav.userAgent || '',
      lang: nav.language || '',
      cores: nav.hardwareConcurrency || 0,
      mem: nav.deviceMemory || 0,
      screen: globalThis.screen ? `${screen.width}x${screen.height}@${globalThis.devicePixelRatio || 1}` : '',
      gpu
    };
  }

  _store(report) {
    try {
      const list = this.list();
      list.unshift(report);
      this.storage.setItem(STORE_KEY, JSON.stringify(list.slice(0, MAX_STORED)));
    } catch { /* Speicher voll: Bericht bleibt nur im Speicher */ }
  }

  list() {
    try { return JSON.parse(this.storage.getItem(STORE_KEY) || '[]'); } catch { return []; }
  }

  clear() { this.storage.removeItem(STORE_KEY); }

  // Lesbarer Text zum Kopieren / für das Issue
  format(r) {
    const crumbs = r.crumbs.map((c) => `- [${c.t}s] ${c.kind}: ${c.msg}`).join('\n');
    const ctx = Object.entries(r.context).map(([k, v]) => `${k}=${v}`).join(', ');
    return [
      `**Fehler:** ${r.name}: ${r.message}`,
      `**Version:** ${r.version} (${r.build}) · ${r.at} · Quelle: ${r.source}${r.fatal ? ' · schwer' : ''}`,
      `**Umgebung:** ${r.env.ua} · ${r.env.screen} · GPU: ${r.env.gpu} · Kerne ${r.env.cores} · ${r.env.mem} GB`,
      `**Spielstand:** ${ctx || '–'}`,
      '',
      '**Stack:**',
      '```',
      r.stack || '(kein Stack)',
      '```',
      '',
      '**Letzte Aktionen:**',
      crumbs || '- keine'
    ].join('\n');
  }

  issueUrl(r) {
    if (!GITHUB_REPO) return null;
    const title = `Fehler: ${r.name}: ${r.message}`.slice(0, 120);
    let body = `${this.format(r)}\n\n**Was hast du gerade gemacht?**\n\n`;
    if (body.length > 6000) body = body.slice(0, 6000) + '\n…(gekürzt)';
    return `https://github.com/${GITHUB_REPO}/issues/new?labels=bug&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }

  // Nur nach ausdrücklicher Einwilligung und nur, wenn ein Empfänger konfiguriert ist
  async send(r) {
    if (!REPORT_ENDPOINT) return false;
    const res = await fetch(REPORT_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) });
    return res.ok;
  }
}
