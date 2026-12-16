// Display languages. English is the source language of the whole app; the others
// are translations kept in ./dict*.ts (draft quality: anything not translated yet
// simply shows in English).
export const LANGS = [
  { code: "en", name: "English", locale: "en-GB" },
  { code: "fr", name: "Français", locale: "fr-FR" },
  { code: "de", name: "Deutsch", locale: "de-DE" },
  { code: "es", name: "Español", locale: "es-ES" },
  { code: "it", name: "Italiano", locale: "it-IT" },
  { code: "pt", name: "Português", locale: "pt-PT" },
  { code: "nl", name: "Nederlands", locale: "nl-NL" },
] as const;

export type LangCode = (typeof LANGS)[number]["code"];
export const LANG_CODES: string[] = LANGS.map((l) => l.code);

export function isLang(s: unknown): s is LangCode {
  return typeof s === "string" && LANG_CODES.includes(s);
}

// Order of the translations inside each dictionary row: [en, fr, de, es, it, pt, nl]
export const NON_EN: LangCode[] = ["fr", "de", "es", "it", "pt", "nl"];
