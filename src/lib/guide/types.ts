// Help guide content model. The same data drives the in-app Help tab, the search
// and the PDF export, so a task is written once. Inline **bold** marks button and
// menu names exactly as they appear on screen.

export type GuideId = "agent" | "admin";

export type Callout = { kind: "tip" | "note" | "warning"; text: string };

// Extra content for the developer handover section (shown in the detailed Admin
// guide only). Rendered the same way in the app and in the PDF.
export type Block =
  | { t: "p"; text: string }
  | { t: "h"; text: string }
  | { t: "list"; items: string[]; ordered?: boolean }
  | { t: "table"; head: string[]; rows: string[][]; widths?: number[] } // widths: relative column weights
  | { t: "code"; text: string }
  // A stack of rows of boxes; links[i] is the caption of the arrow between row i and row i+1.
  | { t: "layers"; layers: { label?: string; nodes: { title: string; sub?: string }[] }[]; links: string[] };

// One task (or troubleshooting entry). Every task uses the same template:
// summary, who can do it, where, steps, what you should see, common mistakes.
export type GuideItem = {
  id: string; // stable address (#id) used by links and "?" buttons: never change once published
  num: string; // "G1" (tasks), "GT1" (troubleshooting); assigned by numberGuide()
  title: string;
  where: string; // menu path, e.g. "My Timesheet > Leads"
  who: string; // e.g. "Every agent"
  summary: string; // one line, shown in the task list and in search results
  keywords: string[]; // extra words people might type; searched like the title
  intro?: string[]; // optional paragraphs before the steps
  steps: string[];
  simple?: string[]; // short steps for the simple Admin guide; falls back to `steps` when empty
  blocks?: Block[]; // tables, code and diagrams (developer handover)
  see?: string; // "What you should see"
  mistakes?: string[]; // "Common mistakes"
  callouts?: Callout[];
  addedOn?: string; // ISO date: shows a "New" badge and a What's new entry
  images?: GuideImage[]; // screenshots admins attached in the app (shown after the steps)
  edited?: boolean; // true when an admin has changed the built-in text in the app
};

// A screenshot attached to a task. The picture itself is fetched from /help/image/<id>.
// builtin: ships with the app (ids start with "b-"); it cannot be edited or deleted in the editor.
export type GuideImage = { id: string; caption: string; w: number; h: number; mime: string; builtin?: boolean };

export type SectionKind = "task" | "trouble" | "rules" | "developer" | "glossary" | "contacts" | "news";

export type Section = {
  id: string;
  title: string;
  kind: SectionKind;
  intro?: string;
  defaultOpen: boolean; // starting state in the app (the PDF always prints everything)
  items?: GuideItem[]; // task / trouble / rules
  groups?: { id: string; title: string; items: GuideItem[] }[]; // trouble: grouped by app tab
  terms?: { term: string; def: string }[]; // glossary
};

export type NewsEntry = { date: string; text: string; itemId?: string };

export type Guide = {
  id: GuideId;
  title: string;
  version: string; // shown on the cover and in the footer
  pdfVersion?: string; // the English version line, kept for the PDF file name when `version` is translated
  edition?: string; // "Simple" | "Detailed" (Admin guide only): shown on the cover, footer and file name
  updated: string; // ISO date of the last update
  intro: string[]; // purpose of the document
  sections: Section[];
  news: NewsEntry[];
};

export type Contact = { name: string; email: string; contact_role: "head_admin" | "head_technical" };

export const CONTACT_LABEL: Record<Contact["contact_role"], string> = {
  head_admin: "Head admin",
  head_technical: "Head technical",
};

// Every item of a guide in reading order, with the section/group it sits in.
export function allItems(g: Guide): { item: GuideItem; section: Section; group?: string }[] {
  const out: { item: GuideItem; section: Section; group?: string }[] = [];
  for (const s of g.sections) {
    for (const it of s.items ?? []) out.push({ item: it, section: s });
    for (const gr of s.groups ?? []) for (const it of gr.items) out.push({ item: it, section: s, group: gr.title });
  }
  return out;
}

// Gives tasks G1, G2... and troubleshooting entries GT1, GT2... in reading order.
export function numberGuide(g: Guide, taskPrefix: string): Guide {
  let t = 0;
  let tr = 0;
  let dv = 0;
  for (const s of g.sections) {
    const list = [...(s.items ?? []), ...(s.groups ?? []).flatMap((gr) => gr.items)];
    for (const it of list) {
      if (s.kind === "task") it.num = `${taskPrefix}${++t}`;
      else if (s.kind === "trouble") it.num = `${taskPrefix}T${++tr}`;
      else if (s.kind === "developer") it.num = `${taskPrefix}D${++dv}`;
      else it.num = "";
    }
  }
  return g;
}

// Plain text of an item (used by search and the PDF table of contents).
export function plain(s: string): string {
  return s.replace(/\*\*/g, "").replace(/`/g, "");
}

// The simple edition of a guide: each task keeps only its short steps and its
// warnings (a task with no short steps falls back to its detailed steps); the
// developer handover is left out. Glossary, troubleshooting, rules, contacts and
// What's new are kept. Built from the detailed guide so the two never drift apart.
export function toSimple(g: Guide): Guide {
  const slim = (it: GuideItem): GuideItem => ({
    ...it,
    steps: it.simple && it.simple.length > 0 ? it.simple : it.steps,
    intro: undefined,
    see: undefined,
    mistakes: undefined,
    blocks: undefined,
    callouts: (it.callouts ?? []).filter((c) => c.kind === "warning"),
  });
  return {
    ...g,
    edition: "Simple",
    sections: g.sections
      .filter((s) => s.kind !== "developer")
      .map((s) => ({
        ...s,
        items: s.items?.map(slim),
        groups: s.groups?.map((gr) => ({ ...gr, items: gr.items.map(slim) })),
      })),
  };
}

// All the text inside a list of blocks, flattened (used by search).
export function blockText(blocks: Block[] | undefined): string[] {
  const out: string[] = [];
  for (const b of blocks ?? []) {
    if (b.t === "p" || b.t === "h" || b.t === "code") out.push(b.text);
    else if (b.t === "list") out.push(...b.items);
    else if (b.t === "table") {
      out.push(b.head.join(" "));
      for (const r of b.rows) out.push(r.join(" "));
    } else if (b.t === "layers") {
      for (const l of b.layers) out.push([l.label ?? "", ...l.nodes.map((n) => `${n.title} ${n.sub ?? ""}`)].join(" "));
      out.push(...b.links);
    }
  }
  return out;
}
