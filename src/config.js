// Zentrale Release-Konfiguration. Werte, die vor der Veröffentlichung geprüft werden müssen,
// sind mit TODO markiert (siehe PO-STATUS.md).

/* global __APP_VERSION__, __BUILD_ID__ */
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';
export const BUILD_ID = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';

// GitHub-Repository für Fehlerberichte (Issue-Vorlage). Leer = Knopf ausgeblendet.
export const GITHUB_REPO = 'DamienDrash/berlin-syndikat';

// Optionaler Empfänger für Fehlerberichte (eigener Server). null = es wird nie etwas gesendet.
export const REPORT_ENDPOINT = null;

// Anonyme Zählung von Spielstarts (GoatCounter, ohne Cookies). null = es wird nie gezählt.
// Öffentlicher Zählerstand für das README-Abzeichen: https://berlin-syndikat.goatcounter.com/counter/spielstart.json
export const COUNTER_ENDPOINT = 'https://berlin-syndikat.goatcounter.com/count';

// Altersempfehlung (Selbstkennzeichnung, keine USK-Prüfung)
export const AGE_MIN = 18;

// Anbieterangaben. Privates, nicht-kommerzielles Projekt; Kontakt nur über GitHub (Entscheidung Damien, 2026-12-10).
// Hinweis: Eine ladungsfähige Anschrift und E-Mail fehlen bewusst – siehe PO-STATUS.md, Offene Frage 1.
export const IMPRESSUM = {
  name: 'Damien Frigewski',
  github: GITHUB_REPO ? `https://github.com/${GITHUB_REPO.split('/')[0]}` : '',
  contact: GITHUB_REPO ? `https://github.com/${GITHUB_REPO}/issues` : ''
};
