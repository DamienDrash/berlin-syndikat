import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { PAGES, SITE, gameData, sitemap } from '../tools/seo.js';

const read = (f) => readFileSync(f, 'utf8');
const attr = (html, re) => html.match(re)?.[1];

describe('Suchmaschinen', () => {
  it('jede Seite der Sitemap hat Canonical, Titel, Beschreibung und genau eine Adresse', () => {
    const map = sitemap();
    Object.entries(PAGES).forEach(([path, file]) => {
      const html = read(file);
      expect(map).toContain(`<loc>${SITE}${path}</loc>`);
      expect(attr(html, /rel="canonical" href="([^"]+)"/), file).toBe(SITE + path);
      expect(attr(html, /property="og:url" content="([^"]+)"/), file).toBe(SITE + path);
      expect(attr(html, /<title>([^<]+)</).length, file).toBeLessThanOrEqual(65);
      expect(attr(html, /name="description" content="([^"]+)"/).length, file).toBeLessThanOrEqual(160);
    });
  });

  it('die Infoseiten verweisen gegenseitig aufeinander und nur auf vorhandene Bilder', () => {
    const tags = (f) => read(f).match(/<link rel="alternate".*/g);
    expect(tags('info/index.html')).toHaveLength(3);
    expect(tags('info/index.html')).toEqual(tags('en/index.html'));
    ['info', 'en'].forEach((d) => [...read(`${d}/index.html`).matchAll(/<img[^>]*src="\.\.\/([^"]+)"/g)]
      .forEach(([, src]) => expect(existsSync(src) || existsSync(`public/${src}`), src).toBe(true)));
  });

  it('strukturierte Daten nennen Version und Repository', () => {
    const d = gameData('1.2.3');
    expect(d.softwareVersion).toBe('1.2.3');
    expect(d.sameAs[0]).toContain('github.com/DamienDrash/berlin-syndikat');
  });
});
