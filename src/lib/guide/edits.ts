// Edits admins make to guide text inside the app (migration 0020). The built-in
// text lives in code; the newest edit of a task overrides these fields. No server
// imports here: used by the Help page, the editor and the PDF export.
import type { Callout, Guide, GuideImage, GuideItem, NewsEntry } from "./types";
import { allItems } from "./types";

// The parts of a task an admin can edit in the app (first editor release: text of
// existing tasks only; adding, deleting and reordering tasks comes later).
export type ItemEdit = {
  title: string;
  where: string;
  summary: string;
  steps: string[];
  simple: string[];
  see: string;
  mistakes: string[];
  callouts: Callout[];
};

export type EditRow = {
  id: string;
  created_at: string;
  guide: "agent" | "admin";
  item_id: string;
  editor_id: string | null;
  action: "edit" | "restore" | "reset";
  content: ItemEdit | null;
  note: string | null;
  mark_new: boolean;
};

export type ImageRow = {
  id: string;
  guide: "agent" | "admin";
  item_id: string;
  position: number;
  caption: string;
  mime: string;
  width: number;
  height: number;
};

export const EDIT_LIMITS = { title: 200, where: 200, summary: 400, line: 1500, steps: 40, mistakes: 20, callouts: 10 };

// The editable fields of an item as they are right now.
export function editOf(it: GuideItem): ItemEdit {
  return {
    title: it.title,
    where: it.where,
    summary: it.summary,
    steps: [...it.steps],
    simple: [...(it.simple ?? [])],
    see: it.see ?? "",
    mistakes: [...(it.mistakes ?? [])],
    callouts: (it.callouts ?? []).map((c) => ({ ...c })),
  };
}

// Cleans what the editor sends: trims, drops empty lines, enforces limits.
// Returns an error message instead when something is unusable.
export function cleanEdit(e: ItemEdit): { ok: true; value: ItemEdit } | { ok: false; error: string } {
  const lines = (a: unknown, max: number, label: string): string[] | string => {
    if (!Array.isArray(a)) return `${label} is not a list.`;
    const out = a.map((x) => (typeof x === "string" ? x.trim() : "")).filter(Boolean);
    if (out.length > max) return `${label}: at most ${max} lines.`;
    if (out.some((x) => x.length > EDIT_LIMITS.line)) return `${label}: a line is too long (max ${EDIT_LIMITS.line} characters).`;
    return out;
  };
  const str = (v: unknown, max: number, label: string, required: boolean): string | { error: string } => {
    const t = typeof v === "string" ? v.trim() : "";
    if (required && !t) return { error: `${label} can't be empty.` };
    if (t.length > max) return { error: `${label} is too long (max ${max} characters).` };
    return t;
  };
  const title = str(e.title, EDIT_LIMITS.title, "Title", true);
  if (typeof title !== "string") return { ok: false, error: title.error };
  const where = str(e.where, EDIT_LIMITS.where, "Where", true);
  if (typeof where !== "string") return { ok: false, error: where.error };
  const summary = str(e.summary, EDIT_LIMITS.summary, "Summary", true);
  if (typeof summary !== "string") return { ok: false, error: summary.error };
  const see = str(e.see, EDIT_LIMITS.line, "What you should see", false);
  if (typeof see !== "string") return { ok: false, error: see.error };
  const steps = lines(e.steps, EDIT_LIMITS.steps, "Steps");
  if (typeof steps === "string") return { ok: false, error: steps };
  const simple = lines(e.simple, EDIT_LIMITS.steps, "Short steps");
  if (typeof simple === "string") return { ok: false, error: simple };
  const mistakes = lines(e.mistakes, EDIT_LIMITS.mistakes, "Common mistakes");
  if (typeof mistakes === "string") return { ok: false, error: mistakes };
  if (!Array.isArray(e.callouts) || e.callouts.length > EDIT_LIMITS.callouts) return { ok: false, error: "Too many callouts." };
  const callouts: Callout[] = [];
  for (const c of e.callouts) {
    const text = typeof c?.text === "string" ? c.text.trim() : "";
    if (!text) continue;
    if (text.length > EDIT_LIMITS.line) return { ok: false, error: "A callout is too long." };
    if (c.kind !== "tip" && c.kind !== "note" && c.kind !== "warning") return { ok: false, error: "Unknown callout type." };
    callouts.push({ kind: c.kind, text });
  }
  return { ok: true, value: { title, where, summary, steps, simple, see, mistakes, callouts } };
}

// Which fields differ between two versions (for the history list).
export function changedFields(a: ItemEdit | null, b: ItemEdit | null): string[] {
  if (!a || !b) return [];
  const names: [keyof ItemEdit, string][] = [
    ["title", "title"],
    ["where", "where"],
    ["summary", "summary"],
    ["steps", "steps"],
    ["simple", "short steps"],
    ["see", "what you should see"],
    ["mistakes", "common mistakes"],
    ["callouts", "callouts"],
  ];
  return names.filter(([k]) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(([, n]) => n);
}

// Puts the newest edits, screenshots and "mark as new" notes onto a freshly built
// guide (mutates it). `current` is one row per task (the newest); `newsRows` are
// every row ever saved with "mark as new" ticked.
export function applyEdits(g: Guide, current: EditRow[], newsRows: EditRow[], images: ImageRow[]): Guide {
  const byId = new Map(allItems(g).map((x) => [x.item.id, x.item]));
  let latest = g.updated;
  for (const r of current) {
    if (r.guide !== g.id || !r.content || r.action === "reset") continue;
    const it = byId.get(r.item_id);
    if (!it) continue;
    const c = r.content;
    it.title = c.title;
    it.where = c.where;
    it.summary = c.summary;
    it.steps = c.steps;
    it.simple = c.simple.length ? c.simple : undefined;
    it.see = c.see || undefined;
    it.mistakes = c.mistakes.length ? c.mistakes : undefined;
    it.callouts = c.callouts;
    it.edited = true;
    const d = r.created_at.slice(0, 10);
    if (d > latest) latest = d;
  }
  const news: NewsEntry[] = [];
  for (const r of newsRows) {
    if (r.guide !== g.id || !r.mark_new) continue;
    const it = byId.get(r.item_id);
    const date = r.created_at.slice(0, 10);
    news.push({ date, text: r.note || `Updated: ${it?.title ?? r.item_id}`, itemId: it ? it.id : undefined });
    if (it && (!it.addedOn || date > it.addedOn)) it.addedOn = date;
    if (date > latest) latest = date;
  }
  g.news = [...news, ...g.news].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  for (const im of images) {
    if (im.guide !== g.id) continue;
    const it = byId.get(im.item_id);
    if (!it) continue;
    const gi: GuideImage = { id: im.id, caption: im.caption, w: im.width, h: im.height, mime: im.mime };
    (it.images ??= []).push(gi);
  }
  g.updated = latest;
  return g;
}
