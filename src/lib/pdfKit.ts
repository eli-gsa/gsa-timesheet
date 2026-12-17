import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import { LOGO_ASPECT, LOGO_PNG_BASE64 } from "@/lib/logoData";

// Shared PDF building blocks (pdf-lib only; runs in the browser and on the server).

// Standard PDF fonts only cover Latin-1; anything outside it (or a stray
// control character) would make drawText throw. Fold accents to plain
// letters first ("Zoë" -> "Zoe"), then replace whatever is left.
export function safe(s: string): string {
  const flat = s
    .replace(/[–—−]/g, "-") // en/em dash, minus
    .replace(/[‘’‛]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/×/g, "x")
    .replace(/…/g, "...")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "OE")
    .normalize("NFC");
  // Keep what the standard fonts can draw (ASCII + Latin-1, so é ü ñ ç ã are kept);
  // for anything else fold the accent away ("ő" -> "o"), then replace what is left.
  let out = "";
  for (const ch of flat) {
    if (/[\x20-\x7E¡-ÿ]/.test(ch)) out += ch;
    else out += ch.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7E¡-ÿ]/g, "?");
  }
  return out;
}

export function fit(font: PDFFont, text: string, size: number, maxW: number): string {
  let t = safe(text);
  if (font.widthOfTextAtSize(t, size) <= maxW) return t;
  while (t.length > 1 && font.widthOfTextAtSize(t + "…", size) > maxW) t = t.slice(0, -1);
  return t + "…";
}

export function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const INK = rgb(0.043, 0.043, 0.043);
const MUTED = rgb(0.42, 0.42, 0.4);
const RULE = rgb(0.82, 0.81, 0.78);
const NAVY = rgb(0.122, 0.227, 0.373);
const BAND = rgb(0.91, 0.94, 0.984);
const WHITE = rgb(1, 1, 1);

export type TableRow = string[] | { cells: string[]; kind: "sub" | "total" };
export type TableSpec = {
  head: string[];
  rows: TableRow[];
  align?: ("l" | "r" | "c")[]; // default: first column left, the rest right
  keepRight?: boolean; // repeat the last column in every chunk when a wide table is split (e.g. "Total")
  note?: string;
};

export class PdfDoc {
  readonly pdf: PDFDocument;
  regular!: PDFFont;
  bold!: PDFFont;
  private page!: PDFPage;
  private y = 0;
  readonly W: number;
  readonly H: number;
  readonly M = 40;
  private logo!: Awaited<ReturnType<PDFDocument["embedPng"]>>;

  private constructor(pdf: PDFDocument, landscape: boolean) {
    this.pdf = pdf;
    this.W = landscape ? 841.89 : 595.28;
    this.H = landscape ? 595.28 : 841.89;
  }

  static async create(title: string, opts: { landscape?: boolean } = {}): Promise<PdfDoc> {
    const pdf = await PDFDocument.create();
    pdf.setTitle(safe(title));
    pdf.setProducer("GSA Timesheet");
    const d = new PdfDoc(pdf, !!opts.landscape);
    d.regular = await pdf.embedFont(StandardFonts.Helvetica);
    d.bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    d.logo = await pdf.embedPng(b64ToBytes(LOGO_PNG_BASE64));
    d.newPage();
    return d;
  }

  private newPage() {
    this.page = this.pdf.addPage([this.W, this.H]);
    this.y = this.H - this.M;
  }
  private ensure(h: number) {
    if (this.y - h < this.M + 20) this.newPage();
  }

  // Logo left; title (and a small line under it) right.
  header(title: string, subtitle?: string) {
    const logoW = 110;
    const logoH = logoW / LOGO_ASPECT;
    this.page.drawImage(this.logo, { x: this.M, y: this.y - logoH, width: logoW, height: logoH });
    const t = safe(title);
    this.page.drawText(t, { x: this.W - this.M - this.bold.widthOfTextAtSize(t, 18), y: this.y - 16, size: 18, font: this.bold, color: INK });
    if (subtitle) {
      const s = fit(this.regular, subtitle, 9.5, this.W - 2 * this.M - logoW - 20);
      this.page.drawText(s, { x: this.W - this.M - this.regular.widthOfTextAtSize(s, 9.5), y: this.y - 32, size: 9.5, font: this.regular, color: MUTED });
    }
    this.y -= logoH + 22;
  }

