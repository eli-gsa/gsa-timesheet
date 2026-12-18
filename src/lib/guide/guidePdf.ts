import {
  PDFDocument,
  PDFFont,
  PDFHexString,
  PDFName,
  PDFNull,
  PDFObject,
  PDFPage,
  PDFRef,
  StandardFonts,
  appendBezierCurve,
  clip,
  closePath,
  endPath,
  fill,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setFillingColor,
  setLineWidth,
  setStrokingColor,
  stroke,
} from "pdf-lib";
import { LOGO_ASPECT, LOGO_PNG_BASE64 } from "@/lib/logoData";
import { b64ToBytes, safe } from "@/lib/pdfKit";
import { LOCALES, pdfLabels, type PdfLabels } from "./pdfLabels";
import { plain, type Block, type Callout, type Contact, type Guide, type GuideImage, type GuideItem, type Section } from "./types";

export type ImageBytes = Map<string, { mime: string; bytes: Uint8Array }>;

// Renders a guide as an A4 portrait PDF: cover, contents (task list with menu
// path and page numbers), then everything expanded. Two passes: the first
// records the page each heading lands on, the second prints those numbers in
// the contents (its length does not depend on the numbers, so they line up).

const INK = rgb(0.11, 0.11, 0.1);
const BODY = rgb(0.17, 0.17, 0.16);
const MUTED = rgb(0.45, 0.44, 0.42);
const RULE = rgb(0.85, 0.84, 0.81);
const NAVY = rgb(0.122, 0.227, 0.373);
const BLUE = rgb(0.165, 0.471, 0.839);
const BAND = rgb(0.93, 0.95, 0.985);
const WHITE = rgb(1, 1, 1);

const CALLOUT: Record<Callout["kind"], { bg: ReturnType<typeof rgb>; bar: ReturnType<typeof rgb> }> = {
  tip: { bg: rgb(0.935, 0.973, 0.945), bar: rgb(0.114, 0.478, 0.271) },
  note: { bg: rgb(0.933, 0.957, 0.988), bar: rgb(0.165, 0.471, 0.839) },
  warning: { bg: rgb(0.992, 0.953, 0.906), bar: rgb(0.698, 0.369, 0.035) },
};

type Word = { t: string; bold: boolean; glue: boolean }; // glue: no space before it (e.g. a full stop after bold text)
type Line = Word[];

const W = 595.28;
const H = 841.89;
const M = 56;
const CW = W - 2 * M;
const FOOT = 40;

