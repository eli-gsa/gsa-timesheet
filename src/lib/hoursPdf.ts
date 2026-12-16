import { PdfDoc, type TableRow } from "@/lib/pdfKit";
import { fmtHrs, fmtRange } from "@/lib/hours";
import type { HoursSheet } from "@/lib/hoursXlsx";

const r2 = (n: number) => Math.round(n * 100) / 100;

// Hours schedule for one campaign: per agent, a row per week (Assigned / Logged /
// Left), an agent subtotal, and a campaign total.
export async function buildHoursPdf(s: HoursSheet, generated: string): Promise<Uint8Array> {
  const doc = await PdfDoc.create(`Hours schedule - ${s.campaign}`);
  doc.header("HOURS SCHEDULE", generated);
  doc.details([
    ["Campaign", s.campaign],
    ["Weeks", `${s.weeks.length} (${s.weeks.length ? fmtRange(s.weeks[0].start, s.weeks[s.weeks.length - 1].end) : "none"})`],
  ]);

  const rows: TableRow[] = [];
  let gA = 0;
  let gL = 0;
  for (const a of s.agents) {
    let aSum = 0;
    let lSum = 0;
    let anyAssigned = false;
    s.weeks.forEach((w, i) => {
      const as = s.assigned(w.id, a.id);
      const lg = s.logged(w.id, a.id);
      aSum += as ?? 0;
      if (as !== null) anyAssigned = true;
      lSum += lg;
      rows.push([i === 0 ? a.name : "", fmtRange(w.start, w.end), as === null ? "-" : fmtHrs(as), fmtHrs(lg), as === null ? "-" : fmtHrs(r2(as - lg)), i === 0 ? (a.blocked ? "Blocked" : "Allowed") : ""]);
    });
    rows.push({ kind: "sub", cells: ["", "Subtotal", fmtHrs(aSum), fmtHrs(lSum), anyAssigned ? fmtHrs(r2(aSum - lSum)) : "-", ""] });
    gA += aSum;
    gL += lSum;
  }
  if (s.agents.length === 0) rows.push(["No agents in this selection", "", "", "", "", ""]);
  rows.push({ kind: "total", cells: ["TOTAL", "", fmtHrs(gA), fmtHrs(gL), fmtHrs(r2(gA - gL)), ""] });

  doc.table({
    head: ["Agent", "Week", "Assigned (h)", "Logged (h)", "Left (h)", "Over schedule"],
    rows,
    align: ["l", "l", "r", "r", "r", "c"],
    note: "Left = Assigned - Logged; negative means over the scheduled hours. A dash means no hours assigned for that week. Logged hours are counted on UK dates.",
  });
  return doc.finish();
}
