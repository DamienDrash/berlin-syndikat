import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'rollup/parseAst';
import { EN } from '../src/i18n/en.js';

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
const isFn = (n) => /Function/.test(n.type);

// Namen aus Mustern wie t, { t }, [t], t = 1, ...t
function names(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach((q) => names(q.value || q.argument, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach((q) => names(q, out));
  else if (p.type === 'AssignmentPattern') names(p.left, out);
  else if (p.type === 'RestElement') names(p.argument, out);
  return out;
}

// Aufrufe t('…') an Stellen, an denen ein eigenes t die Übersetzung verdeckt
function shadowed(code) {
  const hits = [];
  const kids = (n) => Object.values(n).flat().filter((c) => c && typeof c.type === 'string');
  const declares = (n) => {
    if (isFn(n)) return n.params.some((p) => names(p).includes('t'));
    const list = n.type === 'BlockStatement' ? n.body : [n.init, n.left].filter(Boolean);
    return list.some((d) => d.type === 'VariableDeclaration' && d.declarations.some((v) => names(v.id).includes('t')));
  };
  const walk = (n, hidden) => {
    const h = hidden || ((isFn(n) || n.type === 'BlockStatement' || /^For/.test(n.type)) && declares(n));
    if (h && n.type === 'CallExpression' && n.callee.name === 't' && n.arguments[0] && ['Literal', 'TemplateLiteral'].includes(n.arguments[0].type)) hits.push(code.slice(n.start, n.start + 60));
    kids(n).forEach((c) => walk(c, h));
  };
  walk(parseAst(code), false);
  return hits;
}

// Alle festen Texte in t('…') und die statischen Texte der Startseite
function literals(code) {
  const out = [];
  const walk = (n) => {
    if (n.type === 'CallExpression' && n.callee.name === 't' && n.arguments[0]?.type === 'Literal') out.push(n.arguments[0].value);
    Object.values(n).flat().filter((c) => c && typeof c.type === 'string').forEach(walk);
  };
  walk(parseAst(code));
  return out;
}

describe('Übersetzung', () => {
  it('erkennt ein verdecktes t', () => {
    expect(shadowed("function f(t = 1) { return t('x'); }")).toHaveLength(1);
    expect(shadowed("function f(a) { return t('x'); }")).toHaveLength(0);
  });

  it('t() ist nirgends durch eine eigene Variable verdeckt', () => {
    expect(files('src').flatMap((f) => shadowed(readFileSync(f, 'utf8')).map((h) => `${f}: ${h}`))).toEqual([]);
  });

  it('jeder feste Text hat eine englische Fassung', () => {
    const missing = files('src').filter((f) => !f.includes('i18n')).flatMap((f) => literals(readFileSync(f, 'utf8')).filter((k) => typeof k === 'string' && EN[k] === undefined).map((k) => `${f}: ${k}`));
    expect(missing).toEqual([]);
  });

  it('Platzhalter stimmen in beiden Sprachen überein', () => {
    const ph = (x) => [...new Set(x.match(/\{\w+\}/g) || [])].sort().join();
    expect(Object.entries(EN).filter(([de, en]) => ph(de) !== ph(en)).map(([de]) => de)).toEqual([]);
  });
});
