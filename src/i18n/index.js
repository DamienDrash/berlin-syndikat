// Sprache: Deutsch für deutschsprachige Browser, sonst Englisch.
// Schlüssel sind die deutschen Originaltexte; Platzhalter {name} werden ersetzt.
import { EN } from './en.js';

const KEY = 'bs_lang';

function detect() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'de' || saved === 'en') return saved;
  } catch { /* privat */ }
  const nav = typeof navigator !== 'undefined' ? (navigator.languages && navigator.languages[0]) || navigator.language || '' : '';
  return String(nav).toLowerCase().startsWith('de') ? 'de' : 'en';
}

export const LANG = typeof process !== 'undefined' && process.env && process.env.VITEST ? 'de' : detect();
export const LOCALE = LANG === 'de' ? 'de-DE' : 'en-GB';

const missing = new Set();

export function t(de, params) {
  let s = de;
  if (LANG === 'en') {
    const en = EN[de];
    if (en !== undefined) s = en;
    else if (import.meta.env && import.meta.env.DEV && !missing.has(de)) { missing.add(de); console.debug('[i18n] fehlt:', de); }
  }
  if (params) s = s.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? params[k] : m));
  return s;
}

// Zahl im Sprachformat, Geld mit €
export const num = (v) => Math.round(v).toLocaleString(LOCALE);
export const eur = (v) => (LANG === 'de' ? `${num(v)} €` : `€${num(v)}`);

// Felder von Katalogeinträgen beim Laden übersetzen
export function localize(list, fields) {
  if (LANG !== 'en') return list;
  const arr = Array.isArray(list) ? list : Object.values(list);
  arr.forEach((o) => {
    if (!o || typeof o !== 'object') return;
    fields.forEach((f) => {
      if (typeof o[f] === 'string' && EN[o[f]] !== undefined) o[f] = EN[o[f]];
      else if (Array.isArray(o[f])) o[f] = o[f].map((x) => (typeof x === 'string' && EN[x] !== undefined ? EN[x] : x));
    });
  });
  return list;
}

// Statische Texte im HTML (Textknoten, title, placeholder, aria-label)
export function translateDom(root = document.body) {
  if (LANG !== 'en' || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((n) => {
    const raw = n.nodeValue;
    const key = raw.trim();
    if (key && EN[key] !== undefined) n.nodeValue = raw.replace(key, EN[key]);
  });
  root.querySelectorAll('[title],[placeholder],[aria-label],[data-tip]').forEach((el) => {
    ['title', 'placeholder', 'aria-label', 'data-tip'].forEach((a) => {
      const v = el.getAttribute(a);
      if (v && EN[v.trim()] !== undefined) el.setAttribute(a, EN[v.trim()]);
    });
  });
}

export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch { /* egal */ }
  location.reload();
}
