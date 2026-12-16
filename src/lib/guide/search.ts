import { allItems, blockText, plain, type Guide, type GuideItem, type Section } from "./types";

// Client-side search over a guide. Titles, keywords and body text are searched
// alike (weighted so a title hit ranks above a body hit), similar spellings and
// words are matched, and the best-matching sentence is returned as the snippet.

// Multi-word phrases folded to one word before tokenizing.
const PHRASES: [RegExp, string][] = [
  [/\btime[\s-]?zones?\b/g, "timezone"],
  [/\buk time\b/g, "timezone"],
  [/\b(log|sign)[\s-]?in\b/g, "login"],
  [/\bsignin\b/g, "login"],
  [/\bview window\b/g, "viewwindow"],
];

// Words people use interchangeably (single words only, after phrase folding).
const SYNONYMS: string[][] = [
  ["timezone", "utc", "gmt", "bst", "clock", "daylight"],
  ["fix", "change", "edit", "correct", "amend", "undo"],
  ["delete", "remove", "clear", "erase"],
  ["login", "access", "password", "google"],
  ["campaign", "project"],
  ["pdf", "download", "export", "print"],
  ["lead", "prospect"],
  ["bonus", "commission", "payout"],
  ["schedule", "assigned", "allocation"],
  ["limit", "restriction", "blocked", "cap"],
  ["contact", "support"],
  ["mistake", "wrong", "error"],
];

const STOP = new Set(["the", "a", "an", "of", "to", "in", "on", "for", "and", "or", "is", "are", "my", "i", "it", "how", "do", "can", "what", "where", "me", "at", "by", "be"]);

function stem(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  return w;
}

export function tokenize(s: string): string[] {
  let t = plain(s).toLowerCase();
  for (const [re, to] of PHRASES) t = t.replace(re, to);
  return t
    .replace(/[^a-z0-9\s'/-]/g, " ")
    .split(/[\s/-]+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter((w) => w && !STOP.has(w))
    .map(stem);
}

// word -> its synonym group id (single words only; phrases are folded in below)
const WORD_GROUP = new Map<string, number>();
SYNONYMS.forEach((grp, i) => {
  for (const w of grp) if (!WORD_GROUP.has(w)) WORD_GROUP.set(w, i);
});

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// How well a query word matches a document word: 0 = no match.
function wordScore(q: string, d: string): number {
  if (q === d) return 1;
  if (d.startsWith(q) && q.length >= 2) return 0.8; // typing as you go
  const g = WORD_GROUP.get(q);
  if (g !== undefined && WORD_GROUP.get(d) === g) return 0.7;
  if (q.length >= 4 && d.includes(q)) return 0.5;
  const max = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
  if (max > 0 && editDistance(q, d, max) <= max) return 0.6;
  return 0;
}

export type SearchHit = {
  guide: string;
  item: GuideItem;
  section: Section;
  group?: string;
  score: number;
  snippet: string;
  matched: string[]; // lower-case query words to highlight in snippet
};

type Field = { text: string; weight: number };

function fieldsOf(it: GuideItem): Field[] {
  const f: Field[] = [
    { text: it.title, weight: 5 },
    { text: it.keywords.join(" "), weight: 3 },
    { text: it.summary, weight: 3 },
    { text: it.where, weight: 2 },
  ];
  for (const p of it.intro ?? []) f.push({ text: p, weight: 1.5 });
  for (const s of it.steps) f.push({ text: s, weight: 1 });
  if (it.see) f.push({ text: it.see, weight: 1 });
  for (const m of it.mistakes ?? []) f.push({ text: m, weight: 1 });
  for (const c of it.callouts ?? []) f.push({ text: c.text, weight: 1 });
  for (const b of blockText(it.blocks)) f.push({ text: b, weight: 1 });
  return f;
}

// Split text into sentence-like pieces for snippets.
function pieces(text: string): string[] {
  return plain(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function searchGuide(guide: Guide, query: string, limit = 8): SearchHit[] {
  const qs = tokenize(query);
  if (qs.length === 0) return [];
  const hits: SearchHit[] = [];

  for (const { item, section, group } of allItems(guide)) {
    const fields = fieldsOf(item);
    let total = 0;
    let matchedWords = 0;
    const matched = new Set<string>();
    let bestPiece = { text: "", score: 0 };

    for (const q of qs) {
      let bestForWord = 0;
      for (const f of fields) {
        const words = tokenize(f.text);
        let fieldBest = 0;
        for (const d of words) {
          const s = wordScore(q, d);
          if (s > fieldBest) fieldBest = s;
        }
        if (fieldBest > 0) {
          bestForWord = Math.max(bestForWord, fieldBest * f.weight);
          matched.add(q);
        }
      }
      if (bestForWord > 0) matchedWords++;
      total += bestForWord;
    }
    if (matchedWords === 0) continue;

    // Reward items matching every word; heavily penalise partial matches.
    const coverage = matchedWords / qs.length;
    let score = total * coverage * coverage;
    // exact phrase bonus
    const joined = plain(`${item.title} ${item.summary}`).toLowerCase();
    if (joined.includes(plain(query).toLowerCase().trim())) score *= 1.5;

    // Snippet = the sentence (outside the title) that matches the most query words.
    for (const f of fields.slice(1)) {
      for (const p of pieces(f.text)) {
        const pw = tokenize(p);
        let n = 0;
        for (const q of qs) if (pw.some((d) => wordScore(q, d) >= 0.5)) n++;
        const sc = n + f.weight * 0.01;
        if (sc > bestPiece.score) bestPiece = { text: p, score: sc };
      }
    }
    const snippet = bestPiece.text || item.summary;
    hits.push({ guide: guide.id, item, section, group, score, snippet, matched: [...matched] });
  }

  hits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
  return hits.slice(0, limit);
}

// Split a snippet into plain/highlighted runs for rendering without innerHTML.
export function highlightRuns(text: string, qWords: string[]): { text: string; hit: boolean }[] {
  const t = plain(text);
  const runs: { text: string; hit: boolean }[] = [];
  const re = /[A-Za-z0-9']+|[^A-Za-z0-9']+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const tok = m[0];
    const isWord = /^[A-Za-z0-9']/.test(tok);
    const hit = isWord && qWords.some((q) => wordScore(q, stem(tok.toLowerCase())) >= 0.5);
    const last = runs[runs.length - 1];
    if (last && last.hit === hit) last.text += tok;
    else runs.push({ text: tok, hit });
  }
  return runs;
}
