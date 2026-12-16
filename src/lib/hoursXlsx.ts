import { Workbook, houseStyles, colName } from "@/lib/xlsx";
import { fmtRange } from "@/lib/hours";

export type HoursSheet = {
  campaign: string;
  weeks: { id: string; start: string; end: string }[];
  agents: { id: string; name: string; blocked: boolean }[];
  assigned: (weekId: string, agentId: string) => number | null; // hours
  logged: (weekId: string, agentId: string) => number; // hours
};

// Hours schedule workbook: a Summary plus one sheet per campaign. Per week:
// Assigned | Logged | Left (Left = Assigned - Logged, live formula; negative = over).
export function buildHoursWorkbook(sheets: HoursSheet[], generated: string): Uint8Array {
  const wb = new Workbook();
  wb.title = "Hours schedule";
  const H = houseStyles(wb);
  const sum = wb.addSheet("Summary").hideGrid().tabColor("2A78D6");
  const campSheets = sheets.map((s) => ({ s, sh: wb.addSheet(s.campaign).tabColor("1BAF7A") }));

  const totals: { name: string; sheet: string; row: number; aCol: string; lCol: string; a: number; l: number; agents: number }[] = [];

  campSheets.forEach(({ s, sh }) => {
    const nW = s.weeks.length;
    sh.add([{ v: s.campaign, s: H.title }]);
    sh.add([{ v: `Hours schedule  ·  ${generated}  ·  hours logged counted on UK dates`, s: H.subtitle }]);
    sh.skip();
    sh.width(1, 28);
    for (let i = 0; i < nW * 3 + 4; i++) sh.width(2 + i, 11);
    sh.width(2 + nW * 3 + 3, 14);

    // header rows: week ranges (merged over 3 columns) then Assigned/Logged/Left
    const r1 = sh.row;
    sh.add([{ v: "", s: H.headerLeft }, ...s.weeks.flatMap((w) => [{ v: fmtRange(w.start, w.end), s: H.header }, { v: "", s: H.header }, { v: "", s: H.header }]), { v: "Total", s: H.header }, { v: "", s: H.header }, { v: "", s: H.header }, { v: "", s: H.header }]);
    s.weeks.forEach((_, i) => sh.merge(r1, 2 + i * 3, r1, 4 + i * 3));
    sh.merge(r1, 2 + nW * 3, r1, 4 + nW * 3);
    const r2 = sh.add([
      { v: "Agent", s: H.headerLeft },
      ...s.weeks.flatMap(() => [{ v: "Assigned", s: H.header }, { v: "Logged", s: H.header }, { v: "Left", s: H.header }]),
      { v: "Assigned", s: H.header },
      { v: "Logged", s: H.header },
      { v: "Left", s: H.header },
      { v: "Restriction", s: H.header },
    ]);
    sh.height(r2, 20);
    sh.freeze(r2, 1);

    const first = sh.row;
    const tA = colName(2 + nW * 3);
    const tL = colName(3 + nW * 3);
    let gA = 0;
    let gL = 0;
    s.agents.forEach((a) => {
      const r = sh.row;
      let aSum = 0;
      let lSum = 0;
      const cells = s.weeks.flatMap((w, i) => {
        const as = s.assigned(w.id, a.id);
        const lg = s.logged(w.id, a.id);
        aSum += as ?? 0;
        lSum += lg;
        const ca = colName(2 + i * 3);
        const cl = colName(3 + i * 3);
        return [
          { v: as, s: H.dec1 },
          { v: lg || null, s: H.dec1 },
          { f: `IF(${ca}${r}="","",${ca}${r}-N(${cl}${r}))`, v: as === null ? "" : Math.round((as - lg) * 100) / 100, s: H.over },
        ];
      });
      gA += aSum;
      gL += lSum;
      const aCols = s.weeks.map((_, i) => `${colName(2 + i * 3)}${r}`).join(",");
      const lCols = s.weeks.map((_, i) => `${colName(3 + i * 3)}${r}`).join(",");
      sh.add([
        { v: a.name, s: H.text },
        ...cells,
        { f: nW ? `SUM(${aCols})` : "0", v: aSum, s: H.dec1 },
        { f: nW ? `SUM(${lCols})` : "0", v: lSum, s: H.dec1 },
        { f: nW ? `IF(COUNT(${aCols})=0,"",${tA}${r}-${tL}${r})` : `${tA}${r}-${tL}${r}`, v: s.weeks.some((w) => s.assigned(w.id, a.id) !== null) || !nW ? Math.round((aSum - lSum) * 100) / 100 : "", s: H.over },
        { v: a.blocked ? "Blocked" : "Allowed", s: wb.style({ h: "center" }) },
      ]);
    });
    const last = sh.row - 1;
    if (s.agents.length === 0) sh.add([{ v: "No agents in this selection", s: H.note }]);
    const tr = sh.row;
    const colSum = (c: number) => `SUM(${colName(c)}${first}:${colName(c)}${Math.max(last, first)})`;
    sh.add([
      { v: "Total", s: H.totalLabel },
      ...s.weeks.flatMap((w, i) => {
        const a = s.agents.reduce((x, ag) => x + (s.assigned(w.id, ag.id) ?? 0), 0);
        const l = s.agents.reduce((x, ag) => x + s.logged(w.id, ag.id), 0);
        return [
          { f: colSum(2 + i * 3), v: a, s: H.totalDec1 },
          { f: colSum(3 + i * 3), v: l, s: H.totalDec1 },
          { f: `${colName(2 + i * 3)}${tr}-${colName(3 + i * 3)}${tr}`, v: Math.round((a - l) * 100) / 100, s: H.totalDec1 },
        ];
      }),
      { f: colSum(2 + nW * 3), v: gA, s: H.totalDec1 },
      { f: colSum(3 + nW * 3), v: gL, s: H.totalDec1 },
      { f: `${tA}${tr}-${tL}${tr}`, v: Math.round((gA - gL) * 100) / 100, s: H.totalDec1 },
      { f: `COUNTIF(${colName(5 + nW * 3)}${first}:${colName(5 + nW * 3)}${Math.max(last, first)},"Blocked")&" blocked"`, v: `${s.agents.filter((a) => a.blocked).length} blocked`, s: H.totalLabel },
    ]);
    sh.add([{ v: "Left = Assigned - Logged; negative (red) means over the scheduled hours. Blank = no hours assigned for that week.", s: H.note }]);
    totals.push({ name: s.campaign, sheet: sh.name, row: tr, aCol: tA, lCol: tL, a: gA, l: gL, agents: s.agents.length });
  });

  // ---- Summary ----
  sum.widthsOf([32, 12, 14, 14, 14]);
  sum.add([{ v: "Hours schedule", s: H.title }]);
  sum.add([{ v: `Generated ${generated}  ·  ${sheets.length} campaign${sheets.length === 1 ? "" : "s"}`, s: H.subtitle }]);
  sum.skip();
  const h = sum.add([
    { v: "Campaign", s: H.headerLeft },
    { v: "Agents", s: H.header },
    { v: "Assigned (h)", s: H.header },
    { v: "Logged (h)", s: H.header },
    { v: "Left (h)", s: H.header },
  ]);
  sum.height(h, 20);
  const first = sum.row;
  totals.forEach((t) => {
    const r = sum.row;
    const q = `'${t.sheet.replace(/'/g, "''")}'`;
    sum.add([
      { v: t.name, s: H.text },
      { v: t.agents, s: H.int },
      { f: `${q}!${t.aCol}${t.row}`, v: t.a, s: H.dec1 },
      { f: `${q}!${t.lCol}${t.row}`, v: t.l, s: H.dec1 },
      { f: `C${r}-D${r}`, v: Math.round((t.a - t.l) * 100) / 100, s: H.over },
    ]);
  });
  const last = sum.row - 1;
  sum.add([
    { v: "Total", s: H.totalLabel },
    { f: `SUM(B${first}:B${last})`, v: totals.reduce((s, t) => s + t.agents, 0), s: H.totalInt },
    { f: `SUM(C${first}:C${last})`, v: totals.reduce((s, t) => s + t.a, 0), s: H.totalDec1 },
    { f: `SUM(D${first}:D${last})`, v: totals.reduce((s, t) => s + t.l, 0), s: H.totalDec1 },
    { f: `C${last + 1}-D${last + 1}`, v: Math.round((totals.reduce((s, t) => s + t.a, 0) - totals.reduce((s, t) => s + t.l, 0)) * 100) / 100, s: H.totalDec1 },
  ]);
  return wb.build();
}
