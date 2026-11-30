import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAgent } from "@/lib/data";
import { fetchAll } from "@/lib/aggregates";
import { isDateStr } from "@/lib/hours";
import { UK_ZONE, todayIn } from "@/lib/timezones";
import { buildAuditWorkbook, type AuditExportRow } from "@/lib/auditXlsx";
import { XLSX_MIME } from "@/lib/xlsx";
import type { AuditLogRow } from "@/lib/types";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bad = (status: number, message: string) =>
  new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

// Instant at which the UK wall clock reads `ymd 00:00`.
function ukMidnight(ymd: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: UK_ZONE, timeZoneName: "longOffset" });
  const guess = new Date(`${ymd}T00:00:00Z`);
  const off = fmt.formatToParts(guess).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(off);
  const mins = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return new Date(guess.getTime() - mins * 60000).toISOString();
}
const addDay = (ymd: string) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

// GET /audit/export?agent=<id|all>&project=<id|all>&from=YYYY-MM-DD&to=YYYY-MM-DD
// Admin only. Same filters as the Audit log page, plus an optional UK date range;
// exports every matching row (not just the visible page).
export async function GET(request: NextRequest) {
  const me = await getCurrentAgent();
  if (!me) return bad(401, "Not signed in");
  if (me.role !== "admin") return bad(403, "Admins only");

  const sp = request.nextUrl.searchParams;
  const agent = sp.get("agent") ?? "all";
  const project = sp.get("project") ?? "all";
  const from = sp.get("from") ?? "";
  const to = sp.get("to") ?? "";
  if (agent !== "all" && !UUID.test(agent)) return bad(400, "Invalid request");
  if (project !== "all" && !UUID.test(project)) return bad(400, "Invalid request");
  if (from && !isDateStr(from)) return bad(400, "Invalid From date");
  if (to && !isDateStr(to)) return bad(400, "Invalid To date");
  if (from && to && from > to) return bad(400, "From must be on or before To");

  const supabase = await createClient();
  const [rows, { data: agents }, { data: projects }] = await Promise.all([
    fetchAll<AuditLogRow>((f, t) => {
      let q = supabase.from("audit_log").select("*").order("ts", { ascending: false }).order("id").range(f, t);
      if (agent !== "all") q = q.eq("agent_id", agent);
      if (project !== "all") q = q.eq("project_id", project);
      if (from) q = q.gte("ts", ukMidnight(from));
      if (to) q = q.lt("ts", ukMidnight(addDay(to)));
      return q as unknown as PromiseLike<{ data: AuditLogRow[] | null; error: { message: string } | null }>;
    }),
    supabase.from("agents").select("id, name"),
    supabase.from("projects").select("id, name"),
  ]);
  if (rows.length > 200000) return bad(400, "Too many rows; narrow the date range.");

  const an = new Map((agents ?? []).map((a) => [a.id as string, a.name as string]));
  const pn = new Map((projects ?? []).map((p) => [p.id as string, p.name as string]));
  const out: AuditExportRow[] = rows.map((r) => ({
    ts: r.ts,
    actor: r.actor_id ? (an.get(r.actor_id) ?? r.actor_id) : "",
    agent: r.agent_id ? (an.get(r.agent_id) ?? r.agent_id) : "",
    campaign: r.project_id ? (pn.get(r.project_id) ?? r.project_id) : "",
    field: r.field,
    entry_date: r.entry_date,
    old_value: r.old_value,
    new_value: r.new_value,
  }));

  const generated = todayIn(UK_ZONE);
  const bytes = buildAuditWorkbook({
    rows: out,
    generated,
    filters: [
      `Agent: ${agent === "all" ? "All agents" : (an.get(agent) ?? agent)}`,
      `Campaign: ${project === "all" ? "All projects" : (pn.get(project) ?? project)}`,
      `From: ${from || "start of log"}`,
      `To: ${to || "latest"}`,
    ],
  });
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": XLSX_MIME,
      "Content-Disposition": `attachment; filename="AuditLog-${generated}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
