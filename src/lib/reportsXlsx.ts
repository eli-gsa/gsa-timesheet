import { Workbook, houseStyles, excelDate, colName, type RowIn } from "@/lib/xlsx";
import { monthLabelLong } from "@/lib/invoicing";

export type ReportEntry = { entry_date: string; slot: number; agent: string; campaign: string };

const timeOf = (slot: number) =>
  `${String(Math.floor(slot / 2)).padStart(2, "0")}:${String((slot % 2) * 30).padStart(2, "0")}`;

// Reports workbook: Summary, Person x Campaign, Monthly, Entries. Every summary
// figure is a live SUMIFS over the Entries table, so it recalculates if rows are
// filtered out or edited. `reportedAs` lets the Combined view fold all campaigns
// into one name while Entries keeps the real campaign.
export function buildReportsWorkbook(opts: {
  entries: ReportEntry[];
  from: string;
  to: string;
  agentLabel: string;
  scopeLabel: string;
  view: "segmented" | "combined";
  combinedName: string;
}): Uint8Array {
  const { from, to } = opts;
  const wb = new Workbook();
  wb.title = `Hours report ${from} to ${to}`;
  const H = houseStyles(wb);

  const entries = opts.entries
    .slice()
    .sort((a, b) => (a.entry_date + String(a.slot).padStart(2, "0") < b.entry_date + String(b.slot).padStart(2, "0") ? -1 : 1));
  const reported = (e: ReportEntry) => (opts.view === "combined" ? opts.combinedName : e.campaign);

  const sum = wb.addSheet("Summary").hideGrid().tabColor("2A78D6");
  const piv = wb.addSheet("Person x Campaign").tabColor("1BAF7A");
  const mon = wb.addSheet("Monthly").tabColor("EDA100");
  const ent = wb.addSheet("Entries").tabColor("898781");

  // ---- Entries (built first: everything else points at it) ----
  const eRows: RowIn[] = entries.map((e) => [
    { v: excelDate(e.entry_date), s: H.date },
    { v: timeOf(e.slot), s: H.text },
    { v: e.agent, s: H.text },
    { v: e.campaign, s: H.text },
    { v: reported(e), s: H.text },
    { v: 0.5, s: H.dec1 },
    { v: e.entry_date.slice(0, 7), s: H.text },
  ]);
  ent.widthsOf([14, 10, 26, 28, 28, 9, 11]);
  const et = ent.table("Entries", ["Date", "Time (UK)", "Agent", "Campaign", "Reported as", "Hours", "Month"], eRows, {
    headerStyle: H.headerLeft,
  });
  ent.freeze(et.header);
  const last = Math.max(et.last, et.first);
  const rng = (c: number) => `Entries!$${colName(c)}$${et.first}:$${colName(c)}$${last}`;
  const HOURS = rng(6);
  const AGENT = rng(3);
  const REPORTED = rng(5);
  const MONTH = rng(7);

  // ---- aggregates for cached values ----
  const total = entries.length * 0.5;
  const days = new Set(entries.map((e) => e.entry_date)).size;
  const byKey = (f: (e: ReportEntry) => string) => {
    const m = new Map<string, number>();
    entries.forEach((e) => m.set(f(e), (m.get(f(e)) ?? 0) + 0.5));
    return m;
  };
  const byCamp = byKey(reported);
  const byAgent = byKey((e) => e.agent);
  const campNames = Array.from(byCamp.keys()).sort((a, b) => (byCamp.get(b)! - byCamp.get(a)!) || a.localeCompare(b));
  const agentNames = Array.from(byAgent.keys()).sort((a, b) => (byAgent.get(b)! - byAgent.get(a)!) || a.localeCompare(b));

  // ---- Summary ----
  sum.widthsOf([34, 22, 24, 20]);
  sum.add([{ v: "Hours report", s: H.title }]);
  sum.add([{ v: `${from} to ${to} (UK time)  ·  Campaigns: ${opts.scopeLabel}  ·  Agent: ${opts.agentLabel}  ·  View: ${opts.view}`, s: H.subtitle }]);
  sum.skip();
  const k1 = sum.add([
    { v: "Total hours", s: H.kpiLabel },
    { v: "Distinct days worked", s: H.kpiLabel },
    { v: "Avg hours / day worked", s: H.kpiLabel },
    { v: "Campaigns touched", s: H.kpiLabel },
  ]);
  const k2 = sum.add([
    { f: `SUM(${HOURS})`, v: total, s: H.kpiValue },
    { v: days, s: H.kpiInt },
    { f: `IF(B${k1 + 1}=0,0,A${k1 + 1}/B${k1 + 1})`, v: days ? total / days : 0, s: H.kpiValue },
    { v: new Set(entries.map((e) => e.campaign)).size, s: H.kpiInt },
  ]);
  sum.height(k2, 24);
  sum.add([{ v: "Distinct days and campaigns touched are counted when the file is created; all other figures are live formulas over the Entries sheet.", s: H.note }]);
  sum.skip();

  const block = (title: string, head: string, names: string[], values: Map<string, number>, colRange: string) => {
    sum.add([{ v: title, s: H.section }, { v: "", s: H.section }, { v: "", s: H.section }]);
    const hdr = sum.add([{ v: head, s: H.headerLeft }, { v: "Hours", s: H.header }, { v: "% of total", s: H.header }]);
    const first = hdr + 1;
    const lastRow = hdr + Math.max(1, names.length);
    names.forEach((n) => {
      const r = sum.row;
      sum.add([
        { v: n, s: H.text },
        { f: `SUMIFS(${HOURS},${colRange},A${r})`, v: values.get(n) ?? 0, s: H.dec1 },
        { f: `IF($B$${lastRow + 1}=0,0,B${r}/$B$${lastRow + 1})`, v: total ? (values.get(n) ?? 0) / total : 0, s: H.pct },
      ]);
    });
    if (names.length === 0) sum.add([{ v: "No entries in this range", s: H.note }]);
    sum.add([
      { v: "Total", s: H.totalLabel },
      { f: `SUM(B${first}:B${lastRow})`, v: total, s: H.totalDec1 },
      { f: `SUM(C${first}:C${lastRow})`, v: names.length ? 1 : 0, s: H.totalPct },
    ]);
    sum.skip();
  };
  block("Hours by campaign" + (opts.view === "combined" ? " (combined)" : ""), "Campaign", campNames, byCamp, REPORTED);
  block("Hours by person", "Agent", agentNames, byAgent, AGENT);

  // ---- Person x Campaign ----
  piv.add([{ v: "Hours by person x campaign", s: H.title }]);
  piv.add([{ v: `${from} to ${to}  ·  ${opts.scopeLabel}`, s: H.subtitle }]);
  piv.skip();
  piv.width(1, 28);
  campNames.forEach((_, i) => piv.width(2 + i, 16));
  piv.width(2 + campNames.length, 12);
  const phdr = piv.add([
    { v: "Agent", s: H.headerLeft },
    ...campNames.map((c) => ({ v: c, s: H.header })),
    { v: "Total", s: H.header },
  ]);
  piv.height(phdr, 32);
  const pFirst = phdr + 1;
  const pLast = phdr + Math.max(1, agentNames.length);
  const pair = new Map<string, number>();
  entries.forEach((e) => pair.set(`${e.agent}|${reported(e)}`, (pair.get(`${e.agent}|${reported(e)}`) ?? 0) + 0.5));
  agentNames.forEach((a) => {
    const r = piv.row;
    piv.add([
      { v: a, s: H.text },
      ...campNames.map((c, i) => ({
        f: `SUMIFS(${HOURS},${AGENT},$A${r},${REPORTED},${colName(2 + i)}$${phdr})`,
        v: pair.get(`${a}|${c}`) ?? 0,
        s: H.dec1,
      })),
      { f: `SUM(B${r}:${colName(1 + campNames.length)}${r})`, v: byAgent.get(a) ?? 0, s: H.dec1 },
    ]);
  });
  if (agentNames.length === 0) piv.add([{ v: "No entries in this range", s: H.note }]);
  const tcol = (c: number) => `SUM(${colName(c)}${pFirst}:${colName(c)}${pLast})`;
  piv.add([
    { v: "Total", s: H.totalLabel },
    ...campNames.map((c, i) => ({ f: tcol(2 + i), v: byCamp.get(c) ?? 0, s: H.totalDec1 })),
    { f: tcol(2 + campNames.length), v: total, s: H.totalDec1 },
  ]);
  piv.freeze(phdr, 1);

  // ---- Monthly ----
  mon.add([{ v: "Monthly breakdown", s: H.title }]);
  mon.add([{ v: "By calendar month (UK dates)", s: H.subtitle }]);
  mon.skip();
  mon.width(1, 22);
  campNames.forEach((_, i) => mon.width(2 + i, 16));
  mon.width(2 + campNames.length, 12);
  const months = Array.from(new Set(entries.map((e) => e.entry_date.slice(0, 7)))).sort();
  const mhdr = mon.add([
    { v: "Month", s: H.headerLeft },
    ...campNames.map((c) => ({ v: c, s: H.header })),
    { v: "Total", s: H.header },
  ]);
  mon.height(mhdr, 32);
  const mFirst = mhdr + 1;
  const mLast = mhdr + Math.max(1, months.length);
  const mp = new Map<string, number>();
  entries.forEach((e) => mp.set(`${e.entry_date.slice(0, 7)}|${reported(e)}`, (mp.get(`${e.entry_date.slice(0, 7)}|${reported(e)}`) ?? 0) + 0.5));
  months.forEach((m) => {
    const r = mon.row;
    const mTotal = campNames.reduce((s, c) => s + (mp.get(`${m}|${c}`) ?? 0), 0);
    mon.add([
      { v: monthLabelLong(m), s: H.text },
      ...campNames.map((c, i) => ({
        f: `SUMIFS(${HOURS},${MONTH},"${m}",${REPORTED},${colName(2 + i)}$${mhdr})`,
        v: mp.get(`${m}|${c}`) ?? 0,
        s: H.dec1,
      })),
      { f: `SUM(B${r}:${colName(1 + campNames.length)}${r})`, v: mTotal, s: H.dec1 },
    ]);
  });
  if (months.length === 0) mon.add([{ v: "No entries in this range", s: H.note }]);
  const mcol = (c: number) => `SUM(${colName(c)}${mFirst}:${colName(c)}${mLast})`;
  mon.add([
    { v: "Total", s: H.totalLabel },
    ...campNames.map((c, i) => ({ f: mcol(2 + i), v: byCamp.get(c) ?? 0, s: H.totalDec1 })),
    { f: mcol(2 + campNames.length), v: total, s: H.totalDec1 },
  ]);
  mon.freeze(mhdr, 1);

  return wb.build();
}
