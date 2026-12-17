"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Agent, GridView, HistoryProject, Lead, LeadType, Project, TimesheetEntry, TimesheetView } from "@/lib/types";
import { contrastText, fmtHours, slotRangeLabel, slotTime } from "@/lib/types";
import { assignSlots, clearSlots, getAgentRangeTotals } from "@/lib/actions/timesheet";
import { addLead, deleteLead, updateLead } from "@/lib/actions/leads";
import { updateAgentViewWindow, updateTimesheetView } from "@/lib/actions/agents";
import Modal, { ModalButton } from "@/components/Modal";
import HelpLink from "@/components/HelpLink";
import { useBusyTransition } from "@/components/BusyOverlay";
import { UK_ZONE, todayIn, zoneOffsetLabel } from "@/lib/timezones";

function daysInMonth(y: number, m: number) {
  return new Date(y, m, 0).getDate();
}
function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function addMonths(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}
function monthLabel(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}
function weekdayName(y: number, m: number, d: number) {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(y, m - 1, d).getDay()];
}
function dkey(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function addDaysStr(dateStr: string, n: number) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + n);
  return dkey(d);
}
// Monday of the week containing d (ISO-style week start).
function mondayOfDate(d: Date) {
  const day = d.getDay(); // 0 = Sun .. 6 = Sat
  const diff = day === 0 ? -6 : 1 - day;
  const r = new Date(d);
  r.setDate(r.getDate() + diff);
  return r;
}
// Monday of the current week on the given timezone's calendar (null = browser).
function mondayOfToday(tz: string | null) {
  return dkey(mondayOfDate(new Date(`${todayIn(tz)}T00:00:00`)));
}
function currentYmIn(tz: string | null) {
  return todayIn(tz).slice(0, 7);
}

