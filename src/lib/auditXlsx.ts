import { Workbook, houseStyles, excelDate, type RowIn } from "@/lib/xlsx";
import { UK_ZONE } from "@/lib/timezones";

export type AuditExportRow = {
  ts: string;
  actor: string;
  agent: string;
  campaign: string;
  field: string;
  entry_date: string | null;
  old_value: string | null;
  new_value: string | null;
};

const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: UK_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
// UK wall-clock time of an instant, as an Excel date-time serial.
function ukSerial(iso: string): number {
  const p: Record<string, string> = {};
  for (const x of fmt.formatToParts(new Date(iso))) p[x.type] = x.value;
  return excelDate(`${p.year}-${p.month}-${p.day}`) + (Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second)) / 86400;
}

export function buildAuditWorkbook(opts: { rows: AuditExportRow[]; filters: string[]; generated: string }): Uint8Array {
  const wb = new Workbook();
  wb.title = "Audit log";
  const H = houseStyles(wb);
  const sum = wb.addSheet("Summary").hideGrid().tabColor("2A78D6");
  const log = wb.addSheet("Audit log").tabColor("898781");

  log.widthsOf([20, 22, 22, 24, 24, 13, 40, 40]);
  const rows: RowIn[] = opts.rows.map((r) => [
    { v: ukSerial(r.ts), s: H.datetime },
    { v: r.actor, s: H.text },
    { v: r.agent, s: H.text },
    { v: r.campaign, s: H.text },
    { v: r.field, s: H.text },
    { v: r.entry_date ? excelDate(r.entry_date) : null, s: H.date },
    { v: r.old_value ?? "", s: H.textWrap },
    { v: r.new_value ?? "", s: H.textWrap },
  ]);
  const t = log.table("AuditLog", ["When (UK)", "Actor", "Agent", "Campaign", "Action", "Entry date", "Old value", "New value"], rows, {
    headerStyle: H.headerLeft,
  });
  log.freeze(t.header);
  const last = Math.max(t.last, t.first);
  const rng = (col: string) => `'Audit log'!$${col}$${t.first}:$${col}$${last}`;

  const count = (f: (r: AuditExportRow) => string) => {
    const m = new Map<string, number>();
    opts.rows.forEach((r) => m.set(f(r), (m.get(f(r)) ?? 0) + 1));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };

  sum.widthsOf([34, 14, 14]);
  sum.add([{ v: "Audit log export", s: H.title }]);
  sum.add([{ v: `Generated ${opts.generated}  ·  times are UK time`, s: H.subtitle }]);
  sum.skip();
  sum.add([{ v: "Filters", s: H.section }, { v: "", s: H.section }, { v: "", s: H.section }]);
  opts.filters.forEach((f) => sum.add([{ v: f, s: H.text }]));
  sum.add([{ v: "Entries exported", s: H.label }, { f: `COUNTA(${rng("E")})`, v: opts.rows.length, s: H.int }]);
  sum.skip();

  const block = (title: string, head: string, col: string, data: [string, number][]) => {
    sum.add([{ v: title, s: H.section }, { v: "", s: H.section }, { v: "", s: H.section }]);
    sum.add([{ v: head, s: H.headerLeft }, { v: "Entries", s: H.header }, { v: "% of total", s: H.header }]);
    const first = sum.row;
    const lastRow = first + Math.max(1, data.length) - 1;
    data.forEach(([k, n]) => {
      const r = sum.row;
      sum.add([
        { v: k, s: H.text },
        { f: `COUNTIF(${rng(col)},A${r})`, v: n, s: H.int },
        { f: `IF($B$${lastRow + 1}=0,0,B${r}/$B$${lastRow + 1})`, v: opts.rows.length ? n / opts.rows.length : 0, s: H.pct },
      ]);
    });
    if (data.length === 0) sum.add([{ v: "No entries", s: H.note }]);
    sum.add([
      { v: "Total", s: H.totalLabel },
      { f: `SUM(B${first}:B${lastRow})`, v: opts.rows.length, s: H.totalInt },
      { f: `SUM(C${first}:C${lastRow})`, v: data.length ? 1 : 0, s: H.totalPct },
    ]);
    sum.skip();
  };
  block("Entries by action", "Action", "E", count((r) => r.field));
  block("Entries by actor", "Actor", "B", count((r) => r.actor));
  return wb.build();
}
