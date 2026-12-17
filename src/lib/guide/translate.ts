// Translating the guides. The guide text is written in English in code; a language
// file (./tr/<lang>.ts) maps each English string to its translation. Anything with
// no translation (new text, text an admin edited in the app) simply stays English.
import type { Block, Guide, GuideItem, Section } from "./types";

// Applies f to every piece of prose in a guide and returns a copy. The same walk
// is used to list the strings (for translators) and to translate them, so the two
// can never disagree about what counts as text.
export function mapGuideText(g: Guide, f: (s: string) => string, skip?: (it: GuideItem) => boolean): Guide {
  const list = (a: string[] | undefined) => (a ? a.map(f) : a);
  const block = (b: Block): Block => {
    switch (b.t) {
      case "p":
      case "h":
        return { ...b, text: f(b.text) };
      case "list":
        return { ...b, items: b.items.map(f) };
      case "table":
        return { ...b, head: b.head.map(f), rows: b.rows.map((r) => r.map(f)) };
      case "layers":
        return {
          ...b,
          layers: b.layers.map((l) => ({
            ...l,
            label: l.label === undefined ? undefined : f(l.label),
            nodes: l.nodes.map((n) => ({ ...n, title: f(n.title), sub: n.sub === undefined ? undefined : f(n.sub) })),
          })),
          links: b.links.map(f),
        };
      default:
        return b; // code stays as written
    }
  };
  const item = (it: GuideItem): GuideItem =>
    skip?.(it)
      ? it
      : {
    ...it,
    title: f(it.title),
    where: f(it.where),
    who: f(it.who),
    summary: f(it.summary),
    intro: list(it.intro),
    steps: it.steps.map(f),
    simple: list(it.simple),
    blocks: it.blocks?.map(block),
    see: it.see === undefined ? undefined : f(it.see),
    mistakes: list(it.mistakes),
    callouts: it.callouts?.map((c) => ({ ...c, text: f(c.text) })),
  };
  const section = (s: Section): Section => ({
    ...s,
    title: f(s.title),
    intro: s.intro === undefined ? undefined : f(s.intro),
    items: s.items?.map(item),
    groups: s.groups?.map((gr) => ({ ...gr, title: f(gr.title), items: gr.items.map(item) })),
    terms: s.terms?.map((t) => ({ term: f(t.term), def: f(t.def) })),
  });
  return {
    ...g,
    title: f(g.title),
    intro: g.intro.map(f),
    sections: g.sections.map(section),
    news: g.news.map((n) => ({ ...n, text: f(n.text) })),
  };
}

// Every distinct English string of a guide, in reading order.
export function guideStrings(g: Guide): string[] {
  const seen = new Set<string>();
  mapGuideText(g, (s) => {
    if (s.trim()) seen.add(s);
    return s;
  });
  return [...seen];
}

export type GuideTr = Record<string, string>;

const VERSION_WORD: Record<string, string> = { fr: "Version", de: "Version", es: "Versión", it: "Versione", pt: "Versão", nl: "Versie" };
const LOCALE: Record<string, string> = { fr: "fr-FR", de: "de-DE", es: "es-ES", it: "it-IT", pt: "pt-PT", nl: "nl-NL" };

// "Version 1.1 · December 2026" -> the same line in the reader's language.
function translateVersion(v: string, lang: string): string {
  const m = /^Version (\S+) · ([A-Za-z]+) (\d{4})$/.exec(v);
  if (!m || !VERSION_WORD[lang]) return v;
  const d = new Date(`${m[2]} 1, ${m[3]} 00:00:00 UTC`);
  if (Number.isNaN(d.getTime())) return v;
  const month = d.toLocaleDateString(LOCALE[lang], { month: "long", timeZone: "UTC" });
  return `${VERSION_WORD[lang]} ${m[1]} · ${month} ${m[3]}`;
}

// Text an admin has edited in the app is shown exactly as written (never mixed
// with the built-in translation), so edited tasks are left alone.
export function translateGuide(g: Guide, tr: GuideTr | undefined, lang: string): Guide {
  if (!tr) return g;
  const out = mapGuideText(g, (s) => tr[s] ?? s, (it) => !!it.edited);
  out.version = translateVersion(g.version, lang);
  out.pdfVersion = g.version;
  return out;
}

// Loads the translations for a language (English or an unknown code = none).
export async function loadGuideTr(lang: string): Promise<GuideTr | undefined> {
  switch (lang) {
    case "fr":
      return (await import("./tr/fr")).default;
    case "de":
      return (await import("./tr/de")).default;
    case "es":
      return (await import("./tr/es")).default;
    case "it":
      return (await import("./tr/it")).default;
    case "pt":
      return (await import("./tr/pt")).default;
    case "nl":
      return (await import("./tr/nl")).default;
    default:
      return undefined;
  }
}
