import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAgent } from "@/lib/data";
import { fetchAll } from "@/lib/aggregates";
import { isDateStr, halfToHours } from "@/lib/hours";
import { loggedPerWeek, restrictionsAll } from "@/lib/hoursData";
import { UK_ZONE, todayIn } from "@/lib/timezones";
import { buildHoursWorkbook, type HoursSheet } from "@/lib/hoursXlsx";
import { XLSX_MIME } from "@/lib/xlsx";
import { buildHoursPdf } from "@/lib/hoursPdf";
import { buildZip } from "@/lib/zip";
import { PDF_MIME, ZIP_MIME, parseFormat, wantsPdf, wantsXlsx } from "@/lib/exportFormat";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bad = (status: number, message: string) =>
  new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
const list = (s: string | null) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);

// GET /assign-hours/export-hours?campaigns=..&agents=..&weeks=start_end,..&format=xlsx|pdf|both
// Admin only. Assigned vs logged hours per agent per week: one workbook with a sheet
// per campaign, and/or one PDF per campaign. Several files download as a zip.
export async function GET(request: NextRequest) {
  const me = await getCurrentAgent();
  if (!me) return bad(401, "Not signed in");
  if (me.role !== "admin") return bad(403, "Admins only");

  const sp = request.nextUrl.searchParams;
  const campaignIds = list(sp.get("campaigns"));
  const agentIds = list(sp.get("agents"));
  const weekKeys = list(sp.get("weeks"));
  const format = parseFormat(sp.get("format"));
  if (!campaignIds.length || !agentIds.length || !weekKeys.length) return bad(400, "Pick campaigns, agents and weeks");
  if (campaignIds.length > 200 || agentIds.length > 500 || weekKeys.length > 200) return bad(400, "Too many selected");
  if (![...campaignIds, ...agentIds].every((i) => UUID.test(i))) return bad(400, "Invalid request");
  const wanted = new Set<string>();
  for (const k of weekKeys) {
    const [s, e] = k.split("_");
    if (!isDateStr(s) || !isDateStr(e)) return bad(400, "Invalid week");
    wanted.add(k);
  }

  const supabase = await createClient();
  const [{ data: projects }, { data: agents }, weeks, assignments, logged, restrictions, { data: pa }] = await Promise.all([
    supabase.from("projects").select("id, name").in("id", campaignIds).order("name"),
    supabase.from("agents").select("id, name").in("id", agentIds).order("name"),
    fetchAll<{ id: string; project_id: string; start_date: string; end_date: string }>(
      (f, t) =>
        supabase
          .from("hour_weeks")
          .select("id, project_id, start_date, end_date")
          .in("project_id", campaignIds)
          .order("start_date")
          .order("id")
          .range(f, t) as never
    ),
    fetchAll<{ week_id: string; agent_id: string; hours: number }>(
      (f, t) =>
        supabase.from("hour_assignments").select("week_id, agent_id, hours").order("week_id").order("agent_id").range(f, t) as never
    ),
    loggedPerWeek(supabase, null),
    restrictionsAll(supabase),
    supabase.from("project_agents").select("project_id, agent_id").in("project_id", campaignIds),
  ]);

  const assignedOf = new Map(assignments.map((a) => [`${a.week_id}|${a.agent_id}`, Number(a.hours)]));
  const loggedOf = new Map(logged.map((l) => [`${l.week_id}|${l.agent_id}`, halfToHours(Number(l.half_hours))]));
  const blocked = new Set(restrictions.map((r) => `${r.project_id}|${r.agent_id}`));
  const member = new Set((pa ?? []).map((r) => `${r.project_id}|${r.agent_id}`));
  const agentList = (agents ?? []) as { id: string; name: string }[];

  const sheets: HoursSheet[] = [];
  for (const p of (projects ?? []) as { id: string; name: string }[]) {
    const pw = weeks.filter((w) => w.project_id === p.id && wanted.has(`${w.start_date}_${w.end_date}`));
    if (!pw.length) continue;
    const rows = agentList.filter(
      (a) =>
        member.has(`${p.id}|${a.id}`) ||
        pw.some((w) => assignedOf.has(`${w.id}|${a.id}`) || (loggedOf.get(`${w.id}|${a.id}`) ?? 0) > 0)
    );
    sheets.push({
      campaign: p.name,
      weeks: pw.map((w) => ({ id: w.id, start: w.start_date, end: w.end_date })),
      agents: rows.map((a) => ({ id: a.id, name: a.name, blocked: blocked.has(`${p.id}|${a.id}`) })),
      assigned: (w, a) => assignedOf.get(`${w}|${a}`) ?? null,
      logged: (w, a) => loggedOf.get(`${w}|${a}`) ?? 0,
    });
  }
  if (!sheets.length) return bad(409, "Nothing to export: none of those campaigns have the chosen weeks.");

  const generated = todayIn(UK_ZONE);
  const files: { name: string; data: Uint8Array }[] = [];
  const safeName = (n: string) => n.normalize("NFKD").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "x";
  if (wantsXlsx(format)) files.push({ name: `HoursSchedule-${generated}.xlsx`, data: buildHoursWorkbook(sheets, generated) });
  if (wantsPdf(format)) {
    const used = new Set<string>();
    for (const sh of sheets) {
      let n = `HoursSchedule-${safeName(sh.campaign)}.pdf`;
      for (let i = 2; used.has(n.toLowerCase()); i++) n = `HoursSchedule-${safeName(sh.campaign)}-${i}.pdf`;
      used.add(n.toLowerCase());
      files.push({ name: n, data: await buildHoursPdf(sh, generated) });
    }
  }
  if (files.length === 1) {
    const f = files[0];
    return new NextResponse(Buffer.from(f.data), {
      status: 200,
      headers: {
        "Content-Type": f.name.endsWith(".xlsx") ? XLSX_MIME : PDF_MIME,
        "Content-Disposition": `attachment; filename="${f.name}"`,
        "Cache-Control": "no-store",
      },
    });
  }
  return new NextResponse(Buffer.from(buildZip(files)), {
    status: 200,
    headers: {
      "Content-Type": ZIP_MIME,
      "Content-Disposition": `attachment; filename="HoursSchedule-${generated}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
