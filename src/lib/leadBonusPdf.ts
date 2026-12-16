import { formatNumber } from "@/lib/invoicing";
import { PdfDoc, type TableRow } from "@/lib/pdfKit";

export type BonusRow = { week: string; leads: number; rate: number; amount: number };
export type BonusSection = { heading: string | null; rows: BonusRow[] };
// Which columns to include: number of leads, rate per lead, bonus.
export type BonusShow = { leads: boolean; rate: boolean; bonus: boolean };

export type BonusReport = {
  campaign: string;
  currency: string;
  subtitle: string; // e.g. agent name, or "3 agents"
  sections: BonusSection[]; // one per agent (campaign mode) or a single one
  generated: string; // display date
  show: BonusShow;
};

export const rowAmount = (leads: number, rate: number) => Math.round(leads * rate * 100) / 100;

export function bonusHeads(show: BonusShow): string[] {
  return ["Week", ...(show.leads ? ["Leads"] : []), ...(show.rate ? ["Bonus / lead"] : []), ...(show.bonus ? ["Bonus"] : [])];
}
export function bonusCells(r: BonusRow, show: BonusShow): string[] {
  return [r.week, ...(show.leads ? [String(r.leads)] : []), ...(show.rate ? [formatNumber(r.rate)] : []), ...(show.bonus ? [formatNumber(r.amount)] : [])];
}

// Lead bonus statement: weeks x (leads, rate per lead, bonus), with subtotals per
// agent section and a grand total. The lead list itself is deliberately left out.
export async function buildLeadBonusPdf(rep: BonusReport): Promise<Uint8Array> {
  const doc = await PdfDoc.create(`Lead bonuses - ${rep.campaign}`);
  const show = rep.show;
  const title = show.rate || show.bonus ? (show.leads ? "LEAD BONUSES" : "LEAD BONUS RATES") : "NUMBER OF LEADS";
  doc.header(title, rep.generated);
  doc.details([
    ["Campaign", rep.campaign],
    ["Agent", rep.subtitle],
    ["Currency", rep.currency],
  ]);

  const head = bonusHeads(show);
  const align = head.map((_, i) => (i === 0 ? ("l" as const) : ("r" as const)));
  let gLeads = 0;
  let gAmt = 0;
  const totalRow = (label: string, leads: number, amt: number, kind: "sub" | "total"): TableRow => ({
    kind,
    cells: [label, ...(show.leads ? [String(leads)] : []), ...(show.rate ? [""] : []), ...(show.bonus ? [`${kind === "total" ? rep.currency + " " : ""}${formatNumber(Math.round(amt * 100) / 100)}`] : [])],
  });

  for (const sec of rep.sections) {
    if (sec.heading) doc.section(sec.heading);
    const rows: TableRow[] = sec.rows.map((r) => bonusCells(r, show));
    const leads = sec.rows.reduce((s, r) => s + r.leads, 0);
    const amt = sec.rows.reduce((s, r) => s + r.amount, 0);
    rows.push(totalRow(sec.heading ? "Subtotal" : "Total", leads, amt, sec.heading ? "sub" : "total"));
    doc.table({ head, rows, align });
    gLeads += leads;
    gAmt += amt;
  }
  if (rep.sections.length > 1) {
    doc.table({ head, rows: [totalRow("TOTAL", gLeads, gAmt, "total")], align });
  }
  return doc.finish();
}
