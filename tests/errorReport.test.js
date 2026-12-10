import { describe, it, expect } from 'vitest';
import { ErrorReporter, scrub, fingerprint } from '../src/engine/errorReport.js';
import { MemStorage } from './helpers.js';

describe('Fehlerberichte', () => {
  it('entfernt Namen, E-Mails und Benutzerpfade', () => {
    const t = scrub('Tarek von Kiez-Kommando: mail max@example.org in /Users/damien/x', ['Tarek', 'Kiez-Kommando']);
    expect(t).not.toMatch(/Tarek|Kiez-Kommando|max@example|damien/);
  });

  it('speichert lokal, dedupliziert und begrenzt', () => {
    globalThis.document = undefined;
    const r = new ErrorReporter({ storage: new MemStorage(), getSecrets: () => ['Geheim'], getContext: () => ({ tag: 3 }) });
    r._env = () => ({ ua: 'test', screen: '', gpu: '-', cores: 1, mem: 1 });
    const err = new Error('Geheim ist kaputt');
    const rep = r.capture(err);
    expect(rep.message).toBe('[name] ist kaputt');
    expect(r.capture(err)).toBe(null);
    expect(r.list()).toHaveLength(1);
    expect(r.format(rep)).toMatch(/tag=3/);
  });

  it('erzeugt eine Issue-URL ohne Spielernamen', () => {
    const r = new ErrorReporter({ storage: new MemStorage(), getSecrets: () => ['Tarek'] });
    r._env = () => ({ ua: 'x', screen: '', gpu: '-', cores: 1, mem: 1 });
    const rep = r.capture(new Error('Tarek fiel um'));
    const url = r.issueUrl(rep);
    expect(url).toMatch(/^https:\/\/github\.com\/.+\/issues\/new\?/);
    expect(decodeURIComponent(url)).not.toMatch(/Tarek/);
  });

  it('Fingerabdruck ignoriert Zeilennummern', () => {
    const a = { name: 'E', message: 'm', stack: 'E: m\n at f (a.js:1:2)' };
    const b = { name: 'E', message: 'm', stack: 'E: m\n at f (a.js:9:9)' };
    expect(fingerprint(a)).toBe(fingerprint(b));
  });
});
