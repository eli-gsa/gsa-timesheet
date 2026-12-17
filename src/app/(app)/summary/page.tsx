import { createClient } from "@/lib/supabase/server";
import { requireAgent } from "@/lib/data";
import { todayIn, zoneOf, zoneOffsetLabel } from "@/lib/timezones";
import { addMonthsYm, isMonth, monthLabelLong } from "@/lib/invoicing";
import { fmtHours } from "@/lib/types";
import HelpLink from "@/components/HelpLink";
import MonthNav from "./MonthNav";

type Day = { entry_date: string; project_id: string; half_hours: number };

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
// Date arithmetic on YYYY-MM-DD strings in UTC, so it never depends on the
// server's timezone.
function ymd(d: Date) {
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}
function parse(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function addDays(s: string, n: number) {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
}
function dayLabel(s: string) {
  return parse(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// The agent's own breakdown of their hours: per project for the month, and
// week by week (Mon-Sun, clipped to the month so the weeks add up to the
// month total exactly). Own data only: the agent id comes from the session,
// never from the URL.
export default async function SummaryPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const me = await requireAgent();
  const params = await searchParams;
  // Agents see their own clock here; the system stores UK time and converts.
  const zone = zoneOf(me.timezone);
  const today = todayIn(zone);
  const month = isMonth(params.month) ? params.month : today.slice(0, 7);

  const [y, m] = month.split("-").map(Number);
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${pad2(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;

  const supabase = await createClient();
  const [{ data: dayRows }, { data: projects }, { data: setting }] = await Promise.all([
    supabase.rpc("agent_daily_totals_local", { p_agent: me.id, p_start: monthStart, p_end: monthEnd, p_tz: zone }),
    supabase.from("projects").select("id, name, color"),
    supabase.from("settings").select("value").eq("key", "standard_work_day").maybeSingle(),
  ]);

  const win = (setting?.value as { startSlot: number; endSlot: number } | undefined) ?? { startSlot: 16, endSlot: 34 };
  const standardDayHours = Math.max(0.5, (win.endSlot - win.startSlot) * 0.5);

  const info = new Map<string, { name: string; color: string }>(
    ((projects ?? []) as { id: string; name: string; color: string }[]).map((p) => [p.id, { name: p.name, color: p.color }])
  );

  // Month totals per project, ordered by hours worked.
  const monthHH = new Map<string, number>();
  for (const r of (dayRows ?? []) as Day[]) monthHH.set(r.project_id, (monthHH.get(r.project_id) ?? 0) + Number(r.half_hours));
  const cols = [...monthHH.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, hh]) => ({ id, hh, name: info.get(id)?.name ?? "Unknown project", color: info.get(id)?.color ?? "#d8d6ce" }));
  const monthTotalHH = cols.reduce((s, c) => s + c.hh, 0);

  // Weeks overlapping the month, clipped to it.
  const weeks: { label: string; start: string; end: string }[] = [];
  const firstDow = parse(monthStart).getUTCDay(); // 0 = Sun
  let cursor = addDays(monthStart, firstDow === 0 ? -6 : 1 - firstDow); // Monday on/before the 1st
  while (cursor <= monthEnd) {
    const start = cursor < monthStart ? monthStart : cursor;
    const wkEnd = addDays(cursor, 6);
    const end = wkEnd > monthEnd ? monthEnd : wkEnd;
    weeks.push({ start, end, label: start === end ? dayLabel(start) : `${dayLabel(start)} – ${dayLabel(end)}` });
    cursor = addDays(cursor, 7);
  }
  const weekHH = (w: { start: string; end: string }, projectId: string) =>
    ((dayRows ?? []) as Day[])
      .filter((r) => r.project_id === projectId && r.entry_date >= w.start && r.entry_date <= w.end)
      .reduce((s, r) => s + Number(r.half_hours), 0);

  const th = "text-right px-3 py-2 text-[11px] uppercase tracking-wide text-[#52514e] font-semibold whitespace-nowrap";
  const thLeft = "text-left px-3 py-2 text-[11px] uppercase tracking-wide text-[#52514e] font-semibold whitespace-nowrap";
  const hairline = "border-t border-[#e7e6df]";

  return (
    <div className="max-w-[900px]">
      <div className="mb-4">
        <div className="mb-3">
          <h2 className="page-title flex items-center gap-2">
            My Summary <HelpLink to="my-summary-month" />
          </h2>
        </div>
        {me.role === "admin" && (
          <p className="mb-3 text-[12.5px] text-[#77756f]">
            {zone.replace(/_/g, " ")} time ({zoneOffsetLabel(zone)})
          </p>
        )}
        <div className="flex items-center gap-2.5 flex-wrap">
          <MonthNav
            month={month}
            label={monthLabelLong(month)}
            prev={addMonthsYm(month, -1)}
            next={addMonthsYm(month, 1)}
            current={today.slice(0, 7)}
          />
          <div className="ml-auto text-right leading-none">
            <div className="eyebrow">Month total</div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#1c1b19]">
              {fmtHours(monthTotalHH * 0.5)}
              <span className="ml-0.5 text-[13px] font-medium text-[#77756f]">h</span>
            </div>
          </div>
        </div>
      </div>

      {cols.length === 0 ? (
        <div className="card p-8 text-center text-[13px] text-[#77756f]">No hours logged in {monthLabelLong(month)}.</div>
      ) : (
        <div className="flex flex-col gap-6">
          <section>
            <h3 className="eyebrow mb-2">By project</h3>
            <div className="card overflow-hidden">
              <table className="w-full text-[12.5px] border-collapse">
                <thead className="bg-[#f6f5f1]">
                  <tr>
                    <th className={thLeft}>Project</th>
                    <th className={th}>Hours</th>
                    <th className={th}>Days (÷{standardDayHours}h)</th>
                  </tr>
                </thead>
                <tbody>
                  {cols.map((c) => (
                    <tr key={c.id} className={hairline}>
                      <td className="px-3 py-1.5">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]" style={{ background: c.color }} />
                          {c.name}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{fmtHours(c.hh * 0.5)}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{fmtHours((c.hh * 0.5) / standardDayHours)}</td>
                    </tr>
                  ))}
                  <tr className={`${hairline} bg-[#f6f5f1] font-semibold`}>
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtHours(monthTotalHH * 0.5)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtHours((monthTotalHH * 0.5) / standardDayHours)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h3 className="eyebrow mb-2">Week by week</h3>
            <div className="card overflow-auto">
              <table className="w-full text-[12.5px] border-collapse">
                <thead className="bg-[#f6f5f1]">
                  <tr>
                    <th className={`${thLeft} sticky left-0 bg-[#f6f5f1]`}>Week</th>
                    {cols.map((c) => (
                      <th key={c.id} className={th}>
                        <span className="inline-flex items-center gap-1.5 justify-end">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]" style={{ background: c.color }} />
                          {c.name}
                        </span>
                      </th>
                    ))}
                    <th className={`${th} border-l border-[#e7e6df]`}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {weeks.map((w) => {
                    const vals = cols.map((c) => weekHH(w, c.id));
                    const tot = vals.reduce((s, v) => s + v, 0);
                    return (
                      <tr key={w.start} className={hairline}>
                        <td className="px-3 py-1.5 whitespace-nowrap sticky left-0 bg-[#fcfcfb] border-r border-[#e7e6df]">
                          {w.label}
                        </td>
                        {vals.map((v, i) => (
                          <td
                            key={cols[i].id}
                            className={`px-3 py-1.5 text-right tabular-nums ${v === 0 ? "bg-[#f6f5f1] text-[#d8d6ce]" : ""}`}
                          >
                            {fmtHours(v * 0.5)}
                          </td>
                        ))}
                        <td className={`px-3 py-1.5 text-right tabular-nums font-semibold border-l border-[#e7e6df] ${tot === 0 ? "text-[#d8d6ce]" : ""}`}>
                          {fmtHours(tot * 0.5)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="border-t border-[#d8d6ce] bg-[#f6f5f1] font-semibold">
                    <td className="px-3 py-2 sticky left-0 bg-[#f6f5f1]">Month</td>
                    {cols.map((c) => (
                      <td key={c.id} className="px-3 py-2 text-right tabular-nums">
                        {fmtHours(c.hh * 0.5)}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right tabular-nums border-l border-[#e7e6df]">{fmtHours(monthTotalHH * 0.5)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