  // Label / value pairs in two columns (e.g. Campaign, Currency).
  details(pairs: [string, string][]) {
    const colW = (this.W - 2 * this.M) / 2;
    const rows = Math.ceil(pairs.length / 2);
    this.ensure(rows * 34);
    pairs.forEach(([label, value], i) => {
      const x = this.M + (i % 2) * colW;
      const yy = this.y - Math.floor(i / 2) * 34;
      this.page.drawText(safe(label.toUpperCase()), { x, y: yy, size: 7.5, font: this.regular, color: MUTED });
      this.page.drawText(fit(this.bold, value, 11, colW - 14), { x, y: yy - 14, size: 11, font: this.bold, color: INK });
    });
    this.y -= rows * 34 + 6;
  }

  kpis(items: { label: string; value: string }[]) {
    const gap = 8;
    const w = (this.W - 2 * this.M - gap * (items.length - 1)) / items.length;
    this.ensure(48);
    items.forEach((it, i) => {
      const x = this.M + i * (w + gap);
      this.page.drawRectangle({ x, y: this.y - 40, width: w, height: 40, color: rgb(0.953, 0.949, 0.933), borderColor: RULE, borderWidth: 0.5 });
      this.page.drawText(fit(this.regular, it.label, 8, w - 12), { x: x + 6, y: this.y - 13, size: 8, font: this.regular, color: MUTED });
      this.page.drawText(fit(this.bold, it.value, 14, w - 12), { x: x + 6, y: this.y - 32, size: 14, font: this.bold, color: NAVY });
    });
    this.y -= 56;
  }

  section(text: string) {
    this.ensure(60);
    this.page.drawRectangle({ x: this.M, y: this.y - 16, width: this.W - 2 * this.M, height: 18, color: NAVY });
    this.page.drawText(fit(this.bold, text, 10, this.W - 2 * this.M - 12), { x: this.M + 6, y: this.y - 11, size: 10, font: this.bold, color: WHITE });
    this.y -= 26;
  }

