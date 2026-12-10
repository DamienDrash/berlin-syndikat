// Zentrale Release-Konfiguration. Werte, die vor der Veröffentlichung geprüft werden müssen,
// sind mit TODO markiert (siehe PO-STATUS.md).

/* global __APP_VERSION__, __BUILD_ID__ */
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';
export const BUILD_ID = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';

// GitHub-Repository für Fehlerberichte (Issue-Vorlage). Leer = Knopf ausgeblendet.
export const GITHUB_REPO = 'DamienDrash/berlin-syndikat';

// Optionaler Empfänger für Fehlerberichte (eigener Server). null = es wird nie etwas gesendet.
export const REPORT_ENDPOINT = null;

// Altersempfehlung (Selbstkennzeichnung, keine USK-Prüfung)
export const AGE_MIN = 18;

// Impressum – Pflichtangaben nach § 5 DDG. TODO: vor Veröffentlichung ausfüllen.
export const IMPRESSUM = {
  name: '[Vor- und Nachname]',
  street: '[Straße und Hausnummer]',
  city: '[PLZ Ort]',
  email: '[E-Mail-Adresse]',
  responsible: '[Verantwortlich nach § 18 Abs. 2 MStV: Name, Anschrift]'
};
