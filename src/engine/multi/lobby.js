// ---------------------------------------------------------------------------
// Gemeinsame Stadt, reine Rechenregeln ohne Netz und ohne DOM.
//
// Jede Person spielt ihren eigenen Stand (Crew, Geld, Geschichten). Geteilt wird nur dieses kleine Dokument:
// wer mitspielt, wem welcher Kiez gehört, Geschenke und was passiert ist. Zwei Fassungen lassen sich jederzeit
// zusammenführen, in beliebiger Reihenfolge und beliebig oft, mit demselben Ergebnis. Deshalb kann man
// gleichzeitig spielen, allein weitermachen oder eine Datei verschicken, ohne dass jemand „der Server“ ist.
//
// Zeitstempel sind logische Uhren: [Zähler, Person]. Der höhere gewinnt.
// ---------------------------------------------------------------------------
export const LOBBY_VERSION = 1;
export const MAX_MEMBERS = 4;
export const ONLINE_MS = 12000;
const MAX_LOG = 200, MAX_POST = 200;
export const COLORS = ['#2a9d8f', '#e76f51', '#8f5fbf', '#3a86c8'];

const clone = (x) => JSON.parse(JSON.stringify(x));
const newer = (a, b) => a.t > b.t || (a.t === b.t && String(a.by || a.id) > String(b.by || b.id));
export const isMate = (owner) => typeof owner === 'string' && owner.startsWith('m:');
export const ownerOf = (id) => `m:${id}`;

// Lesbarer Code ohne verwechselbare Zeichen
export function newCode(rnd = Math.random) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => A[Math.floor(rnd() * A.length)]).join('');
}
export const newId = (rnd = Math.random) => Array.from({ length: 10 }, () => Math.floor(rnd() * 36).toString(36)).join('');

export function newLobby(name, code) {
  return { v: LOBBY_VERSION, code, name, t: 0, members: {}, owners: {}, post: {}, log: [] };
}

