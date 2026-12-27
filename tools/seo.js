// Angaben für Suchmaschinen, beim Build erzeugt: strukturierte Daten und Sitemap.
export const SITE = 'https://damiendrash.github.io/berlin-syndikat/';
export const REPO = 'https://github.com/DamienDrash/berlin-syndikat';

// Seite in der Sitemap → Quelldatei
export const PAGES = { '': 'index.html', 'info/': 'info/index.html', 'en/': 'en/index.html' };

export function gameData(version, lang = 'de') {
  return {
    '@context': 'https://schema.org',
    '@type': ['VideoGame', 'WebApplication'],
    '@id': `${SITE}#game`,
    name: 'Berlin Syndikat',
    url: SITE,
    description: lang === 'en'
      ? 'Free isometric pixel-art crime game on the real map of Berlin, playable in the browser.'
      : 'Kostenloses Gangster-Spiel in isometrischer Pixel-Art auf der echten Karte Berlins, spielbar im Browser.',
    image: `${SITE}brand/og.jpg`,
    genre: ['Action', 'Strategy', 'Crime'],
    gamePlatform: 'Web browser',
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    browserRequirements: 'JavaScript, WebGL 2',
    playMode: 'SinglePlayer',
    inLanguage: ['de', 'en'],
    contentRating: '18+',
    softwareVersion: version,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    author: { '@type': 'Person', name: 'Damien Frigewski', url: 'https://github.com/DamienDrash' },
    sameAs: [REPO, 'https://damiendrash.itch.io/berlin-syndikat']
  };
}

// lastmod: Funktion Quelldatei → 'JJJJ-MM-TT' oder leer
export function sitemap(lastmod = () => '') {
  const urls = Object.entries(PAGES).map(([path, file]) => {
    const date = lastmod(file);
    return `  <url><loc>${SITE}${path}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
