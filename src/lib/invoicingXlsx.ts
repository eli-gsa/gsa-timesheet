import { Workbook, houseStyles, colName } from "@/lib/xlsx";
import { monthLabelLong } from "@/lib/invoicing";

// Invoicing workbook: Summary, Hours, Rates, Amount due. Amount due is a live
// formula (hours x rate, rounded to cents, as in the app) over the Hours and Rates
// sheets, which share one layout so cells line up. Rates are the inputs (blue).
export function buildInvoicingWorkbook(opts: {
  month: string;
  currency: string;
  agents: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  halfHours: (agentId: string, projectId: string) => number;
  rate: (agentId: string, projectId: string) => number | null;
}): Uint8Array {
  const { month, currency, agents, projects } = opts;
  const wb = new Workbook();
  wb.title = `Invoicing ${month} ${currency}`;
  const H = houseStyles(wb);
  const input = wb.style({ color: "0000FF", numFmt: "#,##0.00" });
  const money = wb.style({ numFmt: "#,##0.00" });
  const hrs = (a: string, p: string) => opts.halfHours(a, p) * 0.5;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const amt = (a: string, p: string) => {
    const r = opts.rate(a, p);
    return r === null || hrs(a, p) <= 0 ? 0 : r2(hrs(a, p) * r);
  };

  const sum = wb.addSheet("Summary").hideGrid().tabColor("2A78D6");
  const hs = wb.addSheet("Hours").tabColor("1BAF7A");
  const rs = wb.addSheet("Rates").tabColor("EDA100");
  const as = wb.addSheet("Amount due").tabColor("E34948");

  const nP = projects.length;
  const first = 5;
  const lastRow = first + Math.max(1, agents.length) - 1;
  const totalRow = lastRow + 1;
  const totalCol = colName(2 + nP);

  const frame = (sh: typeof hs, title: string, sub: string) => {
    sh.add([{ v: title, s: H.title }]);
    sh.add([{ v: sub, s: H.subtitle }]);
    sh.skip();
    sh.width(1, 28);
    projects.forEach((_, i) => sh.width(2 + i, 16));
    sh.width(2 + nP, 14);
    const h = sh.add([
      { v: "Agent", s: H.headerLeft },
      ...projects.map((p) => ({ v: p.name, s: H.header })),
      { v: "Total", s: H.header },
    ]);
    sh.height(h, 32);
    sh.freeze(h, 1);
  };

  // Hours
  frame(hs, "Monthly hours", `${monthLabelLong(month)} (UK time)`);
  agents.forEach((a) => {
    const r = hs.row;
    const rowTotal = projects.reduce((s, p) => s + hrs(a.id, p.id), 0);
    hs.add([
      { v: a.name, s: H.text },
      ...projects.map((p) => ({ v: hrs(a.id, p.id) || null, s: H.dec1 })),
      { f: `SUM(B${r}:${colName(1 + nP)}${r})`, v: rowTotal, s: H.dec1 },
    ]);
  });
  const colH = (i: number) => `SUM(${colName(i)}${first}:${colName(i)}${lastRow})`;
  const grandH = agents.reduce((s, a) => s + projects.reduce((t, p) => t + hrs(a.id, p.id), 0), 0);
  hs.add([
    { v: "Total", s: H.totalLabel },
    ...projects.map((p, i) => ({ f: colH(2 + i), v: agents.reduce((s, a) => s + hrs(a.id, p.id), 0), s: H.totalDec1 })),
    { f: colH(2 + nP), v: grandH, s: H.totalDec1 },
  ]);

  // Rates (inputs)
  frame(rs, `Hourly rates (${currency})`, "Blank = no rate set; those hours are not billed. Blue = input.");
  agents.forEach((a) => {
    rs.add([{ v: a.name, s: H.text }, ...projects.map((p) => ({ v: opts.rate(a.id, p.id), s: input }))]);
  });

  // Amount due
  frame(as, `Amount due (${currency})`, `${monthLabelLong(month)}  ·  hours x rate, rounded to cents`);
  agents.forEach((a) => {
    const r = as.row;
    const rowTotal = projects.reduce((s, p) => s + amt(a.id, p.id), 0);
    as.add([
      { v: a.name, s: H.text },
      ...projects.map((p, i) => ({
        f: `ROUND(Hours!${colName(2 + i)}${r}*N(Rates!${colName(2 + i)}${r}),2)`,
        v: amt(a.id, p.id),
        s: money,
      })),
      { f: `SUM(B${r}:${colName(1 + nP)}${r})`, v: r2(rowTotal), s: money },
    ]);
  });
  const grandA = r2(agents.reduce((s, a) => s + projects.reduce((t, p) => t + amt(a.id, p.id), 0), 0));
  as.add([
    { v: "Total", s: H.totalLabel },
    ...projects.map((p, i) => ({ f: colH(2 + i), v: r2(agents.reduce((s, a) => s + amt(a.id, p.id), 0)), s: H.totalDec2 })),
    { f: colH(2 + nP), v: grandA, s: H.totalDec2 },
  ]);

  // Summary
  sum.widthsOf([30, 16, 16, 18]);
  sum.add([{ v: "Invoicing summary", s: H.title }]);
  sum.add([{ v: `${monthLabelLong(month)} (UK time)  ·  Currency: ${currency}`, s: H.subtitle }]);
  sum.skip();
  const k1 = sum.add([
    { v: "Total hours", s: H.kpiLabel },
    { v: `Total due (${currency})`, s: H.kpiLabel },
    { v: "Agents", s: H.kpiLabel },
    { v: "Campaigns", s: H.kpiLabel },
  ]);
  sum.add([
    { f: `Hours!${totalCol}${totalRow}`, v: grandH, s: H.kpiValue },
    { f: `'Amount due'!${totalCol}${totalRow}`, v: grandA, s: wb.style({ bold: true, size: 14, color: "1F3A5F", fill: "F3F2EE", border: "all", h: "left", numFmt: "#,##0.00" }) },
    { v: agents.length, s: H.kpiInt },
    { v: nP, s: H.kpiInt },
  ]);
  sum.height(k1 + 1, 24);
  sum.skip();
  sum.add([{ v: "Amount due by agent", s: H.section }, { v: "", s: H.section }, { v: "", s: H.section }]);
  sum.add([{ v: "Agent", s: H.headerLeft }, { v: "Hours", s: H.header }, { v: `Amount (${currency})`, s: H.header }]);
  const sFirst = sum.row;
  agents.forEach((a, i) => {
    const r = first + i;
    sum.add([
      { f: `Hours!A${r}`, v: a.name },
      { f: `Hours!${totalCol}${r}`, v: projects.reduce((s, p) => s + hrs(a.id, p.id), 0), s: H.dec1 },
      { f: `'Amount due'!${totalCol}${r}`, v: r2(projects.reduce((s, p) => s + amt(a.id, p.id), 0)), s: money },
    ]);
  });
  const sLast = sum.row - 1;
  sum.add([
    { v: "Total", s: H.totalLabel },
    { f: `SUM(B${sFirst}:B${sLast})`, v: grandH, s: H.totalDec1 },
    { f: `SUM(C${sFirst}:C${sLast})`, v: grandA, s: H.totalDec2 },
  ]);
  sum.skip();
  return wb.build();
}
