// Small .xlsx writer (no dependencies): styled cells, live formulas with cached
// values, real Excel tables, merged cells, frozen panes, column widths. Output is
// a standard OOXML zip (stored, via ./zip). Strings go through a shared-strings
// table; dates are Excel serial numbers.

import { buildZip } from "@/lib/zip";

export type CellVal = string | number | boolean | null | undefined;
export type XCell = { v?: CellVal; f?: string; s?: number };
export type RowIn = (XCell | CellVal)[];

export const colName = (n: number): string => {
  // 1 -> A
  let s = "";
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s;
  return s;
};
export const ref = (row: number, col: number) => `${colName(col)}${row}`;

// Excel serial day number for a YYYY-MM-DD date (1900 system).
export function excelDate(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000);
}

const esc = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export type StyleSpec = {
  bold?: boolean;
  italic?: boolean;
  size?: number;
  color?: string; // font RRGGBB
  fill?: string; // RRGGBB
  border?: "thin" | "top" | "bottom" | "topbottom" | "all";
  numFmt?: string; // custom format code, or a built-in alias below
  h?: "left" | "center" | "right";
  v?: "top" | "center";
  wrap?: boolean;
  indent?: number;
};

const BUILTIN_FMT: Record<string, number> = { general: 0, int: 1, "0.00": 2, "#,##0": 3, "#,##0.00": 4 };

export class Workbook {
  private fonts: string[] = [];
  private fills: string[] = [];
  private borders: string[] = [];
  private numFmts: string[] = [];
  private xfs: string[] = [];
  private styleIdx = new Map<string, number>();
  private sst: string[] = [];
  private sstIdx = new Map<string, number>();
  sheets: Sheet[] = [];
  private tableCount = 0;
  title = "Export";

  constructor() {
    // Defaults Excel expects: font 0, fills 0 (none) and 1 (gray125), border 0, xf 0.
    this.fonts.push(this.fontXml({}));
    this.fills.push('<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>');
    this.borders.push("<border><left/><right/><top/><bottom/><diagonal/></border>");
    this.xfs.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
    this.styleIdx.set("{}", 0);
  }

  private fontXml(s: StyleSpec) {
    return `<font>${s.bold ? "<b/>" : ""}${s.italic ? "<i/>" : ""}<sz val="${s.size ?? 10}"/><color rgb="FF${s.color ?? "0B0B0B"}"/><name val="Arial"/><family val="2"/></font>`;
  }
  private borderXml(b?: StyleSpec["border"]) {
    const side = (name: string, on: boolean) =>
      on ? `<${name} style="thin"><color rgb="FFC3C2B7"/></${name}>` : `<${name}/>`;
    const all = b === "all";
    return `<border>${side("left", all)}${side("right", all)}${side("top", all || b === "top" || b === "topbottom")}${side("bottom", all || b === "bottom" || b === "topbottom")}<diagonal/></border>`;
  }

  // Register a style, returns its index (deduplicated).
  style(spec: StyleSpec): number {
    const key = JSON.stringify(spec);
    const hit = this.styleIdx.get(key);
    if (hit !== undefined) return hit;

    const fontKey = this.fontXml(spec);
    let fontId = this.fonts.indexOf(fontKey);
    if (fontId < 0) fontId = this.fonts.push(fontKey) - 1;

    let fillId = 0;
    if (spec.fill) {
      const f = `<fill><patternFill patternType="solid"><fgColor rgb="FF${spec.fill}"/><bgColor indexed="64"/></patternFill></fill>`;
      fillId = this.fills.indexOf(f);
      if (fillId < 0) fillId = this.fills.push(f) - 1;
    }

    let borderId = 0;
    if (spec.border) {
      const b = this.borderXml(spec.border);
      borderId = this.borders.indexOf(b);
      if (borderId < 0) borderId = this.borders.push(b) - 1;
    }

    let numFmtId = 0;
    if (spec.numFmt) {
      if (spec.numFmt in BUILTIN_FMT) numFmtId = BUILTIN_FMT[spec.numFmt];
      else {
        const x = `<numFmt numFmtId="@@" formatCode="${esc(spec.numFmt)}"/>`;
        let i = this.numFmts.findIndex((n) => n.includes(`formatCode="${esc(spec.numFmt!)}"`));
        if (i < 0) i = this.numFmts.push(x) - 1;
        numFmtId = 164 + i;
      }
    }

    const align =
      spec.h || spec.v || spec.wrap || spec.indent
        ? `<alignment${spec.h ? ` horizontal="${spec.h}"` : ""}${spec.v ? ` vertical="${spec.v}"` : ""}${spec.wrap ? ' wrapText="1"' : ""}${spec.indent ? ` indent="${spec.indent}"` : ""}/>`
        : "";
    const xf = `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0"${numFmtId ? ' applyNumberFormat="1"' : ""} applyFont="1"${fillId ? ' applyFill="1"' : ""}${borderId ? ' applyBorder="1"' : ""}${align ? ' applyAlignment="1">' + align + "</xf>" : "/>"}`;
    const idx = this.xfs.push(xf) - 1;
    this.styleIdx.set(key, idx);
    return idx;
  }

