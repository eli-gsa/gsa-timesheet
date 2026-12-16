import { PdfDoc, type TableRow } from "@/lib/pdfKit";
import { monthLabelLong } from "@/lib/invoicing";
import type { ReportEntry } from "@/lib/reportsXlsx";

const h1 = (n: number) => n.toLocaleString("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Printable version of the Reports workbook: KPIs, hours by campaign, hours by
// person, person x campaign and the monthly breakdown (no raw entries list).
export async function buildReportsPdf(opts: {
  entries: ReportEntry[];
  from: string;
  to: string;
  agentLabel: string;
  scopeLabel: string;
  view: "segmented" | "combined";
  combinedName: string;
}): Promise<Uint8Array> {
  const { entries, from, to } = opts;
  const reported = (e: ReportEntry) => (opts.view === "combined" ? opts.combinedName : e.campaign);
  const total = entries.length * 0.5;
  const days = new Set(entries.map((e) => e.entry_date)).size;

  const sumBy = (key: (e: ReportEntry) => string) => {
    const m = new Map<string, number>();
    entries.forEach((e) => m.set(key(e), (m.get(key(e)) ?? 0) + 0.5));
    return m;
  };
  const byCamp = sumBy(reported);
  const byAgent = sumBy((e) => e.agent);
  const byPair = sumBy((e) => `${e.agent}\u0001${reported(e)}`);
  const byMonthCamp = sumBy((e) => `${e.entry_date.slice(0, 7)}\u0001${reported(e)}`);
  const rank = (m: Map<string, number>) => Array.from(m.keys()).sort((a, b) => m.get(b)! - m.get(a)! || a.localeCompare(b));
  const camps = rank(byCamp);
  const agents = rank(byAgent);
  const months = Array.from(new Set(entries.map((e) => e.entry_date.slice(0, 7)))).sort();

  const doc = await PdfDoc.create(`Hours report ${from} to ${to}`);
  doc.header("HOURS REPORT", `${from} to ${to} (UK time)`);
  doc.details([
    ["Campaigns", opts.scopeLabel],
    ["Agent", opts.agentLabel],
    ["View", opts.view === "combined" ? "Combined" : "Segmented"],
  ]);
  doc.kpis([
    { label: "Total hours", value: h1(total) },
    { label: "Distinct days worked", value: String(days) },
    { label: "Avg hours / day worked", value: h1(days ? total / days : 0) },
    { label: "Campaigns touched", value: String(new Set(entries.map((e) => e.campaign)).size) },
  ]);

  if (entries.length === 0) {
    doc.note("No entries in this range.");
    return doc.finish();
  }

  const share = (v: number) => `${((total ? v / total : 0) * 100).toFixed(1)}%`;
  doc.section(opts.view === "combined" ? "Hours by campaign (combined)" : "Hours by campaign");
  doc.table({
    head: ["Campaign", "Hours", "% of total"],
    rows: [...camps.map((c): TableRow => [c, h1(byCamp.get(c)!), share(byCamp.get(c)!)]), { kind: "total", cells: ["Total", h1(total), "100.0%"] }],
  });
  doc.section("Hours by person");
  doc.table({
    head: ["Agent", "Hours", "% of total"],
    rows: [...agents.map((a): TableRow => [a, h1(byAgent.get(a)!), share(byAgent.get(a)!)]), { kind: "total", cells: ["Total", h1(total), "100.0%"] }],
  });
  doc.section("Hours by person x campaign");
  doc.table({
    head: ["Agent", ...camps, "Total"],
    keepRight: true,
    rows: [
      ...agents.map((a): TableRow => [a, ...camps.map((c) => (byPair.get(`${a}\u0001${c}`) ? h1(byPair.get(`${a}\u0001${c}`)!) : "-")), h1(byAgent.get(a)!)]),
      { kind: "total", cells: ["Total", ...camps.map((c) => h1(byCamp.get(c)!)), h1(total)] },
    ],
  });
  doc.section("Monthly breakdown");
  doc.table({
    head: ["Month", ...camps, "Total"],
    keepRight: true,
    rows: [
      ...months.map((m): TableRow => {
        const t = camps.reduce((s, c) => s + (byMonthCamp.get(`${m}\u0001${c}`) ?? 0), 0);
        return [monthLabelLong(m), ...camps.map((c) => (byMonthCamp.get(`${m}\u0001${c}`) ? h1(byMonthCamp.get(`${m}\u0001${c}`)!) : "-")), h1(t)];
      }),
      { kind: "total", cells: ["Total", ...camps.map((c) => h1(byCamp.get(c)!)), h1(total)] },
    ],
  });
  return doc.finish();
}