  note(text: string) {
    const maxW = this.W - 2 * this.M;
    const words = safe(text).split(" ");
    let line = "";
    const lines: string[] = [];
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (this.regular.widthOfTextAtSize(next, 8.5) > maxW && line) {
        lines.push(line);
        line = w;
      } else line = next;
    }
    if (line) lines.push(line);
    this.ensure(lines.length * 11 + 6);
    for (const l of lines) {
      this.page.drawText(l, { x: this.M, y: this.y - 9, size: 8.5, font: this.regular, color: MUTED });
      this.y -= 11;
    }
    this.y -= 8;
  }

  private wrap(font: PDFFont, text: string, size: number, maxW: number, maxLines = 3): string[] {
    const words = safe(text).split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) > maxW && line) {
        lines.push(line);
        line = w;
      } else line = next;
    }
    if (line) lines.push(line);
    const out = lines.slice(0, maxLines);
    if (lines.length > maxLines) out[maxLines - 1] = fit(font, lines.slice(maxLines - 1).join(" "), size, maxW);
    return out.map((l) => fit(font, l, size, maxW));
  }

  // A table that paginates (repeating its header) and, when too wide for the page,
  // splits its columns into blocks that repeat the first column.
  table(spec: TableSpec) {
    const { head, rows } = spec;
    const nCols = head.length;
    const cellsOf = (r: TableRow) => (Array.isArray(r) ? r : r.cells);
    const align = spec.align ?? head.map((_, i) => (i === 0 ? "l" : "r"));
    const avail = this.W - 2 * this.M;
    const PAD = 14;

    const nat = head.map((_, c) => {
      let w = Math.max(
        ...head[c].split(" ").map((word) => this.bold.widthOfTextAtSize(safe(word), 8)),
        ...rows.map((r) => this.regular.widthOfTextAtSize(safe(cellsOf(r)[c] ?? ""), 9))
      );
      const maxW = c === 0 ? 200 : 110;
      w = Math.min(w, maxW);
      return Math.max(w + PAD, c === 0 ? 70 : 48);
    });

    // chunk the columns
    const fixed = [0, ...(spec.keepRight && nCols > 2 ? [nCols - 1] : [])];
    const middle = Array.from({ length: nCols }, (_, i) => i).filter((i) => !fixed.includes(i));
    const fixedW = fixed.reduce((s, i) => s + nat[i], 0);
    const chunks: number[][] = [];
    let cur: number[] = [];
    let curW = fixedW;
    for (const i of middle) {
      if (cur.length && curW + nat[i] > avail) {
        chunks.push(cur);
        cur = [];
        curW = fixedW;
      }
      cur.push(i);
      curW += nat[i];
    }
    if (cur.length || chunks.length === 0) chunks.push(cur);

    chunks.forEach((mid, ci) => {
      const cols = [0, ...mid, ...(fixed.length > 1 ? [nCols - 1] : [])];
      // stretch to the page width when there is room
      const base = cols.map((c) => nat[c]);
      const sum = base.reduce((a, b) => a + b, 0);
      const extra = Math.max(0, avail - sum);
      const widths = base.map((w, k) => (k === 0 ? w + extra * 0.4 : w + (extra * 0.6) / Math.max(1, cols.length - 1)));
      const xs: number[] = [];
      let x = this.M;
      widths.forEach((w) => {
        xs.push(x);
        x += w;
      });

      const drawHead = () => {
        const wrapped = cols.map((c, k) => this.wrap(this.bold, head[c], 8, widths[k] - 8, 3));
        const lines = Math.max(...wrapped.map((w) => w.length));
        const h = lines * 10 + 8;
        this.ensure(h + 22);
        this.page.drawRectangle({ x: this.M, y: this.y - h, width: avail, height: h, color: NAVY });
        cols.forEach((c, k) => {
          wrapped[k].forEach((ln, li) => {
            const tw = this.bold.widthOfTextAtSize(ln, 8);
            const al = align[c];
            const tx = al === "l" ? xs[k] + 4 : al === "c" ? xs[k] + (widths[k] - tw) / 2 : xs[k] + widths[k] - 4 - tw;
            this.page.drawText(ln, { x: tx, y: this.y - 10 - li * 10, size: 8, font: this.bold, color: WHITE });
          });
        });
        this.y -= h;
      };

      if (ci > 0) this.y -= 10;
      drawHead();
      const rowH = 17;
      for (const r of rows) {
        const kind = Array.isArray(r) ? undefined : r.kind;
        if (this.y - rowH < this.M + 20) {
          this.newPage();
          drawHead();
        }
        if (kind) this.page.drawRectangle({ x: this.M, y: this.y - rowH, width: avail, height: rowH, color: kind === "total" ? BAND : rgb(0.965, 0.965, 0.955) });
        const font = kind ? this.bold : this.regular;
        const cells = cellsOf(r);
        cols.forEach((c, k) => {
          const t = fit(font, cells[c] ?? "", 9, widths[k] - 8);
          const tw = font.widthOfTextAtSize(t, 9);
          const al = align[c];
          const tx = al === "l" ? xs[k] + 4 : al === "c" ? xs[k] + (widths[k] - tw) / 2 : xs[k] + widths[k] - 4 - tw;
          this.page.drawText(t, { x: tx, y: this.y - 12, size: 9, font, color: INK });
        });
        this.y -= rowH;
        this.page.drawLine({ start: { x: this.M, y: this.y }, end: { x: this.M + avail, y: this.y }, thickness: 0.4, color: RULE });
      }
    });
    this.y -= 14;
    if (spec.note) this.note(spec.note);
  }

  async finish(): Promise<Uint8Array> {
    const pages = this.pdf.getPages();
    pages.forEach((p, i) => {
      const t = pages.length > 1 ? `Page ${i + 1} of ${pages.length}` : "";
      if (t) p.drawText(t, { x: this.W / 2 - this.regular.widthOfTextAtSize(t, 8) / 2, y: this.M - 22, size: 8, font: this.regular, color: MUTED });
    });
    return this.pdf.save();
  }
}