  sharedString(s: string): number {
    const hit = this.sstIdx.get(s);
    if (hit !== undefined) return hit;
    const i = this.sst.push(s) - 1;
    this.sstIdx.set(s, i);
    return i;
  }

  addSheet(name: string): Sheet {
    // Excel: <=31 chars, none of  : \ / ? * [ ]
    const clean = name.replace(/[:\\/?*[\]']/g, "-").trim().slice(0, 31) || "Sheet";
    let n = clean;
    for (let i = 2; this.sheets.some((s) => s.name.toLowerCase() === n.toLowerCase()); i++) {
      n = clean.slice(0, 31 - String(i).length - 1) + " " + i;
    }
    const sh = new Sheet(this, n);
    this.sheets.push(sh);
    return sh;
  }

  nextTableId() {
    return ++this.tableCount;
  }

  build(): Uint8Array {
    const files: { name: string; data: Uint8Array }[] = [];
    const enc = new TextEncoder();
    const add = (name: string, xml: string) => files.push({ name, data: enc.encode(xml) });
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

    // Sheets first (they register shared strings and tables).
    const sheetXml = this.sheets.map((s) => s.xml());
    const tables: { name: string; xml: string }[] = [];
    this.sheets.forEach((s) => s.tables.forEach((t) => tables.push({ name: `xl/tables/table${t.id}.xml`, xml: t.xml })));

    add(
      "[Content_Types].xml",
      head +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        this.sheets
          .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
          .join("") +
        tables
          .map((t) => `<Override PartName="/${t.name}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>`)
          .join("") +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
        '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
        "</Types>"
    );
    add(
      "_rels/.rels",
      head +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>' +
        "</Relationships>"
    );
    const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    add(
      "docProps/core.xml",
      head +
        '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        `<dc:title>${esc(this.title)}</dc:title><dc:creator>GSA Timesheet</dc:creator>` +
        `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>` +
        "</cp:coreProperties>"
    );
    add(
      "docProps/app.xml",
      head + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>GSA Timesheet</Application></Properties>'
    );
    add(
      "xl/workbook.xml",
      head +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
        this.sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") +
        '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'
    );
    add(
      "xl/_rels/workbook.xml.rels",
      head +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        this.sheets
          .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
          .join("") +
        `<Relationship Id="rId${this.sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        `<Relationship Id="rId${this.sheets.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>` +
        "</Relationships>"
    );

    const numFmts = this.numFmts.map((x, i) => x.replace("@@", String(164 + i)));
    add(
      "xl/styles.xml",
      head +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        (numFmts.length ? `<numFmts count="${numFmts.length}">${numFmts.join("")}</numFmts>` : "") +
        `<fonts count="${this.fonts.length}">${this.fonts.join("")}</fonts>` +
        `<fills count="${this.fills.length}">${this.fills.join("")}</fills>` +
        `<borders count="${this.borders.length}">${this.borders.join("")}</borders>` +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        `<cellXfs count="${this.xfs.length}">${this.xfs.join("")}</cellXfs>` +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        "</styleSheet>"
    );
    sheetXml.forEach((x, i) => add(`xl/worksheets/sheet${i + 1}.xml`, head + x));
    this.sheets.forEach((s, i) => {
      if (s.tables.length) {
        add(
          `xl/worksheets/_rels/sheet${i + 1}.xml.rels`,
          head +
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
            s.tables
              .map((t, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table${t.id}.xml"/>`)
              .join("") +
            "</Relationships>"
        );
      }
    });
    tables.forEach((t) => add(t.name, head + t.xml));
    add(
      "xl/sharedStrings.xml",
      head +
        `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${this.sst.length}" uniqueCount="${this.sst.length}">` +
        this.sst.map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join("") +
        "</sst>"
    );
    return buildZip(files);
  }
}

type TableDef = { id: number; xml: string };

export class Sheet {
  private cells = new Map<number, Map<number, XCell>>();
  private widths = new Map<number, number>();
  private heights = new Map<number, number>();
  private merges: string[] = [];
  private freezeAt: { row: number; col: number } | null = null;
  private gridlines = true;
  private landscape = false;
  private tab: string | undefined;
  private autoFilterRef: string | undefined;
  tables: TableDef[] = [];
  private nextRow = 1;

  constructor(
    private wb: Workbook,
    public name: string
  ) {}

  tabColor(rgb: string) {
    this.tab = rgb;
    return this;
  }
  hideGrid() {
    this.gridlines = false;
    return this;
  }
  setLandscape() {
    this.landscape = true;
    return this;
  }
  width(col: number, w: number) {
    this.widths.set(col, w);
    return this;
  }
  widthsOf(ws: number[]) {
    ws.forEach((w, i) => this.widths.set(i + 1, w));
    return this;
  }
  height(row: number, h: number) {
    this.heights.set(row, h);
    return this;
  }
  freeze(row: number, col = 0) {
    this.freezeAt = { row, col };
    return this;
  }
  merge(r1: number, c1: number, r2: number, c2: number) {
    this.merges.push(`${ref(r1, c1)}:${ref(r2, c2)}`);
    return this;
  }
  autoFilter(r1: number, c1: number, r2: number, c2: number) {
    this.autoFilterRef = `${ref(r1, c1)}:${ref(r2, c2)}`;
    return this;
  }

  get row() {
    return this.nextRow;
  }
  skip(n = 1) {
    this.nextRow += n;
    return this;
  }

  set(row: number, col: number, cell: XCell | CellVal) {
    const c: XCell = cell !== null && typeof cell === "object" ? cell : { v: cell };
    let r = this.cells.get(row);
    if (!r) this.cells.set(row, (r = new Map()));
    r.set(col, c);
    if (row >= this.nextRow) this.nextRow = row + 1;
  }

  // Appends a row (starting at column `startCol`); returns its row number.
  add(cells: RowIn, startCol = 1): number {
    const row = this.nextRow;
    cells.forEach((c, i) => c !== undefined && this.set(row, startCol + i, c));
    this.nextRow = row + 1;
    return row;
  }

  // An Excel table (filter buttons, banding) at the current row. `headers` are
  // the column names (unique, non-empty); returns first/last data row numbers.
  table(name: string, headers: string[], rows: RowIn[], opts: { headerStyle?: number; style?: string } = {}) {
    const top = this.nextRow;
    const seen = new Set<string>();
    const hs = headers.map((h, i) => {
      let t = (h || `Column${i + 1}`).trim() || `Column${i + 1}`;
      while (seen.has(t.toLowerCase())) t += "_";
      seen.add(t.toLowerCase());
      return t;
    });
    hs.forEach((h, i) => this.set(top, 1 + i, { v: h, s: opts.headerStyle }));
    rows.forEach((r, ri) => r.forEach((c, ci) => c !== undefined && this.set(top + 1 + ri, 1 + ci, c)));
    const last = Math.max(top + 1, top + rows.length); // a table needs >= 1 data row
    const id = this.wb.nextTableId();
    const tRef = `${ref(top, 1)}:${ref(last, hs.length)}`;
    this.tables.push({
      id,
      xml:
        `<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="${id}" name="${esc(name)}" displayName="${esc(name)}" ref="${tRef}">` +
        `<autoFilter ref="${tRef}"/><tableColumns count="${hs.length}">` +
        hs.map((h, i) => `<tableColumn id="${i + 1}" name="${esc(h)}"/>`).join("") +
        `</tableColumns><tableStyleInfo name="${opts.style ?? "TableStyleMedium2"}" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`,
    });
    this.nextRow = last + 1;
    return { header: top, first: top + 1, last: top + rows.length, ref: tRef };
  }

  xml(): string {
    const rowsSorted = Array.from(this.cells.keys()).sort((a, b) => a - b);
    let maxCol = 1;
    let maxRow = 1;
    for (const r of rowsSorted) {
      maxRow = Math.max(maxRow, r);
      for (const c of this.cells.get(r)!.keys()) maxCol = Math.max(maxCol, c);
    }

    const sheetData = rowsSorted
      .map((r) => {
        const cols = Array.from(this.cells.get(r)!.keys()).sort((a, b) => a - b);
        const h = this.heights.get(r);
        const cs = cols
          .map((c) => {
            const x = this.cells.get(r)!.get(c)!;
            const a = ref(r, c);
            const s = x.s ? ` s="${x.s}"` : "";
            const v = x.v;
            if (x.f !== undefined) {
              const f = `<f>${esc(x.f)}</f>`;
              if (typeof v === "number" && Number.isFinite(v)) return `<c r="${a}"${s}>${f}<v>${v}</v></c>`;
              if (typeof v === "string") return `<c r="${a}"${s} t="str">${f}<v>${esc(v)}</v></c>`;
              return `<c r="${a}"${s}>${f}</c>`;
            }
            if (v === null || v === undefined || v === "") return x.s ? `<c r="${a}"${s}/>` : "";
            if (typeof v === "number") return Number.isFinite(v) ? `<c r="${a}"${s}><v>${v}</v></c>` : "";
            if (typeof v === "boolean") return `<c r="${a}"${s} t="b"><v>${v ? 1 : 0}</v></c>`;
            return `<c r="${a}"${s} t="s"><v>${this.wb.sharedString(String(v))}</v></c>`;
          })
          .join("");
        return `<row r="${r}"${h ? ` ht="${h}" customHeight="1"` : ""}>${cs}</row>`;
      })
      .join("");

    const cols = this.widths.size
      ? "<cols>" +
        Array.from(this.widths.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([c, w]) => `<col min="${c}" max="${c}" width="${w}" customWidth="1"/>`)
          .join("") +
        "</cols>"
      : "";

    let pane = "";
    if (this.freezeAt) {
      const { row, col } = this.freezeAt;
      const tl = ref(row + 1, col + 1);
      pane =
        `<pane${col ? ` xSplit="${col}"` : ""}${row ? ` ySplit="${row}"` : ""} topLeftCell="${tl}" activePane="${row && col ? "bottomRight" : row ? "bottomLeft" : "topRight"}" state="frozen"/>`;
    }
    const views = `<sheetViews><sheetView${this.gridlines ? "" : ' showGridLines="0"'} workbookViewId="0"${this.wb.sheets[0] === this ? ' tabSelected="1"' : ""}>${pane}</sheetView></sheetViews>`;

    return (
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      `<sheetPr>${this.tab ? `<tabColor rgb="FF${this.tab}"/>` : ""}<pageSetUpPr fitToPage="1"/></sheetPr>` +
      `<dimension ref="A1:${ref(maxRow, maxCol)}"/>` +
      views +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      cols +
      `<sheetData>${sheetData}</sheetData>` +
      (this.autoFilterRef && this.tables.length === 0 ? `<autoFilter ref="${this.autoFilterRef}"/>` : "") +
      (this.merges.length ? `<mergeCells count="${this.merges.length}">${this.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : "") +
      '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
      `<pageSetup paperSize="9" orientation="${this.landscape ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>` +
      (this.tables.length
        ? `<tableParts count="${this.tables.length}">${this.tables.map((_, k) => `<tablePart r:id="rId${k + 1}"/>`).join("")}</tableParts>`
        : "") +
      "</worksheet>"
    );
  }
}

// ---- shared look & feel for every export -----------------------------------------
export function houseStyles(wb: Workbook) {
  const NAVY = "1F3A5F";
  return {
    title: wb.style({ bold: true, size: 16, color: NAVY }),
    subtitle: wb.style({ size: 10, color: "6B6A66" }),
    section: wb.style({ bold: true, size: 11, color: "FFFFFF", fill: NAVY }),
    label: wb.style({ color: "52514E" }),
    value: wb.style({ bold: true }),
    header: wb.style({ bold: true, color: "FFFFFF", fill: NAVY, h: "center", v: "center", wrap: true }),
    headerLeft: wb.style({ bold: true, color: "FFFFFF", fill: NAVY, h: "left", v: "center", wrap: true }),
    text: wb.style({}),
    textWrap: wb.style({ wrap: true, v: "top" }),
    int: wb.style({ numFmt: "#,##0" }),
    dec1: wb.style({ numFmt: "#,##0.0" }),
    dec2: wb.style({ numFmt: "#,##0.00" }),
    date: wb.style({ numFmt: "dd mmm yyyy", h: "left" }),
    datetime: wb.style({ numFmt: "dd mmm yyyy hh:mm", h: "left" }),
    totalLabel: wb.style({ bold: true, fill: "E8F0FB", border: "topbottom" }),
    totalInt: wb.style({ bold: true, fill: "E8F0FB", border: "topbottom", numFmt: "#,##0" }),
    totalDec1: wb.style({ bold: true, fill: "E8F0FB", border: "topbottom", numFmt: "#,##0.0" }),
    totalDec2: wb.style({ bold: true, fill: "E8F0FB", border: "topbottom", numFmt: "#,##0.00" }),
    note: wb.style({ italic: true, color: "898781", size: 9 }),
    kpiLabel: wb.style({ size: 9, color: "6B6A66", fill: "F3F2EE", border: "all" }),
    kpiValue: wb.style({ bold: true, size: 14, color: NAVY, fill: "F3F2EE", border: "all", h: "left", numFmt: "#,##0.0" }),
    kpiInt: wb.style({ bold: true, size: 14, color: NAVY, fill: "F3F2EE", border: "all", h: "left", numFmt: "#,##0" }),
    over: wb.style({ numFmt: "#,##0.0;[Red]-#,##0.0" }),
    pct: wb.style({ numFmt: "0.0%" }),
    totalPct: wb.style({ bold: true, fill: "E8F0FB", border: "topbottom", numFmt: "0.0%" }),
  };
}

export type House = ReturnType<typeof houseStyles>;

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
