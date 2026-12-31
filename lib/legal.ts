// Rechtliches: die vier Abschnitte und ihre Vorlagen (solange im Admin nichts gespeichert ist)
export const LEGAL_KEYS = ["impressum", "agb", "widerruf", "datenschutz"] as const;
export type LegalKey = (typeof LEGAL_KEYS)[number];
export type LegalTexts = Partial<Record<LegalKey, string>>;

export const LEGAL_TITLES: Record<LegalKey, string> = {
  impressum: "Impressum",
  agb: "AGB für TPWE DELUXE",
  widerruf: "Widerrufsbelehrung",
  datenschutz: "Datenschutz",
};

export const LEGAL_DEFAULTS: Record<LegalKey, string> = {
  impressum: "TPWE – Noahs Erfinder-Welt\nVerantwortlich: [NAME DES ERZIEHUNGSBERECHTIGTEN]\n[STRASSE, PLZ ORT, LAND]\nE-Mail: [E-MAIL]",
  agb:
    "TPWE DELUXE ist eine einmalige Mitgliedschaft zum Preis von 10,50 € (inkl. [USt-Hinweis]). Sie gilt für ein Konto und schaltet die DELUXE-Bereiche der App frei. Die Bezahlung erfolgt über Stripe. [WEITERE BEDINGUNGEN]\n\nBei Verstößen gegen die Regeln (z. B. unfreundliches Verhalten im Funkraum) kann ein Konto gesperrt werden.",
  widerruf:
    "[WIDERRUFSBELEHRUNG FÜR DIGITALE INHALTE / DIENSTLEISTUNGEN]. Wer vor dem Kauf ausdrücklich zustimmt, dass DELUXE sofort startet, verliert damit das Widerrufsrecht.",
  datenschutz:
    "Gespeichert werden: E-Mail-Adresse, Erfinder-Name, Avatar, Spielstände, Kommentare, Bestellungen und DELUXE-Zahlungen. Dienstleister: Vercel (Hosting), Supabase (Datenbank, EU/Frankfurt), Stripe (Zahlung). Kartendaten sieht die App nie – sie gehen direkt an Stripe. [VOLLSTÄNDIGE DATENSCHUTZERKLÄRUNG]",
};

export const LEGAL_MAX = 20000;
export const LEGAL_VERSIONS_KEEP = 50;

export type LegalVersion = { id: string; key: LegalKey; body: string; created_at: string; created_by: string };
