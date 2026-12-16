import { PdfDoc, type TableRow } from "@/lib/pdfKit";
import { formatNumber, monthLabelLong } from "@/lib/invoicing";

const h1 = (n: number) => n.toLocaleString("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const r2 = (n: number) => Math.round(n * 100) / 100;

// Printable invoicing overview: monthly hours, hourly rates and amount due for the
// agents/campaigns on screen. (The per-agent invoice PDF is a separate export.)
export async function buildInvoicingPdf(opts: {
  month: string;
  currency: string;
  agents: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  halfHours: (agentId: string, projectId: string) => number;
  rate: (agentId: string, projectId: string) => number | null;
}): Promise<Uint8Array> {
  const { agents, projects, currency } = opts;
  const hrs = (a: string, p: string) => opts.halfHours(a, p) * 0.5;
  const amt = (a: string, p: string) => {
    const r = opts.rate(a, p);
    return r === null || hrs(a, p) <= 0 ? 0 : r2(hrs(a, p) * r);
  };
  const rowH = (a: string) => projects.reduce((s, p) => s + hrs(a, p.id), 0);
  const colH = (p: string) => agents.reduce((s, a) => s + hrs(a.id, p), 0);
  const rowA = (a: string) => r2(projects.reduce((s, p) => s + amt(a, p.id), 0));
  const colA = (p: string) => r2(agents.reduce((s, a) => s + amt(a.id, p), 0));
  const gH = agents.reduce((s, a) => s + rowH(a.id), 0);
  const gA = r2(agents.reduce((s, a) => s + rowA(a.id), 0));

  const doc = await PdfDoc.create(`Invoicing ${opts.month} ${currency}`);
  doc.header("INVOICING OVERVIEW", `${monthLabelLong(opts.month)} (UK time)`);
  doc.details([
    ["Month", monthLabelLong(opts.month)],
    ["Currency", currency],
  ]);
  doc.kpis([
    { label: "Total hours", value: h1(gH) },
    { label: `Total due (${currency})`, value: formatNumber(gA) },
    { label: "Agents", value: String(agents.length) },
    { label: "Campaigns", value: String(projects.length) },
  ]);
  if (agents.length === 0 || projects.length === 0) {
    doc.note("Nothing to show for this month.");
    return doc.finish();
  }
  const head = ["Agent", ...projects.map((p) => p.name), "Total"];

  doc.section("Monthly hours");
  doc.table({
    head,
    keepRight: true,
    rows: [
      ...agents.map((a): TableRow => [a.name, ...projects.map((p) => (hrs(a.id, p.id) ? h1(hrs(a.id, p.id)) : "-")), h1(rowH(a.id))]),
      { kind: "total", cells: ["Total", ...projects.map((p) => h1(colH(p.id))), h1(gH)] },
    ],
  });
  doc.section(`Hourly rates (${currency})`);
  doc.table({
    head: ["Agent", ...projects.map((p) => p.name)],
    rows: agents.map((a): TableRow => [a.name, ...projects.map((p) => (opts.rate(a.id, p.id) === null ? "-" : formatNumber(opts.rate(a.id, p.id)!)))]),
    note: "A dash means no rate is set; those hours are not billed.",
  });
  doc.section(`Amount due (${currency})`);
  doc.table({
    head,
    keepRight: true,
    rows: [
      ...agents.map((a): TableRow => [a.name, ...projects.map((p) => (amt(a.id, p.id) ? formatNumber(amt(a.id, p.id)) : "-")), formatNumber(rowA(a.id))]),
      { kind: "total", cells: ["Total", ...projects.map((p) => formatNumber(colA(p.id))), formatNumber(gA)] },
    ],
  });
  return doc.finish();
}
