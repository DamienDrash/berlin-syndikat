// Start: Ladebildschirm, Kartenübersicht laden, dann das Spiel nachladen.
import { translateDom, LANG, t } from './i18n/index.js';
import { loadOverview } from './data/berlinMapGeo.js';
// Schriften (SIL Open Font License), werden mit dem Spiel ausgeliefert: Atkinson Hyperlegible für
// alles, was man lesen muss, Jersey 10 (Pixelschrift) für Zahlen und Überschriften
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import '@fontsource/atkinson-hyperlegible/latin-ext-400.css';
import '@fontsource/atkinson-hyperlegible/latin-ext-700.css';
import '@fontsource/jersey-10/latin-400.css';

document.documentElement.lang = LANG;
translateDom(document.body);
// Titel und Beschreibung stehen deutsch in index.html; Suchmaschinen rendern die Seite oft auf Englisch
document.title = t('Berlin Syndikat – kostenloses Browsergame auf der Karte Berlins');
document.querySelector('meta[name="description"]').content = t('Kostenloses Pixel-Art-Browsergame auf der echten Karte Berlins: Aufträge, Coups und Crew, vom Einzelgänger zur Großfamilie. Ohne Download, ab 18.');
const infoUrl = LANG === 'en' ? './en/' : './info/';
document.getElementById('boot-info')?.setAttribute('href', infoUrl);

const loader = document.getElementById('boot-loader');
const bar = document.getElementById('boot-bar');
const label = document.getElementById('boot-label');

function setProgress(p, text) {
  if (bar) bar.style.width = `${Math.round(p * 100)}%`;
  if (text && label) label.textContent = text;
}

function fail(err) {
  if (label) label.textContent = t('Start fehlgeschlagen');
  const box = document.createElement('div');
  box.className = 'startup-error';
  const webgl = /webgl/i.test(String(err && err.message));
  box.innerHTML = `<h2>${t('Berlin Syndikat kann nicht starten')}</h2><p>${webgl
    ? t('Dein Browser oder deine Grafikkarte unterstützt kein WebGL 2. Bitte aktiviere die Hardwarebeschleunigung oder nutze einen aktuellen Browser.')
    : t('Die Spieldaten konnten nicht geladen werden. Prüfe deine Verbindung und lade die Seite neu.')}</p><p><a href="${infoUrl}">${t('Über das Spiel')}</a></p><pre></pre><button type="button">${t('NEU LADEN')}</button>`;
  box.querySelector('pre').textContent = String((err && (err.stack || err.message)) || err).slice(0, 800);
  box.querySelector('button').addEventListener('click', () => window.location.reload());
  document.body.appendChild(box);
}

// Offline-Cache nur im fertigen Build (im Dev-Server würde er Änderungen verdecken)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  /* global __BUILD_ID__ */
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`./sw.js?v=${__BUILD_ID__}`).catch(() => { /* ohne Cache weiter */ });
  });
}

function hasWebGL2() {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
}

(async () => {
  try {
    if (!hasWebGL2()) throw new Error('WebGL 2 nicht verfügbar');
    setProgress(0.02, t('Lade Stadtplan …'));
    // Spielcode und Karte parallel laden
    const game = import('./game.js');
    await loadOverview((p) => setProgress(0.05 + p * 0.75, t('Lade Stadtplan …')));
    setProgress(0.85, t('Baue Berlin …'));
    const { startGame } = await game;
    startGame();
    setProgress(1, t('Bereit'));
    if (loader) {
      loader.classList.add('done');
      setTimeout(() => loader.remove(), 450);
    }
  } catch (err) {
    fail(err);
  }
})();
