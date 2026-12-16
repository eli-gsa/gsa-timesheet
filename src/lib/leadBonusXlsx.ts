import { Workbook, houseStyles, colName, type RowIn } from "@/lib/xlsx";
import { type BonusReport } from "@/lib/leadBonusPdf";

// One lead-bonus statement as a workbook: an Excel table (Agent, Week, Leads, Rate,
// Bonus; bonus = leads x rate as a live formula when both are shown), a total row
// and, for several agents, a by-agent summary built with SUMIFS.
export function buildLeadBonusWorkbook(rep: BonusReport): Uint8Array {
  const show = rep.show;
  const wb = new Workbook();
  wb.title = `Lead bonuses - ${rep.campaign}`;
  const H = houseStyles(wb);
  const money = wb.style({ numFmt: "#,##0.00" });
  const sh = wb.addSheet(show.rate || show.bonus ? "Lead bonuses" : "Number of leads").hideGrid().tabColor("2A78D6");

  const withAgent = rep.sections.some((s) => s.heading);
  const heads = [
    ...(withAgent ? ["Agent"] : []),
    "Week",
    ...(show.leads ? ["Leads"] : []),
    ...(show.rate ? [`Bonus per lead (${rep.currency})`] : []),
    ...(show.bonus ? [`Bonus (${rep.currency})`] : []),
  ];
  const col = (name: string) => heads.indexOf(name) + 1; // 1-based, 0 if absent
  const cLeads = col("Leads");
  const cRate = col(`Bonus per lead (${rep.currency})`);
  const cBonus = col(`Bonus (${rep.currency})`);
  const cAgent = withAgent ? 1 : 0;

  sh.widthsOf(heads.map((h, i) => (h === "Agent" ? 26 : h === "Week" ? 26 : i === 0 ? 26 : 18)));
  sh.add([{ v: show.rate || show.bonus ? "Lead bonuses" : "Number of leads", s: H.title }]);
  sh.add([{ v: `${rep.campaign}  ·  ${rep.subtitle}  ·  Currency: ${rep.currency}  ·  ${rep.generated}`, s: H.subtitle }]);
  sh.skip();

  const body: RowIn[] = [];
  const first = sh.row + 1; // first data row (header is at sh.row)
  let n = 0;
  for (const sec of rep.sections) {
    for (const r of sec.rows) {
      const rn = first + n++;
      const cells: RowIn = [];
      if (withAgent) cells.push({ v: sec.heading ?? "", s: H.text });
      cells.push({ v: r.week, s: H.text });
      if (show.leads) cells.push({ v: r.leads, s: H.int });
      if (show.rate) cells.push({ v: r.rate, s: money });
      if (show.bonus) {
        cells.push(
          show.leads && show.rate
            ? { f: `ROUND(${colName(cLeads)}${rn}*${colName(cRate)}${rn},2)`, v: r.amount, s: money }
            : { v: r.amount, s: money }
        );
      }
      body.push(cells);
    }
  }
  const t = sh.table("LeadBonus", heads, body, { headerStyle: H.headerLeft });
  const last = Math.max(t.last, t.first);
  const totals: RowIn = heads.map((h, i) => {
    const c = i + 1;
    if (i === 0) return { v: "Total", s: H.totalLabel };
    if (c === cLeads) return { f: `SUBTOTAL(109,${colName(c)}${t.first}:${colName(c)}${last})`, v: rep.sections.reduce((s, x) => s + x.rows.reduce((a, r) => a + r.leads, 0), 0), s: H.totalInt };
    if (c === cBonus) return { f: `SUBTOTAL(109,${colName(c)}${t.first}:${colName(c)}${last})`, v: rep.sections.reduce((s, x) => s + x.rows.reduce((a, r) => a + r.amount, 0), 0), s: H.totalDec2 };
    return { v: "", s: H.totalLabel };
  });
  sh.add(totals);
  sh.freeze(t.header);

  if (withAgent && rep.sections.length > 1) {
    sh.skip();
    sh.add([{ v: "By agent", s: H.section }, ...heads.slice(1, 3).map(() => ({ v: "", s: H.section }))]);
    sh.add([
      { v: "Agent", s: H.headerLeft },
      ...(show.leads ? [{ v: "Leads", s: H.header }] : []),
      ...(show.bonus ? [{ v: `Bonus (${rep.currency})`, s: H.header }] : []),
    ]);
    const sFirst = sh.row;
    for (const sec of rep.sections) {
      const r = sh.row;
      sh.add([
        { v: sec.heading ?? "", s: H.text },
        ...(show.leads
          ? [{ f: `SUMIFS(${colName(cLeads)}$${t.first}:${colName(cLeads)}$${last},${colName(cAgent)}$${t.first}:${colName(cAgent)}$${last},A${r})`, v: sec.rows.reduce((a, x) => a + x.leads, 0), s: H.int }]
          : []),
        ...(show.bonus
          ? [{ f: `SUMIFS(${colName(cBonus)}$${t.first}:${colName(cBonus)}$${last},${colName(cAgent)}$${t.first}:${colName(cAgent)}$${last},A${r})`, v: sec.rows.reduce((a, x) => a + x.amount, 0), s: money }]
          : []),
      ]);
    }
    const sLast = sh.row - 1;
    const colB = show.leads ? 2 : 0;
    const colC = show.bonus ? (show.leads ? 3 : 2) : 0;
    sh.add([
      { v: "Total", s: H.totalLabel },
      ...(show.leads ? [{ f: `SUM(${colName(colB)}${sFirst}:${colName(colB)}${sLast})`, v: rep.sections.reduce((s, x) => s + x.rows.reduce((a, r) => a + r.leads, 0), 0), s: H.totalInt }] : []),
      ...(show.bonus ? [{ f: `SUM(${colName(colC)}${sFirst}:${colName(colC)}${sLast})`, v: rep.sections.reduce((s, x) => s + x.rows.reduce((a, r) => a + r.amount, 0), 0), s: H.totalDec2 }] : []),
    ]);
  }
  return wb.build();
}