function dayShort(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function weekLabel(weekStart: string) {
  const start = new Date(`${weekStart}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const startLabel = start.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const endLabel = end.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  return `${startLabel} – ${endLabel}`;
}

export default function TimesheetGrid({
  me,
  viewing,
  agents,
  view,
  month,
  weekStart,
  day,
  zone,
  zoneMode,
  agentZone,
  projects,
  historyProjects,
  entries,
  leads,
  leadTypes,
}: {
  me: Agent;
  viewing: Agent;
  agents: Agent[];
  view: GridView;
  month: string;
  weekStart: string;
  day: string;
  zone: string;
  zoneMode: "local" | "uk";
  agentZone: string;
  projects: Project[];
  historyProjects: HistoryProject[];
  entries: TimesheetEntry[];
  leads: Lead[];
  leadTypes: LeadType[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useBusyTransition();
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [assignOpen, setAssignOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [leadsProject, setLeadsProject] = useState<Project | null>(null);
  const [projectsModalOpen, setProjectsModalOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [windowEditorOpen, setWindowEditorOpen] = useState(false);
  const dayInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{ mode: "select" | "deselect" } | null>(null);

  const isAdminViewingOther = me.role === "admin" && viewing.id !== me.id;
  const canEdit = me.id === viewing.id || me.role === "admin";

  const [y, m] = month.split("-").map(Number);
  const startSlot = viewing.view_start_slot ?? 0;
  const endSlot = viewing.view_end_slot ?? 48;
  const slots = useMemo(() => {
    const arr: number[] = [];
    for (let s = startSlot; s < endSlot; s++) arr.push(s);
    return arr;
  }, [startSlot, endSlot]);

  // The visible rows: every day of the month, or just the 7 days of the
  // active week - either way they share the same slot columns above
  // (the agent's view window), so switching views never changes which
  // hours are shown, only which days.
  const days = useMemo(() => {
    if (view === "day") {
      const d = new Date(`${day}T00:00:00`);
      const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
      return [{ date: day, dayLabel: `${d.getDate()} ${wd}`, isWeekend: wd === "Sat" || wd === "Sun" }];
    }
    if (view === "week") {
      return Array.from({ length: 7 }, (_, i) => {
        const date = addDaysStr(weekStart, i);
        const d = new Date(`${date}T00:00:00`);
        const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
        return { date, dayLabel: `${d.getDate()} ${wd}`, isWeekend: wd === "Sat" || wd === "Sun" };
      });
    }
    const nDays = daysInMonth(y, m);
    return Array.from({ length: nDays }, (_, i) => {
      const day = i + 1;
      const date = `${month}-${pad2(day)}`;
      const wd = weekdayName(y, m, day);
      return { date, dayLabel: `${day} ${wd}`, isWeekend: wd === "Sat" || wd === "Sun" };
    });
  }, [view, day, weekStart, month, y, m]);

  const entryMap = useMemo(() => {
    const map = new Map<string, TimesheetEntry>();
    for (const e of entries) map.set(`${e.entry_date}|${e.slot}`, e);
    return map;
  }, [entries]);

  const projectById = useMemo(() => {
    const map = new Map<string, Project>();
    for (const p of projects) map.set(p.id, p);
    for (const p of historyProjects) map.set(p.id, p);
    return map;
  }, [projects, historyProjects]);

  // Projects the agent was unassigned from (or that were deactivated): their
  // logged hours stay visible but are read-only for the agent. Admins can still
  // correct them.
  const historyById = useMemo(() => new Map(historyProjects.map((p) => [p.id, p])), [historyProjects]);
  const lockHistory = me.role !== "admin";
  const isLockedCell = (date: string, slot: number) => {
    if (!lockHistory) return false;
    const e = entryMap.get(`${date}|${slot}`);
    return !!e && historyById.has(e.project_id);
  };

  // History projects that actually have time in the visible range (legend).
  const historyInRange = useMemo(() => {
    const seen = new Set(entries.map((e) => e.project_id));
    return historyProjects.filter((p) => seen.has(p.id));
  }, [entries, historyProjects]);

  const totalHours = entries.length * 0.5;

  // Day view's side table: half-hours per project for the one visible day
  // (entries only ever holds that day when view === "day").
  const dayByProject = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) counts.set(e.project_id, (counts.get(e.project_id) ?? 0) + 1);
    return counts;
  }, [entries]);

  // Leads are tracked per calendar month, not per week (there's no weekly
  // lead-tracking concept in the data model) - in Week view they're scoped
  // to the month containing the visible week's first day.
  const leadsPeriod = view === "day" ? day.slice(0, 7) : view === "week" ? weekStart.slice(0, 7) : month;

  // A fixed total width (not just per-column widths) keeps every slot
  // column at exactly 92px regardless of how many are visible - a wide
  // view window scrolls horizontally (the wrapper below already supports
  // that) instead of squeezing every column to fit.
  const dayColWidth = 128;
  const slotColWidth = 92;
  const tableWidth = dayColWidth + slots.length * slotColWidth;

  function pushParams(extra: {
    month?: string;
    week?: string;
    day?: string;
    view?: GridView;
    agent?: string;
    mode?: "local" | "uk";
  }) {
    const sp = new URLSearchParams();
    // Keep the current view across agent switches; navigation helpers pass
    // the view they want explicitly.
    sp.set("view", extra.view ?? view);
    sp.set("month", extra.month ?? month);
    sp.set("week", extra.week ?? weekStart);
    sp.set("day", extra.day ?? day);
    if (me.role === "admin") sp.set("agent", extra.agent ?? viewing.id);
    // Admins can flip the grid between the agent's clock and UK time.
    const m2 = extra.mode ?? zoneMode;
    if (me.role === "admin" && m2 === "uk") sp.set("tz", "uk");
    router.push(`/timesheet?${sp.toString()}`);
  }

  function navMonth(delta: number) {
    const next = delta === 0 ? currentYmIn(zone) : addMonths(month, delta);
    setSelection(new Set());
    pushParams({ month: next, view: "month" });
  }
  function navWeek(delta: number) {
    const next = delta === 0 ? mondayOfToday(zone) : addDaysStr(weekStart, delta * 7);
    setSelection(new Set());
    pushParams({ week: next, view: "week" });
  }
  function navDay(delta: number) {
    const next = delta === 0 ? todayIn(zone) : addDaysStr(day, delta);
    setSelection(new Set());
    pushParams({ day: next, view: "day" });
  }
  function switchView(next: GridView) {
    if (next === view) return;
    setSelection(new Set());
    pushParams({
      view: next,
      week: next === "week" ? mondayOfToday(zone) : undefined,
      day: next === "day" ? todayIn(zone) : undefined,
    });
    // The single-day view is a transient drill-down, not a default.
    if (next === "day") return;
    // Best-effort persistence so this agent's next visit opens straight into
    // whichever view they just picked - the view has already switched via
    // the navigation above regardless of whether this save succeeds.
    startTransition(async () => {
      try {
        await updateTimesheetView(viewing.id, next as TimesheetView);
      } catch {
        // ignore
      }
    });
  }

  function cellKey(date: string, slot: number) {
    return `${date}|${slot}`;
  }

  function toggleCell(date: string, slot: number, forceMode?: "select" | "deselect") {
    setSelection((prev) => {
      const next = new Set(prev);
      const key = cellKey(date, slot);
      const mode = forceMode ?? (next.has(key) ? "deselect" : "select");
      if (mode === "select") next.add(key);
      else next.delete(key);
      return next;
    });
  }

  function onCellMouseDown(date: string, slot: number) {
    if (!canEdit || isLockedCell(date, slot)) return;
    const key = cellKey(date, slot);
    const mode = selection.has(key) ? "deselect" : "select";
    dragRef.current = { mode };
    toggleCell(date, slot, mode);
  }
  function onCellMouseEnter(date: string, slot: number) {
    if (!canEdit || !dragRef.current || isLockedCell(date, slot)) return;
    toggleCell(date, slot, dragRef.current.mode);
  }
  function endDrag() {
    dragRef.current = null;
  }

  function selectedCells() {
    return Array.from(selection).map((k) => {
      const [date, slot] = k.split("|");
      return { date, slot: Number(slot) };
    });
  }

  function handleAssign(projectId: string) {
    const cells = selectedCells();
    startTransition(async () => {
      const res = await assignSlots(viewing.id, cells, projectId, zoneMode);
      setAssignOpen(false);
      if (!res.ok) {
        // Keep the selection so nothing is lost; the reason is shown above the grid.
        setNotice(res.error);
        return;
      }
      setNotice(null);
      setSelection(new Set());
      router.refresh();
    });
  }
  function handleClear() {
    const cells = selectedCells();
    startTransition(async () => {
      await clearSlots(viewing.id, cells, zoneMode);
      setSelection(new Set());
      router.refresh();
    });
  }

  function renderSlotCell(date: string, s: number, width: number, height: number) {
    const key = cellKey(date, s);
    const entry = entryMap.get(key);
    const project = entry ? projectById.get(entry.project_id) : undefined;
    const selected = selection.has(key);
    const past = entry ? historyById.get(entry.project_id) : undefined;
    const locked = lockHistory && !!past;
    const base = selected ? "color-mix(in srgb, #2a78d6 38%, white)" : project?.color ?? undefined;
    return (
      <td
        key={s}
        onMouseDown={() => onCellMouseDown(date, s)}
        onMouseEnter={() => onCellMouseEnter(date, s)}
        className={`border border-[#e7e6df] p-0 box-border ${
          locked ? "cursor-not-allowed" : canEdit ? "cursor-pointer" : "cursor-default"
        }`}
        style={{
          width,
          height,
          background: base,
          borderColor: project || selected ? "rgba(255,255,255,0.6)" : undefined,
          // Hatched = hours on a project the agent is no longer on.
          backgroundImage:
            past && !selected
              ? "repeating-linear-gradient(135deg, rgba(255,255,255,0.45) 0 4px, transparent 4px 8px)"
              : undefined,
        }}
        title={project ? (past ? `${project.name} (${past.reason}, read-only)` : project.name) : undefined}
      >
        {project && (
          <span
            className="block w-full h-full px-1.5 text-[9.5px] font-semibold tracking-wide overflow-hidden text-ellipsis whitespace-nowrap pointer-events-none"
            style={{ color: contrastText(project.color), lineHeight: `${height - 2}px` }}
          >
            {project.name}
          </span>
        )}
      </td>
    );
  }

  return (
    <div onMouseUp={endDrag} onMouseLeave={endDrag}>
      {notice && (
        <div
          role="alert"
          className="mb-3 flex items-start gap-3 rounded-md border border-[#e5b3ad] bg-[#fbeceb] px-3 py-2 text-[13px] text-[#8a1f17]"
        >
          <span className="mr-auto">{notice}</span>
          <button onClick={() => setNotice(null)} className="text-[12px] underline shrink-0">
            Dismiss
          </button>
        </div>
      )}
      {me.role === "admin" && (
        <div className="flex items-center gap-x-4 gap-y-2.5 mb-5 flex-wrap rounded-xl border border-[#e7e6df] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(11,11,11,0.04)]">
          <select
            className="input ctl min-w-[170px]"
            value={viewing.id}
            onChange={(e) => {
              setSelection(new Set());
              pushParams({ agent: e.target.value });
            }}
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2.5 flex-wrap text-[12.5px] text-[#52514e] sm:border-l sm:border-[#e7e6df] sm:pl-4">
            <span>
              Times shown in <strong>{zone.replace(/_/g, " ")}</strong> ({zoneOffsetLabel(zone)})
              {zone !== UK_ZONE && <span className="text-[#77756f]"> · saved as UK time</span>}
            </span>
            {me.role === "admin" && agentZone !== UK_ZONE && (
              <span className="seg seg-sm">
                {(["local", "uk"] as const).map((m2) => (
                  <button
                    key={m2}
                    type="button"
                    disabled={isPending}
                    className={zoneMode === m2 ? "on" : ""}
                    aria-pressed={zoneMode === m2}
                    onClick={() => {
                      if (m2 === zoneMode) return;
                      setSelection(new Set());
                      pushParams({ mode: m2 });
                    }}
                  >
                    {m2 === "uk" ? "UK time" : "Agent time"}
                  </button>
                ))}
              </span>
            )}
          </div>
        </div>
      )}
      <div className="mb-4">
        <div className="mb-3">
          <h2 className="page-title flex items-center gap-2">
            {isAdminViewingOther ? `${viewing.name}’s timesheet` : "My Timesheet"}
            <HelpLink to="log-hours" />
          </h2>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="seg ctl" role="group" aria-label="View">
            {(
              [
                ["month", "Month"],
                ["week", "Week"],
                ["day", "Day"],
              ] as const
            ).map(([v, label]) => (
              <button key={v} className={view === v ? "on" : ""} aria-pressed={view === v} onClick={() => switchView(v)}>
                {label}
              </button>
            ))}
          </div>
          <div className="joined relative" role="group" aria-label="Navigate">
            <button
              type="button"
              className="icon"
              aria-label="Previous"
              onClick={() => (view === "month" ? navMonth(-1) : view === "day" ? navDay(-1) : navWeek(-1))}
            >
              <Chevron dir="left" />
            </button>
            <button
              type="button"
              className={view === "day" ? "min-w-[11rem] tabular-nums" : view === "week" ? "min-w-[12rem] tabular-nums" : "min-w-[9.5rem] tabular-nums"}
              title={view === "month" ? "Go to this month" : view === "week" ? "Go to this week" : "Pick a date"}
              onClick={() => {
                if (view === "day") {
                  const el = dayInputRef.current;
                  if (!el) return;
                  try {
                    el.showPicker();
                  } catch {
                    el.focus();
                    el.click();
                  }
                  return;
                }
                if (view === "month") navMonth(0);
                else navWeek(0);
              }}
            >
              {view === "month" ? monthLabel(month) : view === "day" ? dayShort(day) : weekLabel(weekStart)}
            </button>
            <button
              type="button"
              className="icon"
              aria-label="Next"
              onClick={() => (view === "month" ? navMonth(1) : view === "day" ? navDay(1) : navWeek(1))}
            >
              <Chevron dir="right" />
            </button>
            {view === "day" && (
              <input
                ref={dayInputRef}
                type="date"
                tabIndex={-1}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-9 right-9 opacity-0"
                value={day}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setSelection(new Set());
                  pushParams({ day: e.target.value, view: "day" });
                }}
              />
            )}
          </div>
          <div className="ml-auto text-right leading-none" aria-live="polite">
            <div className="eyebrow">
              {view === "day" ? "Day total" : view === "week" ? "Week total" : "Month total"}
            </div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#1c1b19]">
              {fmtHours(totalHours)}
              <span className="ml-0.5 text-[13px] font-medium text-[#77756f]">h</span>
            </div>
          </div>
        </div>
      </div>


      <div className="flex items-center gap-1 mb-3 flex-wrap -ml-2">
        <button
          className="btn btn-sm btn-ghost"
          onClick={() => setProjectsModalOpen(true)}
          disabled={projects.length === 0}
        >
          <span>Projects</span>
          <span className="rounded-full bg-[#efeee9] px-1.5 text-[11px] font-semibold tabular-nums text-[#52514e]">{projects.length}</span>
        </button>
        <button
          className="btn btn-sm btn-ghost"
          onClick={() => setSummaryOpen(true)}
        >
          Project Summary
        </button>
        <button
          className="btn btn-sm btn-ghost"
          onClick={() => setLeadsProject(projects[0] ?? null)}
          disabled={projects.length === 0}
        >
          Leads
        </button>
        <div className="flex items-center gap-3.5 flex-wrap text-[12px] text-[#52514e] sm:ml-2">
          {historyInRange.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5 text-[#77756f]">
              <span
                className="w-2 h-2 rounded-sm"
                style={{
                  background: p.color,
                  backgroundImage: "repeating-linear-gradient(135deg, rgba(255,255,255,0.45) 0 2px, transparent 2px 4px)",
                }}
              />
              {p.name} <em className="not-italic text-[10.5px] uppercase tracking-wide">({p.reason})</em>
            </span>
          ))}
        </div>
      </div>

      {view === "day" ? (
        <div className="flex items-start gap-4 flex-wrap">
          <div className="card overflow-auto max-h-[70vh]">
            <table
              className="border-separate border-spacing-0 text-[12px] select-none"
              style={{ tableLayout: "fixed", width: 128 + 300 }}
            >
              <thead>
                <tr>
                  <th className="sticky top-0 z-10 bg-[#f6f5f1] text-left px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#52514e] border-b border-r border-[#d8d6ce]" style={{ width: 128 }}>
                    Time
                    {canEdit && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm !flex w-fit !h-auto !items-start !justify-start !px-1.5 !py-1 mt-1 -ml-1.5 text-left !text-[11.5px] normal-case tracking-normal !font-normal"
                      title="View window"
                      onClick={() => setWindowEditorOpen(true)}
                    >
                      <ClockIcon />
                      <span className="flex flex-col leading-tight">
                        <span>View window</span>
                        <span className="tabular-nums text-[#77756f]">
                          {slotTime(startSlot)}–{slotTime(endSlot)}
                        </span>
                      </span>
                    </button>
                    )}
                  </th>
                  <th className="sticky top-0 z-10 bg-[#f6f5f1] text-left px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#52514e] border-b border-[#d8d6ce]" style={{ width: 300 }}>
                    {days[0].dayLabel}
                  </th>
                </tr>
              </thead>
              <tbody>
                {slots.map((s) => (
                  <tr key={s}>
                    <td className="px-3 h-[26px] border-r border-[#d8d6ce] bg-[#fcfcfb] text-[#52514e] tabular-nums whitespace-nowrap">
                      {slotTime(s)}
                    </td>
                    {renderSlotCell(days[0].date, s, 300, 26)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border border-[#e7e6df] rounded-lg overflow-hidden min-w-[260px]">
            <table className="w-full text-[12.5px] border-collapse">
              <thead className="bg-[#f3f2ee]">
                <tr>
                  <th className="text-left px-2.5 py-1.5 text-[11px] uppercase text-[#77756f]">Project</th>
                  <th className="text-right px-2.5 py-1.5 text-[11px] uppercase text-[#77756f]">Hours</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => {
                  const hh = dayByProject.get(p.id) ?? 0;
                  return (
                    <tr key={p.id} className={`border-t border-[#e7e6df] ${hh === 0 ? "text-[#77756f]" : ""}`}>
                      <td className="px-2.5 py-1">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: p.color }} />
                          {p.name}
                        </span>
                      </td>
                      <td className="px-2.5 py-1 text-right tabular-nums">{fmtHours(hh * 0.5)}</td>
                    </tr>
                  );
                })}
                {historyInRange.map((p) => (
                  <tr key={p.id} className="border-t border-[#e7e6df] text-[#77756f]">
                    <td className="px-2.5 py-1">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: p.color }} />
                        {p.name}
                        <em className="not-italic text-[10.5px] uppercase tracking-wide">({p.reason})</em>
                      </span>
                    </td>
                    <td className="px-2.5 py-1 text-right tabular-nums">{fmtHours((dayByProject.get(p.id) ?? 0) * 0.5)}</td>
                  </tr>
                ))}
                <tr className="border-t border-[#e7e6df] bg-[#f3f2ee]">
                  <td className="px-2.5 py-1 font-semibold">Day total</td>
                  <td className="px-2.5 py-1 text-right tabular-nums font-semibold">{fmtHours(totalHours)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
      <div className="card overflow-auto max-h-[70vh]">
        <table
          className="border-separate border-spacing-0 text-[11.5px] select-none"
          style={{ tableLayout: "fixed", width: tableWidth }}
        >
          <thead>
            <tr>
              <th
                className="sticky top-0 left-0 z-20 bg-[#f6f5f1] text-left px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#52514e] border-b border-r border-[#d8d6ce]"
                style={{ width: dayColWidth }}
              >
                Day
                {canEdit && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !flex w-fit !h-auto !items-start !justify-start !px-1.5 !py-1 mt-1 -ml-1.5 text-left !text-[11.5px] normal-case tracking-normal !font-normal"
                  title="View window"
                  onClick={() => setWindowEditorOpen(true)}
                >
                  <ClockIcon />
                  <span className="flex flex-col leading-tight">
                    <span>View window</span>
                    <span className="tabular-nums text-[#77756f]">
                      {slotTime(startSlot)}–{slotTime(endSlot)}
                    </span>
                  </span>
                </button>
              )}
              </th>
              {slots.map((s) => (
                <th
                  key={s}
                  className="sticky top-0 z-10 bg-[#f6f5f1] text-[9.5px] font-normal text-[#77756f] text-center px-0 py-1.5 border-b border-r border-[#e7e6df] tabular-nums"
                  style={{ width: slotColWidth }}
                >
                  {slotRangeLabel(s)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map(({ date, dayLabel, isWeekend }) => (
              <tr key={date} className={isWeekend ? "bg-[#f3f2ee]" : ""}>
                <td
                  className={`sticky left-0 z-10 px-3 whitespace-nowrap border-r border-[#d8d6ce] h-[22px] text-[12px] ${
                    isWeekend ? "bg-[#f3f2ee] text-[#77756f]" : "bg-[#fcfcfb] text-[#52514e]"
                  }`}
                  style={{ width: dayColWidth }}
                >
                  {dayLabel}
                </td>
                {slots.map((s) => renderSlotCell(date, s, slotColWidth, 22))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {/* Fixed/floating rather than inserted above the table, so selecting a
          cell never shifts the grid underneath it (that shift was the
          "screen jumps when I click a cell" bug - this bar used to be a
          block in normal document flow that appeared the instant you had a
          selection, pushing the whole table down by its own height). */}
      {selection.size > 0 && canEdit && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 flex-wrap bg-white border border-[#d8d6ce] rounded-xl px-3.5 py-2.5 shadow-[0_12px_32px_rgba(11,11,11,0.18)] text-[12.5px]">
          <span className="font-semibold tabular-nums text-[#1f5ea3]">{selection.size} selected</span>
          <div className="relative">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setAssignOpen((v) => !v)}
              disabled={isPending}
            >
              Assign project ▾
            </button>
            {assignOpen && (
              <div className="absolute z-10 bottom-full mb-2 bg-white border border-[#e7e6df] rounded-xl p-1.5 min-w-[210px] shadow-[0_12px_32px_rgba(11,11,11,0.16)]">
                {projects.length === 0 && (
                  <p className="text-[12px] text-[#77756f] px-2 py-1.5">
                    No projects assigned to this agent yet.
                  </p>
                )}
                {projects.map((p) => (
                  <button
                    key={p.id}
                    className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-md hover:bg-[#f3f2ee] text-[13px]"
                    onClick={() => handleAssign(p.id)}
                  >
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: p.color }} />
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            className="btn btn-sm"
            onClick={handleClear}
            disabled={isPending}
          >
            Clear
          </button>
          <button
            className="text-[12.5px] text-[#52514e] underline"
            onClick={() => setSelection(new Set())}
          >
            Cancel
          </button>
        </div>
      )}

      {leadsProject && (
        <LeadsModal
          agentId={viewing.id}
          month={leadsPeriod}
          project={leadsProject}
          projects={projects}
          leads={leads}
          leadTypes={leadTypes}
          canEdit={canEdit}
          isAdmin={me.role === "admin"}
          onProjectChange={setLeadsProject}
          onClose={() => setLeadsProject(null)}
        />
      )}

      {projectsModalOpen && (
        <ProjectsModal
          agentName={viewing.name}
          projects={projects}
          isAdmin={me.role === "admin"}
          onClose={() => setProjectsModalOpen(false)}
        />
      )}

      {summaryOpen && (
        <ProjectSummaryModal
          agentId={viewing.id}
          agentName={viewing.name}
          timezone={zone}
          zoneMode={zoneMode}
          view={view === "day" ? "month" : view}
          initialMonth={view === "day" ? day.slice(0, 7) : month}
          initialWeekStart={weekStart}
          projects={projects}
          historyProjects={historyProjects}
          onClose={() => setSummaryOpen(false)}
        />
      )}

      {windowEditorOpen && (
        <WindowEditorModal
          agentId={viewing.id}
          startSlot={startSlot}
          endSlot={endSlot}
          onClose={() => setWindowEditorOpen(false)}
          onSaved={() => {
            setWindowEditorOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function ProjectsModal({
  agentName,
  projects,
  isAdmin,
  onClose,
}: {
  agentName: string;
  projects: Project[];
  isAdmin: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  return (
    <Modal
      title={`Projects: ${agentName}`}
      onClose={onClose}
      footer={<ModalButton onClick={onClose}>Close</ModalButton>}
    >
      <div className="max-h-[280px] overflow-y-auto border border-[#e7e6df] rounded-lg p-1">
        {projects.length ? (
          projects.map((p) => (
            <div key={p.id} className="flex items-center gap-2 px-2 py-1.5 text-[12.5px]">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: p.color }} />
              {isAdmin ? (
                <button
                  className="text-[#2a78d6] hover:underline"
                  onClick={() => {
                    onClose();
                    router.push(`/projects?highlight=${p.id}`);
                  }}
                >
                  {p.name}
                </button>
              ) : (
                <span>{p.name}</span>
              )}
            </div>
          ))
        ) : (
          <p className="text-[12.5px] text-[#77756f] px-2 py-2">No projects assigned yet.</p>
        )}
      </div>
    </Modal>
  );
}

function ProjectSummaryModal({
  agentId,
  agentName,
  timezone,
  zoneMode,
  view,
  initialMonth,
  initialWeekStart,
  projects,
  historyProjects,
  onClose,
}: {
  agentId: string;
  agentName: string;
  timezone: string | null;
  zoneMode: "local" | "uk";
  view: TimesheetView;
  initialMonth: string;
  initialWeekStart: string;
  projects: Project[];
  historyProjects: HistoryProject[];
  onClose: () => void;
}) {
  const [anchor, setAnchor] = useState(view === "week" ? initialWeekStart : initialMonth);
  const [totals, setTotals] = useState<Record<string, number> | null>(null);
  const [standardDayHours, setStandardDayHours] = useState(7);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPending, startTransition] = useBusyTransition();

  // Navigates by the same granularity the grid was in when this modal was
  // opened - week-at-a-time if you had Week view open, month-at-a-time
  // otherwise.
  function rangeOf(a: string) {
    if (view === "week") {
      return { start: a, end: addDaysStr(a, 6), label: weekLabel(a) };
    }
    const [yy, mm] = a.split("-").map(Number);
    const end = `${a}-${pad2(new Date(yy, mm, 0).getDate())}`;
    return { start: `${a}-01`, end, label: monthLabel(a) };
  }

  function load(a: string) {
    const { start, end } = rangeOf(a);
    startTransition(async () => {
      try {
        const res = await getAgentRangeTotals(agentId, start, end, zoneMode);
        setTotals(res.totals);
        setStandardDayHours(res.standardDayHours);
        setLoadError(null);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Failed to load project summary.");
      }
    });
  }
  // Load once, on mount. A render-phase call here (e.g. via useMemo) would
  // kick off the fetch before the component has committed; useEffect is the
  // correct place for a mount-time side effect.
  useEffect(() => {
    load(anchor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function nav(delta: number) {
    const next =
      view === "week"
        ? delta === 0
          ? mondayOfToday(timezone)
          : addDaysStr(anchor, delta * 7)
        : delta === 0
        ? currentYmIn(timezone)
        : addMonths(anchor, delta);
    setAnchor(next);
    load(next);
  }
  const { label } = rangeOf(anchor);
  const toRow = (p: Project, reason?: string) => {
    const hh = totals?.[p.id] ?? 0;
    const hrs = hh * 0.5;
    return { project: p, hh, hrs, days: hrs / standardDayHours, reason };
  };
  // Assigned projects always get a row; projects the agent was unassigned
  // from only appear for periods they actually logged time on them.
  const rows = [
    ...projects.map((p) => toRow(p)),
    ...historyProjects.map((p) => toRow(p, p.reason)).filter((r) => r.hh > 0),
  ];
  const totHH = rows.reduce((a, r) => a + r.hh, 0);

  return (
    <Modal
      title={`Project Summary: ${agentName}`}
      onClose={onClose}
      maxWidth={560}
      footer={<ModalButton onClick={onClose}>Close</ModalButton>}
    >
      <div className="flex items-center gap-2 mb-3">
        <button className="btn btn-sm" onClick={() => nav(-1)}>
          ←
        </button>
        <strong className="min-w-[160px] text-center inline-block text-[13px]">{label}</strong>
        <button className="btn btn-sm" onClick={() => nav(1)}>
          →
        </button>
        <button className="btn btn-sm text-[#77756f]" onClick={() => nav(0)}>
          {view === "week" ? "This week" : "Today"}
        </button>
      </div>
      {loadError ? (
        <p className="text-[12.5px] text-[#d03b3b]">{loadError}</p>
      ) : isPending && !totals ? (
        <p className="text-[12.5px] text-[#77756f]">Loading…</p>
      ) : (
        <div className="border border-[#e7e6df] rounded-lg overflow-hidden">
          <table className="w-full text-[12.5px] border-collapse">
            <thead className="bg-[#f3f2ee]">
              <tr>
                <th className="text-left px-2.5 py-1.5 text-[11px] uppercase text-[#77756f]">Project</th>
                <th className="text-right px-2.5 py-1.5 text-[11px] uppercase text-[#77756f]">1/2 hrs</th>
                <th className="text-right px-2.5 py-1.5 text-[11px] uppercase text-[#77756f]">Hours</th>
                <th className="text-right px-2.5 py-1.5 text-[11px] uppercase text-[#77756f]">
                  Days (÷{standardDayHours}h)
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.project.id} className={`border-t border-[#e7e6df] ${r.reason ? "text-[#77756f]" : ""}`}>
                  <td className="px-2.5 py-1">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: r.project.color }} />
                      {r.project.name}
                      {r.reason && (
                        <em className="not-italic text-[10.5px] uppercase tracking-wide">({r.reason})</em>
                      )}
                    </span>
                  </td>
                  <td className="px-2.5 py-1 text-right tabular-nums">{r.hh}</td>
                  <td className="px-2.5 py-1 text-right tabular-nums">{fmtHours(r.hrs)}</td>
                  <td className="px-2.5 py-1 text-right tabular-nums">{fmtHours(r.days)}</td>
                </tr>
              ))}
              <tr className="border-t border-[#e7e6df] bg-[#f3f2ee]">
                <td className="px-2.5 py-1 font-semibold">Total</td>
                <td className="px-2.5 py-1 text-right tabular-nums font-semibold">{totHH}</td>
                <td className="px-2.5 py-1 text-right tabular-nums font-semibold">{fmtHours(totHH * 0.5)}</td>
                <td className="px-2.5 py-1 text-right tabular-nums font-semibold">
                  {fmtHours((totHH * 0.5) / standardDayHours)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

function WindowEditorModal({
  agentId,
  startSlot,
  endSlot,
  onClose,
  onSaved,
}: {
  agentId: string;
  startSlot: number;
  endSlot: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [start, setStart] = useState(startSlot);
  const [end, setEnd] = useState(endSlot);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useBusyTransition();

  function slotOptions() {
    const opts: { value: number; label: string }[] = [];
    for (let s = 0; s <= 48; s++) opts.push({ value: s, label: s === 48 ? "24:00" : slotTime(s) });
    return opts;
  }
  const options = slotOptions();

  function save() {
    if (end <= start) {
      setError("End time must be after start time.");
      return;
    }
    setError(null);
    startTransition(async () => {
      await updateAgentViewWindow(agentId, start, end);
      onSaved();
    });
  }

  return (
    <Modal
      title="Edit hours shown"
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton
            variant="subtle"
            onClick={() => {
              setStart(0);
              setEnd(48);
            }}
          >
            Show full 24 hours
          </ModalButton>
          <ModalButton variant="primary" onClick={save} disabled={isPending}>
            Save
          </ModalButton>
        </>
      }
    >
      <div className="flex items-end gap-3 flex-wrap">
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          Show from
          <select
            className="input input-sm"
            value={start}
            onChange={(e) => setStart(Number(e.target.value))}
          >
            {options
              .filter((o) => o.value < 48)
              .map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          Show until
          <select
            className="input input-sm"
            value={end}
            onChange={(e) => setEnd(Number(e.target.value))}
          >
            {options
              .filter((o) => o.value > 0)
              .map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
          </select>
        </label>
      </div>
      {error && <p className="text-[12px] text-[#d03b3b] mt-2">{error}</p>}
    </Modal>
  );
}

function LeadsModal({
  agentId,
  month,
  project,
  projects,
  leads,
  leadTypes,
  canEdit,
  isAdmin,
  onProjectChange,
  onClose,
}: {
  agentId: string;
  month: string;
  project: Project;
  projects: Project[];
  leads: Lead[];
  leadTypes: LeadType[];
  canEdit: boolean;
  isAdmin: boolean;
  onProjectChange: (p: Project) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useBusyTransition();
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState(leadTypes[0]?.name ?? "");
  // New leads are dated today (UK) when that is inside the month being viewed,
  // else the nearest day of that month. The agent can change it; it always stays
  // within the month (the database enforces this too).
  const first = `${month}-01`;
  const last = `${month}-${String(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()).padStart(2, "0")}`;
  const todayUk = todayIn(UK_ZONE);
  const [newDate, setNewDate] = useState(todayUk < first ? first : todayUk > last ? last : todayUk);
  const projectLeads = leads.filter((l) => l.project_id === project.id);

  function handleAdd() {
    if (!newName.trim()) return;
    startTransition(async () => {
      await addLead(agentId, project.id, month, newName.trim(), newType, newDate);
      setNewName("");
      router.refresh();
    });
  }
  function handleUpdate(leadId: string, name: string, type: string, date?: string) {
    startTransition(async () => {
      await updateLead(leadId, name, type, date);
      router.refresh();
    });
  }
  function handleDelete(leadId: string) {
    startTransition(async () => {
      await deleteLead(leadId);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 bg-black/35 flex items-start justify-center z-50 pt-16 px-4" onClick={onClose}>
      <div
        className="relative bg-[#fcfcfb] border border-[#d8d6ce] rounded-xl p-4.5 max-w-[560px] w-full max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="absolute top-2.5 right-2.5 w-7 h-7 text-[#77756f]" onClick={onClose}>
          ×
        </button>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: project.color }} />
          <select
            className="input input-sm"
            value={project.id}
            onChange={(e) => {
              const p = projects.find((x) => x.id === e.target.value);
              if (p) onProjectChange(p);
            }}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span className="text-[12px] text-[#77756f]">leads</span>
        </div>

        <div className="flex flex-col gap-1 mb-3">
          {projectLeads.length === 0 && (
            <p className="text-[12.5px] text-[#77756f]">No leads logged for this project this month yet.</p>
          )}
          {projectLeads.map((l) => (
            <div key={l.id} className="flex items-center gap-1.5 border border-[#e7e6df] rounded-md px-2 py-1">
              <input
                className="flex-1 border-none bg-transparent text-[13px] focus:outline-none"
                defaultValue={l.name}
                disabled={!canEdit}
                onBlur={(e) => e.target.value !== l.name && handleUpdate(l.id, e.target.value, l.type)}
              />
              <input
                type="date"
                className="border-none bg-transparent text-[12px] text-[#77756f] w-[112px]"
                defaultValue={l.lead_date ?? ""}
                min={isAdmin ? undefined : first}
                max={isAdmin ? undefined : last}
                disabled={!canEdit}
                title={
                  isAdmin
                    ? "Date the lead was logged. As an admin you can pick any date; the lead moves to that date's month."
                    : "Date the lead was logged"
                }
                onBlur={(e) =>
                  e.target.value && e.target.value !== l.lead_date && handleUpdate(l.id, l.name, l.type, e.target.value)
                }
              />
              <select
                className="border-none bg-transparent text-[12px] text-[#77756f]"
                defaultValue={l.type}
                disabled={!canEdit}
                onChange={(e) => handleUpdate(l.id, l.name, e.target.value)}
              >
                {leadTypes.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
              {canEdit && (
                <button className="text-[#d03b3b] text-[12px] px-1" onClick={() => handleDelete(l.id)}>
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        {canEdit && (
          <div className="flex gap-1.5 flex-wrap items-end border-t border-[#e7e6df] pt-3">
            <label className="flex flex-col gap-1 text-[12px] text-[#52514e] flex-1 min-w-[140px]">
              Name
              <input
                className="input input-sm"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Lead name"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
              Type
              <select
                className="input input-sm"
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
              >
                {leadTypes.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
              Date
              <input
                type="date"
                className="input input-sm"
                value={newDate}
                min={first}
                max={last}
                onChange={(e) => e.target.value && setNewDate(e.target.value)}
              />
            </label>
            <button
              className="btn btn-primary"
              onClick={handleAdd}
              disabled={isPending}
            >
              Add
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.8V8l2.2 1.4" />
    </svg>
  );
}
