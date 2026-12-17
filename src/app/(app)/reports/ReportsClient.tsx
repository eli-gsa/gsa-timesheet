"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Agent, Project, TimesheetEntry } from "@/lib/types";
import { fmtHours } from "@/lib/types";
import { BarChartH, ChartLegend, LineChartMulti } from "@/components/charts";
import SearchMultiSelect from "@/components/SearchMultiSelect";
import { buildReportsWorkbook } from "@/lib/reportsXlsx";
import { buildReportsPdf } from "@/lib/reportsPdf";
import { deliverFiles } from "@/lib/clientExport";
import { wantsPdf, wantsXlsx, type ExportFormat } from "@/lib/exportFormat";
import FormatPicker from "@/components/FormatPicker";
import { resolveSelection, type GroupLite } from "@/lib/groups";
import HelpLink from "@/components/HelpLink";
import Modal, { ModalButton } from "@/components/Modal";

const COMBINED = "combined";

function monthLabel(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function compute(
  entries: TimesheetEntry[],
  projectsTouchedCount: number,
  agentById: Map<string, Agent>,
  projectById: Map<string, Project>,
  from: string,
  to: string
) {
  const totalHours = entries.length * 0.5;
  const daysSet = new Set(entries.map((e) => e.entry_date));
  const projSet = new Set(entries.map((e) => e.project_id));
  const personSet = new Set(entries.map((e) => e.agent_id));
  const avgPerDay = daysSet.size ? totalHours / daysSet.size : 0;

  const byProj = new Map<string, number>();
  entries.forEach((e) => byProj.set(e.project_id, (byProj.get(e.project_id) ?? 0) + 0.5));
  const byProjData = Array.from(byProj.entries())
    .map(([pid, value]) => {
      const p = projectById.get(pid);
      return { id: pid, label: p?.name ?? pid, value, color: p?.color ?? "#2a78d6" };
    })
    .sort((a, b) => b.value - a.value);

  const byPerson = new Map<string, number>();
  entries.forEach((e) => byPerson.set(e.agent_id, (byPerson.get(e.agent_id) ?? 0) + 0.5));
  const byPersonData = Array.from(byPerson.entries())
    .map(([uid, value]) => {
      const u = agentById.get(uid);
      return { label: u?.name ?? uid, value, color: "#2a78d6" };
    })
    .sort((a, b) => b.value - a.value);

  const persons = Array.from(personSet)
    .map((id) => agentById.get(id))
    .filter((a): a is Agent => !!a)
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  const projs = Array.from(projSet)
    .map((id) => projectById.get(id))
    .filter((p): p is Project => !!p);
  const pivot = new Map<string, number>();
  entries.forEach((e) => {
    const k = `${e.agent_id}|${e.project_id}`;
    pivot.set(k, (pivot.get(k) ?? 0) + 0.5);
  });

  // trend bucketing: day / week / month depending on the span
  const fromDt = new Date(`${from}T00:00:00`);
  const toDt = new Date(`${to}T00:00:00`);
  const spanDays = Math.max(1, Math.round((toDt.getTime() - fromDt.getTime()) / 86400000));
  const bucket: "day" | "week" | "month" = spanDays <= 45 ? "day" : spanDays <= 210 ? "week" : "month";
  function bucketKeyFor(dateStr: string) {
    if (bucket === "day") return dateStr;
    if (bucket === "week") {
      const d = new Date(`${dateStr}T00:00:00`);
      const day = (d.getDay() + 6) % 7;
      const monday = new Date(d);
      monday.setDate(d.getDate() - day);
      return monday.toISOString().slice(0, 10);
    }
    return dateStr.slice(0, 7);
  }
  const seenB = new Set<string>();
  const buckets: string[] = [];
  entries
    .slice()
    .sort((a, b) => (a.entry_date < b.entry_date ? -1 : 1))
    .forEach((e) => {
      const bk = bucketKeyFor(e.entry_date);
      if (!seenB.has(bk)) {
        seenB.add(bk);
        buckets.push(bk);
      }
    });
  buckets.sort();
  const bucketLabels = buckets.map((bk) => {
    if (bucket === "month") return monthLabel(bk).split(" ")[0] + " " + bk.slice(2, 4);
    const d = new Date(`${bk}T00:00:00`);
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  });
  const topProjects = byProjData.slice(0, 7);
  const trendSeries = topProjects.map((tp) => ({
    name: tp.label,
    color: tp.color,
    values: buckets.map((bk) => {
      let sum = 0;
      entries.forEach((e) => {
        if (e.project_id === tp.id && bucketKeyFor(e.entry_date) === bk) sum += 0.5;
      });
      return sum;
    }),
  }));

  // monthly breakdown - always by calendar month regardless of the trend bucket
  const byMonth = new Map<string, Map<string, number>>();
  entries.forEach((e) => {
    const mk = e.entry_date.slice(0, 7);
    if (!byMonth.has(mk)) byMonth.set(mk, new Map());
    const m = byMonth.get(mk)!;
    m.set(e.project_id, (m.get(e.project_id) ?? 0) + 0.5);
  });
  const monthKeys = Array.from(byMonth.keys()).sort();
  const monthly = monthKeys.map((mk) => {
    const m = byMonth.get(mk)!;
    const monthEntries = Array.from(m.entries())
      .map(([pid, hours]) => {
        const p = projectById.get(pid);
        return { name: p?.name ?? pid, hours, color: p?.color ?? "#2a78d6" };
      })
      .sort((a, b) => b.hours - a.hours);
    const total = monthEntries.reduce((a, b) => a + b.hours, 0);
    return { month: mk, entries: monthEntries, total };
  });

  return {
    totalHours,
    daysWorked: daysSet.size,
    avgPerDay,
    projectsTouched: projectsTouchedCount,
    byProjData,
    byPersonData,
    persons,
    projs,
    pivot,
    bucket,
    bucketLabels,
    trendSeries,
    monthly,
  };
}

export default function ReportsClient({
  entries,
  agents,
  projects,
  from,
  to,
  agentFilter,
  groups,
  selection,
}: {
  entries: TimesheetEntry[];
  agents: Agent[];
  projects: Project[];
  from: string;
  to: string;
  agentFilter: string;
  groups: GroupLite[];
  selection: string[]; // applied tokens ("g:<id>" / "p:<id>"); empty = all campaigns
}) {
  const router = useRouter();
  const [view, setView] = useState<"segmented" | "combined">("segmented");
  const [format, setFormat] = useState<ExportFormat>("xlsx");
  const [exporting, setExporting] = useState(false);
  const [pending, setPending] = useState<string[]>(selection);
  const [modal, setModal] = useState<null | "total" | "days" | "avg" | "projects">(null);
  const agentById = useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);

  // Combined view folds every selected campaign into one series, named after the
  // group when exactly one group (and nothing else) is selected.
  const combinedName = useMemo(() => {
    if (selection.length === 0) return "All campaigns (combined)";
    if (selection.length === 1 && selection[0].startsWith("g:")) {
      return `${groups.find((g) => g.id === selection[0].slice(2))?.name ?? "Group"} (combined)`;
    }
    return `Combined (${resolveSelection(selection, groups).length} campaigns)`;
  }, [selection, groups]);
  const rawProjectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const projectById = useMemo(() => {
    const m = new Map(projects.map((p) => [p.id, p]));
    if (view === "combined") m.set(COMBINED, { id: COMBINED, name: combinedName, color: "#2a78d6" } as Project);
    return m;
  }, [projects, view, combinedName]);

  const selOptions = useMemo(
    () => [
      ...groups.map((g) => ({
        id: `g:${g.id}`,
        label: g.name,
        hint: `${g.projectIds.length} campaign${g.projectIds.length === 1 ? "" : "s"}`,
        group: "Groups",
      })),
      ...projects.map((p) => ({ id: `p:${p.id}`, label: p.name, hint: p.active ? undefined : "archived", group: "Campaigns" })),
    ],
    [groups, projects]
  );
  const dirty = pending.length !== selection.length || pending.some((t) => !selection.includes(t));

  const computed = useMemo(() => {
    const projectsTouchedCount = new Set(entries.map((e) => e.project_id)).size;
    const rawEntries = entries;
    const effective = view === "combined" ? rawEntries.map((e) => ({ ...e, project_id: COMBINED })) : rawEntries;
    return compute(effective, projectsTouchedCount, agentById, projectById, from, to);
  }, [entries, view, agentById, projectById, from, to]);

  // Breakdowns behind the stat tiles. Always built from the raw entries (never
  // the "combined" view) so campaigns and agents are listed individually.
  const detail = useMemo(() => {
    const ag = new Map<string, number>();
    const pr = new Map<string, number>();
    const dy = new Map<string, { value: number; agents: Set<string> }>();
    for (const e of entries) {
      ag.set(e.agent_id, (ag.get(e.agent_id) ?? 0) + 0.5);
      pr.set(e.project_id, (pr.get(e.project_id) ?? 0) + 0.5);
      const d = dy.get(e.entry_date) ?? { value: 0, agents: new Set<string>() };
      d.value += 0.5;
      d.agents.add(e.agent_id);
      dy.set(e.entry_date, d);
    }
    const byAgent = Array.from(ag, ([id, value]) => ({ id, label: agentById.get(id)?.name ?? id, value })).sort(
      (a, b) => b.value - a.value
    );
    const byProject = Array.from(pr, ([id, value]) => ({
      id,
      label: rawProjectById.get(id)?.name ?? id,
      value,
    })).sort((a, b) => b.value - a.value);
    const byDay = Array.from(dy, ([date, d]) => ({ date, value: d.value, agents: d.agents.size })).sort((a, b) =>
      a.date < b.date ? -1 : 1
    );
    return { byAgent, byProject, byDay };
  }, [entries, agentById, rawProjectById]);

  function setParam(key: string, value: string) {
    const sp = new URLSearchParams({ from, to, agent: agentFilter });
    if (selection.length) sp.set("sel", selection.join(","));
    sp.set(key, value);
    router.push(`/reports?${sp.toString()}`);
  }

  function applySelection() {
    const sp = new URLSearchParams({ from, to, agent: agentFilter });
    if (pending.length) sp.set("sel", pending.join(","));
    router.push(`/reports?${sp.toString()}`);
  }

  async function doExport() {
    setExporting(true);
    try {
    const scopeLabel =
      selection.length === 0
        ? "All campaigns"
        : selection
            .map((t) =>
              t.startsWith("g:")
                ? `${groups.find((g) => g.id === t.slice(2))?.name ?? "Group"} (group)`
                : (projectById.get(t.slice(2))?.name ?? "Campaign")
            )
            .join(", ");
    const opts = {
      entries: entries.map((e) => ({
        entry_date: e.entry_date,
        slot: e.slot,
        agent: agentById.get(e.agent_id)?.name ?? e.agent_id,
        campaign: projectById.get(e.project_id)?.name ?? e.project_id,
      })),
      from,
      to,
      agentLabel: agentFilter === "all" ? "All agents" : (agentById.get(agentFilter)?.name ?? "Agent"),
      scopeLabel,
      view,
      combinedName,
    };
    const base = `hours-report-${from}-to-${to}`;
    const files: { name: string; data: Uint8Array }[] = [];
    if (wantsPdf(format)) files.push({ name: `${base}.pdf`, data: await buildReportsPdf(opts) });
    if (wantsXlsx(format)) files.push({ name: `${base}.xlsx`, data: buildReportsWorkbook(opts) });
    deliverFiles(files, `${base}.zip`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <div className="mb-4">
        <h2 className="page-title flex items-center gap-2">
          Reports <HelpLink to="reports" />
        </h2>
        <p className="page-sub">Dates and times are UK time</p>
      </div>

      <div className="flex items-end gap-2.5 flex-wrap card p-3 mb-4">
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          From
          <input
            type="date"
            defaultValue={from}
            className="input ctl"
            onChange={(e) => setParam("from", e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          To
          <input
            type="date"
            defaultValue={to}
            className="input ctl"
            onChange={(e) => setParam("to", e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          Person
          <select
            defaultValue={agentFilter}
            className="input ctl"
            onChange={(e) => setParam("agent", e.target.value)}
          >
            <option value="all">All agents</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          Campaigns / groups
          <div className="flex items-center gap-2">
            <SearchMultiSelect
              width={280}
              options={selOptions}
              selected={pending}
              onChange={setPending}
              placeholder="All campaigns"
              allLabel="groups & campaigns"
            />
            {dirty && (
              <button
                onClick={applySelection}
                className="btn btn-primary ctl"
              >
                Apply
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          View
          <div className="seg ctl">
            {(["segmented", "combined"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`capitalize ${view === v ? "on" : ""}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <FormatPicker value={format} onChange={setFormat} />
          <button
            className="btn ctl"
            onClick={doExport}
            disabled={exporting}
          >
            {exporting ? "Preparing..." : "Export"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
        <Stat
          label="Total hours"
          value={fmtHours(computed.totalHours)}
          title="Click for a breakdown by agent and project"
          onClick={() => setModal("total")}
        />
        <Stat
          label="Distinct days worked"
          value={String(computed.daysWorked)}
          title="Click to see each day"
          onClick={() => setModal("days")}
        />
        <Stat
          label="Avg hours / day worked"
          value={fmtHours(computed.avgPerDay)}
          title="Click to see how this is calculated"
          onClick={() => setModal("avg")}
        />
        <Stat
          label="Projects touched"
          value={String(computed.projectsTouched)}
          title="Click to see the projects"
          onClick={() => setModal("projects")}
        />
      </div>

      {modal && (
        <StatModal
          kind={modal}
          from={from}
          to={to}
          total={computed.totalHours}
          avg={computed.avgPerDay}
          detail={detail}
          onClose={() => setModal(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        <div className="card p-4">
          <h3 className="text-[13.5px] font-semibold mb-3">Hours by project</h3>
          {computed.byProjData.length ? (
            <BarChartH data={computed.byProjData} fmt={fmtHours} />
          ) : (
            <p className="text-[12.5px] text-[#77756f]">No data.</p>
          )}
        </div>
        <div className="card p-4">
          <h3 className="text-[13.5px] font-semibold mb-3">Per-person hours (utilization)</h3>
          {computed.byPersonData.length ? (
            <BarChartH data={computed.byPersonData} fmt={fmtHours} />
          ) : (
            <p className="text-[12.5px] text-[#77756f]">No data.</p>
          )}
        </div>
      </div>

      <div className="card p-4 mb-5">
        <h3 className="text-[13.5px] font-semibold mb-3">Hours by person × project</h3>
        {computed.persons.length && computed.projs.length ? (
          <div className="overflow-x-auto card">
            <table className="w-full text-[12.5px] border-collapse">
              <thead className="bg-[#f6f5f1]">
                <tr>
                  <th className="text-left px-3 py-2 text-[11px] uppercase tracking-wide text-[#52514e] font-semibold border-b border-[#e7e6df]">
                    Agent
                  </th>
                  {computed.projs.map((p) => (
                    <th
                      key={p.id}
                      className="text-right px-2.5 py-1.5 text-[11px] uppercase tracking-wide text-[#77756f] border-b border-[#d8d6ce]"
                    >
                      {p.name}
                    </th>
                  ))}
                  <th className="text-right px-3 py-2 text-[11px] uppercase tracking-wide text-[#52514e] font-semibold border-b border-[#e7e6df]">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {computed.persons.map((u) => {
                  let rowTotal = 0;
                  return (
                    <tr key={u.id} className="border-b border-[#e7e6df]">
                      <td className="px-2.5 py-1.5">{u.name}</td>
                      {computed.projs.map((p) => {
                        const v = computed.pivot.get(`${u.id}|${p.id}`) ?? 0;
                        rowTotal += v;
                        return (
                          <td key={p.id} className="px-2.5 py-1.5 text-right tabular-nums">
                            {v ? fmtHours(v) : "–"}
                          </td>
                        );
                      })}
                      <td className="px-2.5 py-1.5 text-right tabular-nums font-semibold">{fmtHours(rowTotal)}</td>
                    </tr>
                  );
                })}
                <tr className="bg-[#f6f5f1]">
                  <td className="px-2.5 py-1.5 font-semibold">Total</td>
                  {computed.projs.map((p) => {
                    let colTotal = 0;
                    computed.persons.forEach((u) => (colTotal += computed.pivot.get(`${u.id}|${p.id}`) ?? 0));
                    return (
                      <td key={p.id} className="px-2.5 py-1.5 text-right tabular-nums font-semibold">
                        {fmtHours(colTotal)}
                      </td>
                    );
                  })}
                  <td className="px-2.5 py-1.5 text-right tabular-nums font-semibold">
                    {fmtHours(computed.totalHours)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[12.5px] text-[#77756f]">No entries in this range.</p>
        )}
      </div>

      <div className="card p-4 mb-5">
        <h3 className="text-[13.5px] font-semibold mb-3">
          Hours by project over time <span className="font-normal text-[#77756f]">(by {computed.bucket})</span>
        </h3>
        {computed.trendSeries.length ? (
          <>
            <LineChartMulti series={computed.trendSeries} labels={computed.bucketLabels} />
            <ChartLegend items={computed.trendSeries.map((s) => ({ name: s.name, color: s.color }))} />
          </>
        ) : (
          <p className="text-[12.5px] text-[#77756f]">No data.</p>
        )}
      </div>

      <h3 className="eyebrow mb-2 mt-6">Automatic monthly breakdown</h3>
      {computed.monthly.length ? (
        computed.monthly.map((m) => (
          <div key={m.month} className="card p-4 mb-2.5">
            <div className="flex justify-between items-baseline">
              <h4 className="text-[13.5px] font-semibold">{monthLabel(m.month)}</h4>
              <span className="tabular-nums font-semibold text-[13px]">{fmtHours(m.total)} h</span>
            </div>
            <ChartLegend items={m.entries.map((e) => ({ name: `${e.name} · ${fmtHours(e.hours)}h`, color: e.color }))} />
          </div>
        ))
      ) : (
        <p className="text-[12.5px] text-[#77756f]">No entries in range.</p>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  title,
  onClick,
}: {
  label: string;
  value: string;
  title?: string;
  onClick?: () => void;
}) {
  return (
    <div
      className={`card px-3.5 py-3 ${onClick ? "cursor-pointer hover:border-[#d8d6ce]" : ""}`}
      title={title}
      onClick={onClick}
    >
      <div className="eyebrow">{label}</div>
      <div className="text-[22px] font-semibold mt-1 tabular-nums tracking-tight">{value}</div>
    </div>
  );
}

type Row = { id: string; label: string; value: number };

function BreakdownTable({ heading, first, rows, total }: { heading: string; first: string; rows: Row[]; total: number }) {
  const th = "px-3 py-2 text-[11px] uppercase tracking-wide text-[#52514e] font-semibold";
  return (
    <>
      <h4 className="eyebrow mb-2">{heading}</h4>
      <div className="card overflow-hidden mb-4">
        <table className="w-full text-[12.5px] border-collapse">
          <thead className="bg-[#f6f5f1]">
            <tr>
              <th className={`text-left ${th}`}>{first}</th>
              <th className={`text-right ${th}`}>Hours</th>
              <th className={`text-right ${th}`}>%</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((r) => (
                <tr key={r.id} className="border-t border-[#e7e6df]">
                  <td className="px-3 py-1.5">{r.label}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{fmtHours(r.value)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-[#77756f]">
                    {total ? `${((r.value / total) * 100).toFixed(1)}%` : "0%"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="px-3 py-2 text-[#77756f]">
                  No data.
                </td>
              </tr>
            )}
            {rows.length > 0 && (
              <tr className="border-t border-[#e7e6df] bg-[#f6f5f1]">
                <td className="px-3 py-1.5 font-semibold">Total</td>
                <td className="px-3 py-1.5 text-right tabular-nums font-semibold">{fmtHours(total)}</td>
                <td />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function StatModal({
  kind,
  from,
  to,
  total,
  avg,
  detail,
  onClose,
}: {
  kind: "total" | "days" | "avg" | "projects";
  from: string;
  to: string;
  total: number;
  avg: number;
  detail: {
    byAgent: Row[];
    byProject: Row[];
    byDay: { date: string; value: number; agents: number }[];
  };
  onClose: () => void;
}) {
  const days = detail.byDay.length;
  const title =
    kind === "total"
      ? "Total hours"
      : kind === "days"
        ? "Distinct days worked"
        : kind === "avg"
          ? "Avg hours / day worked"
          : "Projects touched";
  const dayLabel = (d: string) => {
    const [y, m, dd] = d.split("-").map(Number);
    return new Date(y, m - 1, dd).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };
  const th = "px-3 py-2 text-[11px] uppercase tracking-wide text-[#52514e] font-semibold";
  return (
    <Modal
      title={title}
      subtitle={`${from} – ${to}`}
      onClose={onClose}
      maxWidth={520}
      footer={<ModalButton onClick={onClose}>Close</ModalButton>}
    >
      {kind === "total" && (
        <>
          <BreakdownTable heading="Hours per caller" first="Agent" rows={detail.byAgent} total={total} />
          <BreakdownTable heading="Hours per project" first="Project" rows={detail.byProject} total={total} />
        </>
      )}
      {kind === "projects" && (
        <BreakdownTable heading="Hours per project" first="Project" rows={detail.byProject} total={total} />
      )}
      {(kind === "days" || kind === "avg") && (
        <>
          {kind === "avg" && (
            <p className="mb-3 text-[13px] tabular-nums">
              {`Σ hours / days = ${fmtHours(total)} / ${days} = ${fmtHours(avg)}`}
            </p>
          )}
          <div className="card overflow-hidden mb-4">
            <table className="w-full text-[12.5px] border-collapse">
              <thead className="bg-[#f6f5f1]">
                <tr>
                  <th className={`text-left ${th}`}>Date</th>
                  <th className={`text-right ${th}`}>Agents</th>
                  <th className={`text-right ${th}`}>Hours</th>
                </tr>
              </thead>
              <tbody>
                {detail.byDay.length ? (
                  detail.byDay.map((d) => (
                    <tr key={d.date} className="border-t border-[#e7e6df]">
                      <td className="px-3 py-1.5">{dayLabel(d.date)}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-[#77756f]">{d.agents}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{fmtHours(d.value)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-[#77756f]">
                      No data.
                    </td>
                  </tr>
                )}
                {detail.byDay.length > 0 && (
                  <tr className="border-t border-[#e7e6df] bg-[#f6f5f1]">
                    <td className="px-3 py-1.5 font-semibold">Total</td>
                    <td />
                    <td className="px-3 py-1.5 text-right tabular-nums font-semibold">{fmtHours(total)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Modal>
  );
}
