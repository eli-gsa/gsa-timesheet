import HelpLink from "@/components/HelpLink";
import { createClient } from "@/lib/supabase/server";
import { requireAgent } from "@/lib/data";
import { fetchAll } from "@/lib/aggregates";
import { fmtHrs, fmtRange, halfToHours, type HourWeek } from "@/lib/hours";
import { loggedPerWeek } from "@/lib/hoursData";
import { todayIn, UK_ZONE } from "@/lib/timezones";
import { addMonthsYm, formatNumber, isMonth, monthLabelLong } from "@/lib/invoicing";
import Link from "next/link";
import MarkSeen from "./MarkSeen";

type BonusRow = {
  lead_id: string;
  project_id: string;
  lead_type: string | null;
  lead_name: string | null;
  lead_date: string;
  amount: number;
  currency: string;
};

// The agent's own assigned hours, per campaign and week. Privacy: every query
// filters on the signed-in agent's id (taken from the session, never the URL),
// and the database's row-level security only ever returns an agent their own
// hour_assignments rows anyway.
export default async function AssignedHoursPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const me = await requireAgent();
  const sp = await searchParams;
  const nowMonth = todayIn(UK_ZONE).slice(0, 7);
  const month = isMonth(sp.month) ? sp.month : nowMonth;
  const supabase = await createClient();

  const [{ data: flag }, { data: pa }, { data: projects }, mine, loggedRows] = await Promise.all([
    supabase.from("hours_flags").select("changed_at, seen_at").eq("agent_id", me.id).maybeSingle(),
    supabase.from("project_agents").select("project_id").eq("agent_id", me.id),
    supabase.from("projects").select("id, name, color, active").order("name"),
    fetchAll<{ week_id: string; hours: number }>(
      (f, t) =>
        supabase
          .from("hour_assignments")
          .select("week_id, hours")
          .eq("agent_id", me.id)
          .order("week_id")
          .range(f, t) as never
    ),
    loggedPerWeek(supabase, me.id),
  ]);
  const weeks = await fetchAll<HourWeek>(
    (f, t) =>
      supabase.from("hour_weeks").select("id, project_id, start_date, end_date").order("start_date").order("id").range(f, t) as never
  );

  // Lead bonuses for the chosen month (migration 0015). Only leads that earn a
  // positive bonus come back; if the SQL isn't installed yet this is just empty.
  let bonusRows: BonusRow[] = [];
  try {
    const { data, error } = await supabase.rpc("lead_bonus_rows", { p_agent: me.id, p_month: month });
    if (!error) bonusRows = ((data ?? []) as BonusRow[]).map((r) => ({ ...r, amount: Number(r.amount) })).filter((r) => r.amount > 0);
  } catch {
    /* not installed yet */
  }
  const nameOfProject = new Map(((projects ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]));
  bonusRows.sort(
    (a, b) =>
      (nameOfProject.get(a.project_id) ?? "").localeCompare(nameOfProject.get(b.project_id) ?? "") ||
      a.lead_date.localeCompare(b.lead_date) ||
      (a.lead_name ?? "").localeCompare(b.lead_name ?? "")
  );
  const totals = new Map<string, number>();
  for (const r of bonusRows) totals.set(r.currency, Math.round(((totals.get(r.currency) ?? 0) + r.amount) * 100) / 100);

  const hoursOf = new Map(mine.map((m) => [m.week_id, Number(m.hours)]));
  const loggedOf = new Map(loggedRows.filter((l) => l.agent_id === me.id).map((l) => [l.week_id, halfToHours(l.half_hours)]));
  const today = todayIn(UK_ZONE);
  const assignedIds = new Set((pa ?? []).map((r) => r.project_id as string));
  const weeksBy = new Map<string, HourWeek[]>();
  for (const w of weeks) (weeksBy.get(w.project_id) ?? weeksBy.set(w.project_id, []).get(w.project_id)!).push(w);

  const campaigns = ((projects ?? []) as { id: string; name: string; color: string; active: boolean }[]).filter(
    (p) => (assignedIds.has(p.id) && p.active) || (weeksBy.get(p.id) ?? []).some((w) => hoursOf.has(w.id))
  );

  return (
    <div className="max-w-[1100px]">
      <MarkSeen changedAt={flag && !flag.seen_at ? (flag.changed_at as string) : null} />
      <h2 className="page-title mb-1 flex items-center gap-2">
        Schedule and Lead Summary <HelpLink to="schedule-view" />
      </h2>
      <p className="page-sub">Your hours for each campaign you&apos;re assigned to, week by week.</p>
      <p className="page-sub mb-5">These numbers are subject to change - please review daily to stay up to date</p>

      {campaigns.length === 0 && <div className="card p-8 text-center text-[13px] text-[#77756f]">You have no assigned campaigns yet.</div>}
      <div className="flex flex-col gap-4">
        {campaigns.map((p) => {
          const ws = weeksBy.get(p.id) ?? [];
          const total = ws.reduce((s, w) => s + (hoursOf.get(w.id) ?? 0), 0);
          const totalLogged = ws.reduce((s, w) => s + (loggedOf.get(w.id) ?? 0), 0);
          return (
            <section key={p.id} className="card overflow-hidden">
              <header className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[#e7e6df] bg-[#f6f5f1]">
                <h3 className="text-[14px] font-semibold mr-auto">{p.name}</h3>
              </header>
              <div className="p-3 overflow-x-auto">
                {ws.length === 0 ? (
                  <p className="text-[13px] text-[#77756f]">No weeks have been set up for this campaign yet.</p>
                ) : (
                  <table className="text-[13px] border-separate border-spacing-0 min-w-full">
                    <thead>
                      <tr>
                        <th className="text-left text-[11px] uppercase tracking-wide text-[#52514e] font-semibold px-2 py-2 border-b border-[#e7e6df] min-w-[140px]">Agent</th>
                        {ws.map((w) => (
                          <th
                            key={w.id}
                            className={`px-2 py-2 border-b border-[#e7e6df] text-[11px] uppercase tracking-wide font-semibold text-[#52514e] min-w-[120px] ${
                              w.start_date <= today && today <= w.end_date ? "bg-[#e8f0fb] text-[#2a78d6]" : ""
                            }`}
                          >
                            {fmtRange(w.start_date, w.end_date)}
                          </th>
                        ))}
                        <th className="px-2 py-2 border-b border-[#e7e6df] text-right text-[11px] uppercase tracking-wide font-semibold text-[#52514e] min-w-[70px]">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="px-2 py-1.5">{me.name}</td>
                        {ws.map((w) => (
                          <td key={w.id} className="px-2 py-1.5 text-center tabular-nums">
                            {hoursOf.has(w.id) ? fmtHrs(hoursOf.get(w.id)!) : "–"}
                            <div className="text-[11px] text-[#77756f]">logged {fmtHrs(loggedOf.get(w.id) ?? 0)}</div>
                          </td>
                        ))}
                        <td className="px-2 py-1.5 text-right font-semibold tabular-nums">
                          {fmtHrs(total)}
                          <div className="text-[11px] font-normal text-[#77756f]">logged {fmtHrs(totalLogged)}</div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {bonusRows.length > 0 && (
        <section className="mt-6 card overflow-hidden">
          <header className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[#e7e6df] bg-[#f6f5f1]">
            <h3 className="text-[14px] font-semibold mr-auto">Lead bonuses</h3>
            <div className="joined" role="group" aria-label="Month">
              <Link href={`/assigned-hours?month=${addMonthsYm(month, -1)}`} className="icon" aria-label="Previous month">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 3.5 5.5 8l4.5 4.5" />
                </svg>
              </Link>
              <span className="min-w-[9.5rem] tabular-nums">{monthLabelLong(month)}</span>
              <Link href={`/assigned-hours?month=${addMonthsYm(month, 1)}`} className="icon" aria-label="Next month">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 3.5 10.5 8 6 12.5" />
                </svg>
              </Link>
            </div>
          </header>
          <div className="p-3 overflow-x-auto">
            <table className="text-[13px] border-separate border-spacing-0 min-w-full">
              <thead>
                <tr>
                  <th className="text-left text-[11px] uppercase tracking-wide text-[#52514e] font-semibold px-2 py-2 border-b border-[#e7e6df]">Campaign</th>
                  <th className="text-left text-[11px] uppercase tracking-wide text-[#52514e] font-semibold px-2 py-2 border-b border-[#e7e6df]">Lead type</th>
                  <th className="text-left text-[11px] uppercase tracking-wide text-[#52514e] font-semibold px-2 py-2 border-b border-[#e7e6df]">Name</th>
                  <th className="text-right text-[11px] uppercase tracking-wide text-[#52514e] font-semibold px-2 py-2 border-b border-[#e7e6df]">Bonus</th>
                </tr>
              </thead>
              <tbody>
                {bonusRows.map((r) => (
                  <tr key={r.lead_id}>
                    <td className="px-2 py-1.5 border-b border-[#f0efe9]">{nameOfProject.get(r.project_id) ?? "–"}</td>
                    <td className="px-2 py-1.5 border-b border-[#f0efe9]">{r.lead_type || "–"}</td>
                    <td className="px-2 py-1.5 border-b border-[#f0efe9]">{r.lead_name || "–"}</td>
                    <td className="px-2 py-1.5 border-b border-[#f0efe9] text-right tabular-nums">
                      {r.currency} {formatNumber(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                {Array.from(totals).map(([cur, t], i) => (
                  <tr key={cur} className="font-semibold">
                    <td className="px-2 py-1.5" colSpan={3}>
                      {i === 0 ? "Total bonus" : ""}
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums">
                      {cur} {formatNumber(t)}
                    </td>
                  </tr>
                ))}
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
