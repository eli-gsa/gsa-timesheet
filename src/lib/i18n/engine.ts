import { DICT_ROWS } from "./dict";
import { NON_EN, type LangCode } from "./languages";

// Translates the screen in the browser. The app's own text is English; this walks
// the page, swaps any text it has a translation for (whole-text match, or a
// "{0}"-style template), and keeps doing so as the page changes. Names typed by
// people, numbers and anything not in the dictionary are left alone.
// Dates: English month and weekday names are translated in any text that also
// contains a digit (so a person called "May" is never touched).

const MONTHS: Record<Exclude<LangCode, "en">, [string[], string[]]> = {
  fr: [
    ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  ],
  de: [
    ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."],
  ],
  es: [
    ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"],
  ],
  it: [
    ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
    ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"],
  ],
  pt: [
    ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
    ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  ],
  nl: [
    ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
  ],
};
const DAYS: Record<Exclude<LangCode, "en">, [string[], string[]]> = {
  fr: [["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"], ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"]],
  de: [["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"], ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]],
  es: [["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"], ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]],
  it: [["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"], ["lun", "mar", "mer", "gio", "ven", "sab", "dom"]],
  pt: [["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"], ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]],
  nl: [["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"], ["ma", "di", "wo", "do", "vr", "za", "zo"]],
};
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const EN_MONTHS_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EN_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const EN_DAYS_S = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Straight and curly quotes are treated as the same character on both sides.
const norm = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type Tpl = { re: RegExp; to: string };

export type Translator = (text: string) => string;

export function makeTranslator(lang: LangCode): Translator {
  if (lang === "en") return (t) => t;
  const col = NON_EN.indexOf(lang) + 1; // column in a dictionary row
  const exact = new Map<string, string>();
  const tpls: Tpl[] = [];
  for (const row of DICT_ROWS) {
    const en = norm(row[0]);
    const to = row[col];
    if (!to) continue;
    if (exact.has(en)) continue;
    if (en.includes("{0}")) {
      const re = new RegExp("^" + esc(en).replace(/\\\{(\d)\\\}/g, "(.+?)").replace(/\{(\d)\}/g, "(.+?)") + "$");
      tpls.push({ re, to });
    } else exact.set(en, to);
  }
  const m = MONTHS[lang];
  const d = DAYS[lang];
  const wordMap = new Map<string, string>();
  EN_MONTHS.forEach((x, i) => wordMap.set(x, m[0][i]));
  EN_MONTHS_S.forEach((x, i) => wordMap.set(x, m[1][i]));
  EN_DAYS.forEach((x, i) => wordMap.set(x, d[0][i]));
  EN_DAYS_S.forEach((x, i) => wordMap.set(x, d[1][i]));
  const dateRe = new RegExp("\\b(" + [...wordMap.keys()].sort((a, b) => b.length - a.length).join("|") + ")\\b", "g");

  return (text: string) => {
    const lead = text.match(/^\s*/)![0];
    const trail = text.match(/\s*$/)![0];
    const raw = text.trim().replace(/\s+/g, " ");
    if (!raw) return text;
    const core = norm(raw);
    const hit = exact.get(core);
    if (hit) return lead + hit + trail;
    for (const t of tpls) {
      const mt = core.match(t.re);
      if (mt) {
        const out = t.to.replace(/\{(\d)\}/g, (_, i) => mt[Number(i) + 1] ?? "");
        // A month name inside a filled-in value ("December 2026") is localised too.
        const dated = /\d/.test(out) ? out.replace(dateRe, (w) => wordMap.get(w) ?? w) : out;
        dateRe.lastIndex = 0;
        return lead + dated + trail;
      }
    }
    if (/\d/.test(core) && dateRe.test(raw)) {
      dateRe.lastIndex = 0;
      return lead + raw.replace(dateRe, (w) => wordMap.get(w) ?? w) + trail;
    }
    return text;
  };
}

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);
const ATTRS = ["placeholder", "title", "aria-label", "alt"];

function skipped(el: Element | null): boolean {
  return !!el && (SKIP.has(el.tagName) || !!el.closest('[translate="no"]'));
}

// Starts translating `root` and everything added to it later. Returns a stop function.
export function startTranslating(lang: LangCode, root: HTMLElement): () => void {
  if (lang === "en") return () => {};
  const tr = makeTranslator(lang);
  const lastSet = new WeakMap<Node, string>();

  const doText = (n: Text) => {
    if (skipped(n.parentElement)) return;
    const v = n.nodeValue ?? "";
    if (lastSet.get(n) === v) return; // our own output
    const out = tr(v);
    if (out !== v) {
      lastSet.set(n, out);
      n.nodeValue = out;
    }
  };
  const doEl = (el: Element) => {
    if (skipped(el)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v) continue;
      const out = tr(v);
      if (out !== v) el.setAttribute(a, out);
    }
  };
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) return doText(node as Text);
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    if (skipped(el)) return;
    doEl(el);
    const w = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let cur = w.nextNode();
    while (cur) {
      if (cur.nodeType === Node.TEXT_NODE) doText(cur as Text);
      else doEl(cur as Element);
      cur = w.nextNode();
    }
  };

  walk(root);
  const obs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") doText(m.target as Text);
      else if (m.type === "attributes") doEl(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
  });
  obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  return () => obs.disconnect();
}