const byTime = (a, b) => a.t - b.t || (String(a.by) < String(b.by) ? -1 : String(a.by) > String(b.by) ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function mergeLobby(a, b) {
  if (!a) return clone(b);
  if (!b) return clone(a);
  const out = clone(a);
  out.t = Math.max(a.t, b.t);
  if (b.name > out.name) out.name = b.name;   // Namen ändern sich nicht; nur damit das Ergebnis eindeutig bleibt
  const put = (map, k, v) => { if (!map[k] || newer(v, map[k])) map[k] = clone(v); };
  Object.entries(b.members).forEach(([k, v]) => put(out.members, k, v));
  Object.entries(b.owners).forEach(([k, v]) => put(out.owners, k, v));
  // Geschenke: einmal abgeholt bleibt abgeholt
  Object.entries(b.post).forEach(([k, v]) => { out.post[k] = out.post[k] ? { ...out.post[k], done: out.post[k].done || v.done } : clone(v); });
  const ids = new Set(out.log.map((x) => x.id));
  b.log.forEach((x) => { if (!ids.has(x.id)) out.log.push(clone(x)); });
  return trim(out);
}

function trim(l) {
  l.log.sort(byTime);
  if (l.log.length > MAX_LOG) l.log = l.log.slice(-MAX_LOG);
  const post = Object.values(l.post);
  if (post.length > MAX_POST) post.filter((p) => p.done).sort(byTime).slice(0, post.length - MAX_POST).forEach((p) => { delete l.post[p.id]; });
  return l;
}

// --- Änderungen: jede liefert eine neue Fassung ---------------------------------------
const step = (l, me) => { const n = clone(l); n.t += 1; n.stamp = { t: n.t, by: me }; return n; };
const seal = (n) => { delete n.stamp; return trim(n); };

export function setMember(l, me, info) {
  const n = step(l, me), old = n.members[me];
  n.members[me] = { ...old, ...info, id: me, t: n.t };
  if (!old) n.log.push({ id: `${n.t}.${me}`, ...n.stamp, at: info.seen || 0, kind: 'neu' });
  return seal(n);
}

// list: [{ kiez, owner }]; owner ist m:<Person>, eine Rivalengruppe oder null
export function setOwners(l, me, list, at = 0) {
  if (!list.length) return l;
  const n = step(l, me);
  list.forEach(({ kiez, owner }, i) => {
    const from = n.owners[kiez] ? n.owners[kiez].o : null;
    n.owners[kiez] = { o: owner, ...n.stamp };
    n.log.push({ id: `${n.t}.${me}.${i}`, ...n.stamp, at, kind: 'kiez', kiez, from, to: owner });
  });
  return seal(n);
}

export function sendPost(l, me, { to, sum, kind = 'geld' }, at = 0) {
  const n = step(l, me), id = `${n.t}.${me}.${to}`;
  n.post[id] = { id, ...n.stamp, to, sum, kind, at, done: false };
  if (kind === 'geld') n.log.push({ id, ...n.stamp, at, kind: 'geld', to, sum });
  return seal(n);
}

export function takePost(l, ids) {
  if (!ids.length) return l;
  const n = clone(l);
  ids.forEach((id) => { if (n.post[id]) n.post[id].done = true; });
  return n;
}

export function addNote(l, me, kind, data = {}, at = 0) {
  const n = step(l, me);
  n.log.push({ id: `${n.t}.${me}`, ...n.stamp, at, kind, ...data });
  return seal(n);
}

// --- Fragen an das Dokument --------------------------------------------------------------
export const online = (l, now) => Object.values(l.members).filter((m) => !m.gone && now - m.seen < ONLINE_MS);

// Wer gerade für die Rivalen würfelt: genau eine Person, sonst breiten sie sich doppelt so schnell aus
export const keeper = (l, now) => online(l, now).map((m) => m.id).sort()[0] || null;

// Eigene Sicht („player“) in die gemeinsame übersetzen und zurück
export const toShared = (owner, me) => (owner === 'player' ? ownerOf(me) : owner || null);
export const toLocal = (owner, me) => (owner === ownerOf(me) ? 'player' : owner || null);

/**
 * Abgleich der Kieze. local: { kiezId: owner } in eigener Sicht, last: zuletzt angewandte gemeinsame Fassung.
 * Regeln: Über einen eigenen Kiez entscheidet nur, wem er gehört. Niemand nimmt Mitspielenden etwas weg.
 * Was Rivalen untereinander treiben, meldet allein der Taktgeber.
 */
export function kiezChanges(l, me, local, last, isKeeper) {
  const mine = ownerOf(me), out = [];
  Object.entries(local).forEach(([kiez, o]) => {
    const now = toShared(o, me), before = last[kiez] === undefined ? null : last[kiez], shared = l.owners[kiez] ? l.owners[kiez].o : null;
    if (now === before && l.owners[kiez]) return;
    if (now === shared && l.owners[kiez]) return;
    const known = Boolean(l.owners[kiez]);
    if (known && isMate(shared) && shared !== mine) return;
    if (!known || now === mine || before === mine || isKeeper) out.push({ kiez, owner: now });
  });
  return out;
}

// --- Fremde Dateien prüfen: nur bekannte Felder, begrenzte Längen --------------------------
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
const int = (v, max) => { const x = Math.floor(Number(v)); return Number.isFinite(x) ? Math.max(0, Math.min(max, x)) : 0; };
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
const ident = (v) => (/^[a-z0-9_:.-]{1,48}$/i.test(String(v)) ? String(v) : null);

export function cleanLook(k) {
  if (!k || typeof k !== 'object') return null;
  const out = {};
  ['skin', 'hair', 'top', 'pants', 'shoes', 'accent'].forEach((x) => { if (k[x]) out[x] = hex(k[x], '#777777'); });
  if (Array.isArray(k.style)) out.style = k.style.slice(0, 3).map((x) => int(x, 20));
  if (Number.isFinite(k.build)) out.build = Math.max(0.7, Math.min(1.4, k.build));
  return out;
}

export function readLobby(raw, kieze, rivals) {
  const d = raw && raw.lobby ? raw.lobby : raw;
  if (!d || typeof d !== 'object' || d.v !== LOBBY_VERSION || !/^[A-Z2-9]{6}$/.test(d.code)) return null;
  const T = 1e9, out = newLobby(str(d.name, 32) || d.code, d.code);
  out.t = int(d.t, T);
  const owner = (o) => (o === null || rivals.includes(o) ? o : isMate(o) && ident(o) ? o : null);
  Object.values(d.members || {}).slice(0, 12).forEach((m) => {
    const id = ident(m.id);
    if (!id) return;
    out.members[id] = {
      id, t: int(m.t, T), name: str(m.name, 24) || '?', org: str(m.org, 32), color: hex(m.color, COLORS[0]), look: cleanLook(m.look), seen: int(m.seen, 1e14),
      tier: int(m.tier, 5) || 1, crew: int(m.crew, 9999), day: int(m.day, 1e6), power: int(m.power, 9999), gone: Boolean(m.gone)
    };
  });
  Object.entries(d.owners || {}).forEach(([k, v]) => { if (kieze.includes(k) && v) out.owners[k] = { o: owner(v.o ?? null), t: int(v.t, T), by: ident(v.by) || '?' }; });
  Object.values(d.post || {}).slice(0, MAX_POST).forEach((p) => {
    const id = ident(p.id), to = ident(p.to), by = ident(p.by);
    if (id && to && by) out.post[id] = { id, t: int(p.t, T), by, to, sum: int(p.sum, 1e7), kind: p.kind === 'anteil' ? 'anteil' : 'geld', at: int(p.at, 1e14), done: Boolean(p.done) };
  });
  (Array.isArray(d.log) ? d.log : []).slice(-MAX_LOG).forEach((x) => {
    const id = ident(x.id), by = ident(x.by), kind = ['neu', 'kiez', 'geld', 'stufe', 'sieg', 'weg'].includes(x.kind) ? x.kind : null;
    if (!id || !by || !kind || (x.kiez && !kieze.includes(x.kiez))) return;
    out.log.push({ id, t: int(x.t, T), by, at: int(x.at, 1e14), kind, ...(x.kiez ? { kiez: x.kiez, from: owner(x.from ?? null), to: owner(x.to ?? null) } : {}), ...(kind === 'geld' ? { to: ident(x.to), sum: int(x.sum, 1e7) } : {}), ...(kind === 'stufe' ? { tier: int(x.tier, 5) } : {}) });
  });
  return trim(out);
}