function fmtDate(iso: string, locale = "en-GB") {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

class Writer {
  pdf!: PDFDocument;
  reg!: PDFFont;
  bold!: PDFFont;
  mono!: PDFFont;
  logo!: Awaited<ReturnType<PDFDocument["embedPng"]>>;
  page!: PDFPage;
  y = 0;
  pageNo = 0;
  coverPage = 1;
  L: PdfLabels = pdfLabels("en");

  static async create(title: string, L: PdfLabels) {
    const w = new Writer();
    w.L = L;
    w.pdf = await PDFDocument.create();
    w.pdf.setTitle(safe(title));
    w.pdf.setProducer("GSA Timesheet");
    w.reg = await w.pdf.embedFont(StandardFonts.Helvetica);
    w.bold = await w.pdf.embedFont(StandardFonts.HelveticaBold);
    w.mono = await w.pdf.embedFont(StandardFonts.Courier);
    w.logo = await w.pdf.embedPng(b64ToBytes(LOGO_PNG_BASE64));
    return w;
  }

  newPage() {
    this.page = this.pdf.addPage([W, H]);
    this.pageNo = this.pdf.getPageCount();
    this.y = H - M;
  }
  ensure(h: number) {
    if (this.y - h < M + FOOT - 10) this.newPage();
  }

  // Split "**bold** and plain" into words carrying their weight.
  words(text: string): Word[] {
    const out: Word[] = [];
    let spaceBefore = true; // is there whitespace between the previous token and the next?
    safe(text)
      .replace(/`/g, "")
      .split(/\*\*(.+?)\*\*/g)
      .forEach((seg, i) => {
        for (const tok of seg.split(/(\s+)/)) {
          if (!tok) continue;
          if (/^\s+$/.test(tok)) {
            spaceBefore = true;
            continue;
          }
          out.push({ t: tok, bold: i % 2 === 1, glue: !spaceBefore && out.length > 0 });
          spaceBefore = false;
        }
      });
    return out;
  }

  wrap(text: string, size: number, maxW: number): Line[] {
    const lines: Line[] = [];
    let cur: Line = [];
    let curW = 0;
    const sp = this.reg.widthOfTextAtSize(" ", size);
    for (const w of this.words(text)) {
      const ww = (w.bold ? this.bold : this.reg).widthOfTextAtSize(w.t, size);
      const gap = cur.length && !w.glue ? sp : 0;
      if (cur.length && !w.glue && curW + gap + ww > maxW) {
        lines.push(cur);
        cur = [{ ...w, glue: false }];
        curW = ww;
      } else {
        curW += gap + ww;
        cur.push(w);
      }
    }
    if (cur.length) lines.push(cur);
    return lines;
  }

  drawLine(line: Line, x: number, y: number, size: number, color = BODY) {
    const sp = this.reg.widthOfTextAtSize(" ", size);
    let cx = x;
    line.forEach((w, i) => {
      const f = w.bold ? this.bold : this.reg;
      if (i > 0 && !w.glue) cx += sp;
      this.page.drawText(w.t, { x: cx, y, size, font: f, color: w.bold ? INK : color });
      cx += f.widthOfTextAtSize(w.t, size);
    });
  }

  // A wrapped paragraph that may flow across pages.
  para(text: string, o: { size?: number; x?: number; width?: number; color?: ReturnType<typeof rgb>; after?: number } = {}) {
    const size = o.size ?? 10;
    const x = o.x ?? M;
    const lh = size * 1.45;
    const lines = this.wrap(text, size, o.width ?? CW - (x - M));
    for (const l of lines) {
      this.ensure(lh);
      this.drawLine(l, x, this.y - size, size, o.color ?? BODY);
      this.y -= lh;
    }
    this.y -= o.after ?? 4;
  }

  label(text: string) {
    this.ensure(46); // keep a label with the text that follows it
    this.page.drawText(safe(text.toUpperCase()), { x: M, y: this.y - 8, size: 7.5, font: this.bold, color: MUTED });
    this.y -= 15;
  }

  numbered(items: string[]) {
    items.forEach((s, i) => {
      const lines = this.wrap(s, 10, CW - 26);
      const lh = 14.5;
      this.ensure(lh * Math.min(lines.length, 2) + 2);
      this.page.drawText(`${i + 1}.`, { x: M + 4, y: this.y - 10, size: 10, font: this.bold, color: BLUE });
      for (const l of lines) {
        this.ensure(lh);
        this.drawLine(l, M + 26, this.y - 10, 10);
        this.y -= lh;
      }
      this.y -= 2;
    });
    this.y -= 2;
  }

  bullets(items: string[]) {
    for (const s of items) {
      const lines = this.wrap(s, 10, CW - 20);
      const lh = 14.5;
      this.ensure(lh * Math.min(lines.length, 2));
      this.page.drawCircle({ x: M + 8, y: this.y - 7, size: 1.6, color: BLUE });
      for (const l of lines) {
        this.ensure(lh);
        this.drawLine(l, M + 20, this.y - 10, 10);
        this.y -= lh;
      }
      this.y -= 2;
    }
    this.y -= 2;
  }

  callout(c: Callout) {
    const st = CALLOUT[c.kind];
    const size = 9.5;
    const lh = 13.5;
    const label = this.L[c.kind];
    const labW = this.bold.widthOfTextAtSize(label, 7.5) + 8;
    // the label sits at the start of the first line; wrap conservatively for all lines
    const body = this.wrap(c.text, size, CW - 24 - labW);
    const h = body.length * lh + 12;
    this.ensure(h + 6);
    const top = this.y;
    this.page.drawRectangle({ x: M, y: top - h, width: CW, height: h, color: st.bg });
    this.page.drawRectangle({ x: M, y: top - h, width: 3, height: h, color: st.bar });
    this.page.drawText(label, { x: M + 12, y: top - 6 - size + 0.5, size: 7.5, font: this.bold, color: st.bar });
    body.forEach((l, i) => this.drawLine(l, M + 12 + (i === 0 ? labW : 0), top - 6 - size - i * lh, size));
    this.y -= h + 6;
  }

  // ---- screenshots: half width, rounded frame, soft shadow, caption below
  private embedded = new Map<string, Awaited<ReturnType<PDFDocument["embedPng"]>>>();
  private rounded(x: number, y: number, w: number, h: number, r: number) {
    const c = r * 0.5523;
    return [
      moveTo(x + r, y),
      lineTo(x + w - r, y),
      appendBezierCurve(x + w - r + c, y, x + w, y + r - c, x + w, y + r),
      lineTo(x + w, y + h - r),
      appendBezierCurve(x + w, y + h - r + c, x + w - r + c, y + h, x + w - r, y + h),
      lineTo(x + r, y + h),
      appendBezierCurve(x + r - c, y + h, x, y + h - r + c, x, y + h - r),
      lineTo(x, y + r),
      appendBezierCurve(x, y + r - c, x + r - c, y, x + r, y),
      closePath(),
    ];
  }
  async image(im: GuideImage, data: ImageBytes) {
    const src = data.get(im.id);
    if (!src) return;
    let img = this.embedded.get(im.id);
    if (!img) {
      try {
        img = src.mime === "image/jpeg" ? await this.pdf.embedJpg(src.bytes) : await this.pdf.embedPng(src.bytes);
      } catch {
        return; // a damaged picture must never stop the whole guide from printing
      }
      this.embedded.set(im.id, img);
    }
    // Wide screenshots (whole screens) get the full text width so the small print stays readable;
    // narrow ones (a menu, a dialog) stay modest. Very tall ones are scaled down to fit.
    let width = im.w >= 700 ? CW : Math.min(CW / 2, 300);
    if ((width * im.h) / im.w > 330) width = (330 * im.w) / im.h;
    const height = (width * im.h) / im.w;
    const cap = im.caption ? this.wrap(im.caption, 8.5, width) : [];
    const capH = cap.length ? cap.length * 11.5 + 6 : 0;
    this.ensure(height + capH + 18);
    const x = M;
    const y = this.y - 6 - height;
    const r = 6;
    const pg = this.page;
    // shadow: two soft offset layers behind the picture
    pg.pushOperators(
      pushGraphicsState(), setFillingColor(rgb(0.9, 0.9, 0.88)), ...this.rounded(x + 1.5, y - 2.5, width, height, r), fill(), popGraphicsState(),
      pushGraphicsState(), setFillingColor(rgb(0.94, 0.94, 0.92)), ...this.rounded(x + 0.5, y - 1.2, width + 1, height + 1, r), fill(), popGraphicsState()
    );
    // the picture, clipped to the rounded frame
    pg.pushOperators(pushGraphicsState(), ...this.rounded(x, y, width, height, r), clip(), endPath());
    pg.drawImage(img, { x, y, width, height });
    pg.pushOperators(popGraphicsState());
    // thin frame line
    pg.pushOperators(
      pushGraphicsState(), setStrokingColor(rgb(0.8, 0.79, 0.75)), setLineWidth(0.6), ...this.rounded(x, y, width, height, r), stroke(), popGraphicsState()
    );
    this.y = y - 6;
    if (cap.length) {
      cap.forEach((l, i) => this.drawLine(l, x, this.y - 8.5 - i * 11.5, 8.5, MUTED));
      this.y -= capH;
    }
    this.y -= 6;
  }

  // ---- developer-handover blocks
  code(text: string) {
    const size = 8.5;
    const lh = 12;
    const maxChars = Math.floor((CW - 16) / this.mono.widthOfTextAtSize("M", size));
    const lines: string[] = [];
    for (const raw of safe(text).split("\n")) {
      let r = raw;
      while (r.length > maxChars) {
        lines.push(r.slice(0, maxChars));
        r = r.slice(maxChars);
      }
      lines.push(r);
    }
    lines.forEach((l, i) => {
      this.ensure(lh + 2);
      this.page.drawRectangle({ x: M, y: this.y - lh, width: CW, height: lh, color: rgb(0.965, 0.96, 0.945) });
      this.page.drawText(l, { x: M + 8, y: this.y - lh + 3.5, size, font: this.mono, color: BODY });
      this.y -= lh;
      if (i === lines.length - 1) this.y -= 6;
    });
  }

  table(head: string[], rows: string[][], widths?: number[]) {
    const size = 8.5;
    const lh = 11.5;
    const pad = 5;
    const wts = widths ?? head.map(() => 1);
    const tot = wts.reduce((a, c) => a + c, 0);
    const colW = wts.map((x) => (x / tot) * CW);
    const drawHead = () => {
      this.ensure(30);
      this.page.drawRectangle({ x: M, y: this.y - 18, width: CW, height: 18, color: BAND });
      let cx = M;
      head.forEach((h, i) => {
        this.page.drawText(safe(h.toUpperCase()), { x: cx + pad, y: this.y - 12, size: 7, font: this.bold, color: MUTED });
        cx += colW[i];
      });
      this.y -= 18;
    };
    drawHead();
    for (const r of rows) {
      const wrapped = r.map((c, i) => this.wrap(c, size, colW[i] - 2 * pad));
      const h = Math.max(...wrapped.map((l) => l.length)) * lh + 2 * pad - 2;
      if (this.y - h < M + FOOT - 10) {
        this.newPage();
        drawHead();
      }
      let cx = M;
      wrapped.forEach((lines, i) => {
        lines.forEach((l, k) => this.drawLine(l, cx + pad, this.y - pad - size - k * lh + 2, size));
        cx += colW[i];
      });
      this.y -= h;
      this.page.drawLine({ start: { x: M, y: this.y }, end: { x: W - M, y: this.y }, thickness: 0.4, color: RULE });
    }
    this.y -= 8;
  }

  layers(b: Extract<Block, { t: "layers" }>) {
    const GAP = 10;
    const ARROW = 30;
    const size = 8;
    // measure
    const rows = b.layers.map((l) => {
      const n = l.nodes.length;
      const nodeW = Math.min(220, (CW - GAP * (n - 1)) / n);
      const boxes = l.nodes.map((nd) => {
        const sub = nd.sub ? this.wrap(nd.sub, size, nodeW - 14) : [];
        return { nd, sub, h: 26 + sub.length * 10.5 };
      });
      return { l, nodeW, boxes, h: Math.max(...boxes.map((x) => x.h)) + (l.label ? 12 : 0) };
    });
    const total = rows.reduce((a, r) => a + r.h, 0) + ARROW * (rows.length - 1) + 8;
    this.ensure(total);
    let y = this.y;
    rows.forEach((r, ri) => {
      if (r.l.label) {
        const lab = safe(r.l.label.toUpperCase());
        this.page.drawText(lab, { x: M + (CW - this.bold.widthOfTextAtSize(lab, 7)) / 2, y: y - 8, size: 7, font: this.bold, color: MUTED });
        y -= 12;
      }
      const rowW = r.boxes.length * r.nodeW + GAP * (r.boxes.length - 1);
      let x = M + (CW - rowW) / 2;
      const boxH = Math.max(...r.boxes.map((q) => q.h));
      r.boxes.forEach((q) => {
        this.page.drawRectangle({ x, y: y - boxH, width: r.nodeW, height: boxH, color: BAND, borderColor: rgb(0.725, 0.827, 0.953), borderWidth: 0.8 });
        const tt = safe(q.nd.title);
        this.page.drawText(tt, { x: x + (r.nodeW - this.bold.widthOfTextAtSize(tt, 9.5)) / 2, y: y - 15, size: 9.5, font: this.bold, color: NAVY });
        q.sub.forEach((ln, k) => {
          const text = ln.map((wd, i) => (i > 0 && !wd.glue ? " " : "") + wd.t).join("");
          this.page.drawText(text, { x: x + (r.nodeW - this.reg.widthOfTextAtSize(text, size)) / 2, y: y - 27 - k * 10.5, size, font: this.reg, color: BODY });
        });
        x += r.nodeW + GAP;
      });
      y -= boxH;
      if (ri < rows.length - 1) {
        const cx = W / 2;
        this.page.drawLine({ start: { x: cx, y: y - 3 }, end: { x: cx, y: y - ARROW + 9 }, thickness: 1.1, color: BLUE });
        this.page.drawLine({ start: { x: cx - 3.5, y: y - ARROW + 14 }, end: { x: cx, y: y - ARROW + 9 }, thickness: 1.1, color: BLUE });
        this.page.drawLine({ start: { x: cx + 3.5, y: y - ARROW + 14 }, end: { x: cx, y: y - ARROW + 9 }, thickness: 1.1, color: BLUE });
        const cap = safe(b.links[ri] ?? "");
        this.page.drawText(cap, { x: cx + 10, y: y - 17, size: 7.5, font: this.reg, color: MUTED });
        y -= ARROW;
      }
    });
    this.y = y - 12;
  }

  block(b: Block) {
    if (b.t === "p") this.para(b.text, { after: 5 });
    else if (b.t === "h") this.label(b.text);
    else if (b.t === "list") {
      if (b.ordered) this.numbered(b.items);
      else this.bullets(b.items);
    }
    else if (b.t === "code") this.code(b.text);
    else if (b.t === "table") this.table(b.head, b.rows, b.widths);
    else this.layers(b);
  }

  footer(footerText: string, total: number) {
    const pages = this.pdf.getPages();
    pages.forEach((p, i) => {
      if (i === 0) return; // no footer on the cover
      p.drawLine({ start: { x: M, y: FOOT + 6 }, end: { x: W - M, y: FOOT + 6 }, thickness: 0.4, color: RULE });
      p.drawText(safe(footerText), { x: M, y: FOOT - 8, size: 7.5, font: this.reg, color: MUTED });
      const t = this.L.page(i + 1, total);
      p.drawText(t, { x: W - M - this.reg.widthOfTextAtSize(t, 7.5), y: FOOT - 8, size: 7.5, font: this.reg, color: MUTED });
    });
  }
}

function itemsOf(s: Section): GuideItem[] {
  return [...(s.items ?? []), ...(s.groups ?? []).flatMap((g) => g.items)];
}

// ---- clickable contents + bookmarks -------------------------------------------------
type Pos = { page: number; y: number }; // 1-based page, y of the heading's top edge

function destFor(pdf: PDFDocument, t: Pos) {
  return pdf.context.obj([pdf.getPage(t.page - 1).ref, PDFName.of("XYZ"), PDFNull, Math.min(H, t.y + 6), PDFNull]);
}

// A clickable rectangle on `from` that jumps to the target position.
function addLink(pdf: PDFDocument, from: PDFPage, rect: [number, number, number, number], target: Pos) {
  const ctx = pdf.context;
  const ref = ctx.register(
    ctx.obj({ Type: "Annot", Subtype: "Link", Rect: rect, Border: [0, 0, 0], Dest: destFor(pdf, target) })
  );
  from.node.addAnnot(ref);
}

// The PDF reader's bookmark pane: sections, each with its tasks (sections start collapsed).
function addOutline(pdf: PDFDocument, entries: { title: string; level: 0 | 1; pos: Pos }[]) {
  const ctx = pdf.context;
  const nodes = entries.map((e) => ({ ...e, ref: ctx.nextRef(), kids: [] as number[], parent: -1 }));
  let cur = -1;
  nodes.forEach((n, i) => {
    if (n.level === 0) cur = i;
    else if (cur >= 0) {
      nodes[cur].kids.push(i);
      n.parent = cur;
    }
  });
  const top = nodes.map((n, i) => (n.parent === -1 ? i : -1)).filter((i) => i >= 0);
  const rootRef = ctx.nextRef();
  const set = (list: number[], parentRef: PDFRef) => {
    list.forEach((idx, k) => {
      const n = nodes[idx];
      const d: Record<string, PDFObject | string | number> = {
        Title: PDFHexString.fromText(safe(n.title)),
        Parent: parentRef,
        Dest: destFor(pdf, n.pos),
      };
      if (k > 0) d.Prev = nodes[list[k - 1]].ref;
      if (k < list.length - 1) d.Next = nodes[list[k + 1]].ref;
      if (n.kids.length) {
        d.First = nodes[n.kids[0]].ref;
        d.Last = nodes[n.kids[n.kids.length - 1]].ref;
        d.Count = -n.kids.length; // negative = collapsed
      }
      ctx.assign(n.ref, ctx.obj(d));
      if (n.kids.length) set(n.kids, n.ref);
    });
  };
  set(top, rootRef);
  ctx.assign(
    rootRef,
    ctx.obj({ Type: "Outlines", First: nodes[top[0]].ref, Last: nodes[top[top.length - 1]].ref, Count: top.length })
  );
  pdf.catalog.set(PDFName.of("Outlines"), rootRef);
  pdf.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
}

async function render(guide: Guide, contacts: Contact[], pagesIn: Map<string, Pos>, images: ImageBytes, lang: string) {
  const L = pdfLabels(lang);
  const locale = LOCALES[lang] ?? "en-GB";
  const w = await Writer.create(guide.title, L);
  const pagesOut = new Map<string, Pos>();
  const links: { page: PDFPage; rect: [number, number, number, number]; id: string }[] = [];
  const mark = (id: string, y: number) => pagesOut.set(id, { page: w.pageNo, y });

  // ---- cover
  w.newPage();
  const logoW = 170;
  const logoH = logoW / LOGO_ASPECT;
  w.page.drawImage(w.logo, { x: M, y: H - M - logoH, width: logoW, height: logoH });
  w.page.drawRectangle({ x: M, y: H * 0.5 + 20, width: 56, height: 4, color: BLUE });
  const t = safe(guide.title);
  const [a, b] = t.includes(":") ? [t.split(":")[0] + ":", t.split(":").slice(1).join(":").trim()] : [t, ""];
  w.page.drawText(a, { x: M, y: H * 0.5 - 20, size: 20, font: w.reg, color: MUTED });
  w.page.drawText(b || a, { x: M, y: H * 0.5 - 56, size: 38, font: w.bold, color: NAVY });
  w.page.drawText(safe(`${guide.edition ? guide.edition + " " + L.edition + "  |  " : ""}${guide.version}`), { x: M, y: H * 0.5 - 90, size: 14, font: w.reg, color: INK });
  w.page.drawText(safe(`${L.updated} ${fmtDate(guide.updated, locale)}`), { x: M, y: H * 0.5 - 110, size: 10, font: w.reg, color: MUTED });
  w.page.drawRectangle({ x: 0, y: 0, width: W, height: 22, color: NAVY });
  w.page.drawText(safe(L.internal), { x: M, y: 7.5, size: 8, font: w.reg, color: WHITE });

  // ---- contents
  w.newPage();
  w.page.drawText(safe(L.contents), { x: M, y: w.y - 22, size: 22, font: w.bold, color: NAVY });
  w.y -= 44;
  w.page.drawText(safe(L.contentsBlurb), { x: M, y: w.y - 8, size: 9, font: w.reg, color: MUTED });
  w.y -= 26;

  const tocSections = guide.sections.filter((s) => s.kind === "task" || s.kind === "trouble" || s.kind === "rules" || s.kind === "developer");
  const pageOf = (id: string) => (pagesIn.get(id) ? String(pagesIn.get(id)!.page) : "");
  const rowRight = (txt: string, y: number, size: number, font: PDFFont, color = BODY) =>
    w.page.drawText(txt, { x: W - M - font.widthOfTextAtSize(txt, size), y, size, font, color });
  const clip = (txt: string, font: PDFFont, size: number, maxW: number) => {
    let s = safe(txt);
    if (font.widthOfTextAtSize(s, size) <= maxW) return s;
    while (s.length > 1 && font.widthOfTextAtSize(s + "...", size) > maxW) s = s.slice(0, -1);
    return s + "...";
  };

  const tocLine = (
    heading: string | null,
    rows: { id: string; num: string; title: string; where: string; page: string }[],
    pageStr?: string,
    headingId?: string
  ) => {
    if (heading) {
      w.ensure(40);
      w.y -= 6;
      w.page.drawRectangle({ x: M, y: w.y - 17, width: CW, height: 17, color: BAND });
      w.page.drawText(clip(heading, w.bold, 9.5, CW - 60), { x: M + 6, y: w.y - 12, size: 9.5, font: w.bold, color: NAVY });
      if (pageStr) rowRight(pageStr, w.y - 12, 9.5, w.bold, NAVY);
      if (headingId) links.push({ page: w.page, rect: [M, w.y - 17, W - M, w.y], id: headingId });
      w.y -= 22;
    }
    for (const r of rows) {
      w.ensure(16);
      w.page.drawText(r.num, { x: M + 6, y: w.y - 10, size: 8, font: w.bold, color: MUTED });
      w.page.drawText(clip(r.title, w.reg, 9.5, 235), { x: M + 38, y: w.y - 10, size: 9.5, font: w.reg, color: INK });
      w.page.drawText(clip(r.where, w.reg, 8, 150), { x: M + 285, y: w.y - 10, size: 8, font: w.reg, color: MUTED });
      rowRight(r.page, w.y - 10, 9, w.reg);
      links.push({ page: w.page, rect: [M, w.y - 13, W - M, w.y + 1], id: r.id });
      w.y -= 15;
    }
  };

  for (const s of tocSections) {
    tocLine(
      s.title,
      itemsOf(s).map((it) => ({ id: it.id, num: it.num, title: plain(it.title), where: plain(it.where), page: pageOf(it.id) })),
      pageOf(s.id),
      s.id
    );
  }
  const others = guide.sections.filter((s) => s.kind === "glossary" || s.kind === "contacts" || s.kind === "news");
  tocLine(null, [], undefined);
  w.y -= 6;
  for (const s of others) {
    w.ensure(18);
    w.page.drawText(clip(s.title, w.bold, 10, 300), { x: M + 6, y: w.y - 11, size: 10, font: w.bold, color: NAVY });
    rowRight(pageOf(s.id), w.y - 11, 9.5, w.bold, NAVY);
    links.push({ page: w.page, rect: [M, w.y - 14, W - M, w.y + 2], id: s.id });
    w.y -= 18;
  }

  // ---- body
  w.newPage();
  w.page.drawText(safe(L.about), { x: M, y: w.y - 20, size: 20, font: w.bold, color: NAVY });
  w.y -= 38;
  for (const p of guide.intro) w.para(p, { size: 10.5, after: 7 });

  for (const s of guide.sections) {
    w.ensure(120);
    if (w.y < H - M - 10) w.y -= 14;
    mark(s.id, w.y);
    w.page.drawText(safe(s.title), { x: M, y: w.y - 20, size: 18, font: w.bold, color: NAVY });
    w.y -= 28;
    w.page.drawLine({ start: { x: M, y: w.y }, end: { x: W - M, y: w.y }, thickness: 1.2, color: NAVY });
    w.y -= 12;
    if (s.intro) w.para(s.intro, { color: MUTED, after: 8 });

    const drawItem = async (it: GuideItem) => {
      w.ensure(120);
      mark(it.id, w.y);
      const top = w.y;
      w.page.drawRectangle({ x: M, y: top - 22, width: CW, height: 22, color: BAND });
      if (it.num) w.page.drawText(it.num, { x: M + 8, y: top - 15, size: 8.5, font: w.bold, color: BLUE });
      w.page.drawText(clip(plain(it.title), w.bold, 11.5, CW - 70), { x: M + (it.num ? 42 : 8), y: top - 15, size: 11.5, font: w.bold, color: INK });
      w.y -= 30;
      w.para(`**${L.where}:** ${it.where}     **${L.who}:** ${it.who}`, { size: 9, color: MUTED, after: 3 });
      w.para(it.summary, { size: 10, color: BODY, after: 4 });
      for (const p of it.intro ?? []) w.para(p, { after: 4 });
      if (it.steps.length) {
        w.label(L.steps);
        w.numbered(it.steps);
      }
      for (const im of it.images ?? []) await w.image(im, images);
      for (const b of it.blocks ?? []) w.block(b);
      if (it.see) {
        w.label(L.see);
        w.para(it.see, { after: 6 });
      }
      if (it.mistakes?.length) {
        w.label(L.mistakes);
        w.bullets(it.mistakes);
      }
      for (const c of it.callouts ?? []) w.callout(c);
      w.y -= 12;
    };

    if (s.kind === "task" || s.kind === "rules" || s.kind === "developer") for (const it of s.items ?? []) await drawItem(it);

    if (s.kind === "trouble") {
      for (const g of s.groups ?? []) {
        w.ensure(140);
        w.page.drawText(safe(g.title), { x: M, y: w.y - 11, size: 11, font: w.bold, color: MUTED });
        w.y -= 22;
        for (const it of g.items) await drawItem(it);
      }
    }

    if (s.kind === "glossary") {
      for (const tm of s.terms ?? []) {
        const lines = w.wrap(tm.def, 10, CW - 150);
        const lh = 14;
        w.ensure(Math.max(lh, lines.length * lh) + 6);
        w.page.drawText(clip(tm.term, w.bold, 10, 135), { x: M, y: w.y - 10, size: 10, font: w.bold, color: INK });
        lines.forEach((l, i) => w.drawLine(l, M + 150, w.y - 10 - i * lh, 10));
        w.y -= Math.max(lh, lines.length * lh) + 6;
      }
    }

    if (s.kind === "contacts") {
      for (const role of ["head_admin", "head_technical"] as const) {
        const people = contacts.filter((c) => c.contact_role === role);
        w.ensure(70);
        w.page.drawText(safe(role === "head_admin" ? L.headAdmin : L.headTechnical), { x: M, y: w.y - 10, size: 11, font: w.bold, color: NAVY });
        w.y -= 18;
        w.para(role === "head_admin" ? L.forAdmin : L.forTechnical, { color: MUTED, after: 3 });
        if (people.length === 0) w.para(L.unassigned, { after: 8 });
        for (const p of people) w.para(`**${p.name}**  ${p.email}`, { after: 8 });
      }
      w.para(L.cantSignIn, { color: MUTED });
    }

    if (s.kind === "news") {
      for (const n of guide.news) {
        w.para(`**${fmtDate(n.date, locale)}**   ${n.text}`, { after: 6 });
      }
    }
    w.y -= 8;
  }

  w.footer(`${guide.title}${guide.edition ? `  |  ${guide.edition}` : ""}  |  ${guide.version}  |  ${L.internal}`, w.pdf.getPageCount());

  // Second pass only: the target positions are known, so the contents become clickable
  // and the bookmark pane is added.
  if (pagesIn.size > 0) {
    for (const l of links) {
      const t = pagesIn.get(l.id);
      if (t) addLink(w.pdf, l.page, l.rect, t);
    }
    const entries: { title: string; level: 0 | 1; pos: Pos }[] = [];
    const about = pagesIn.get("about");
    if (about) entries.push({ title: L.about, level: 0, pos: about });
    for (const sec of guide.sections) {
      const sp = pagesIn.get(sec.id);
      if (!sp) continue;
      entries.push({ title: sec.title, level: 0, pos: sp });
      for (const it of itemsOf(sec)) {
        const ip = pagesIn.get(it.id);
        if (ip) entries.push({ title: `${it.num ? it.num + "  " : ""}${plain(it.title)}`, level: 1, pos: ip });
      }
    }
    if (entries.length) addOutline(w.pdf, entries);
  }
  return { pdf: w.pdf, pages: pagesOut };
}

export async function buildGuidePdf(guide: Guide, contacts: Contact[], images: ImageBytes = new Map(), lang = "en"): Promise<Uint8Array> {
  const first = await render(guide, contacts, new Map(), images, lang);
  const second = await render(guide, contacts, first.pages, images, lang);
  return second.pdf.save();
}
