"use client";

import EmptyState from "@/components/EmptyState";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Agent, AuditLogRow, Project } from "@/lib/types";
import { downloadBytes } from "@/lib/download";
import { XLSX_MIME } from "@/lib/xlsx";

export default function AuditClient({
  rows,
  total,
  page,
  pageSize,
  agents,
  projects,
  agentFilter,
  projectFilter,
}: {
  rows: AuditLogRow[];
  total: number;
  page: number;
  pageSize: number;
  agents: Agent[];
  projects: Project[];
  agentFilter: string;
  projectFilter: string;
}) {
  const router = useRouter();
  const agentById = useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const [expFrom, setExpFrom] = useState("");
  const [expTo, setExpTo] = useState("");
  const [exporting, setExporting] = useState(false);
  const [expError, setExpError] = useState<string | null>(null);

  // Exports every row matching the agent/project filters on screen, optionally
  // limited to a UK date range (not just the page being shown).
  async function exportXlsx() {
    setExporting(true);
    setExpError(null);
    try {
      const sp = new URLSearchParams({ agent: agentFilter, project: projectFilter });
      if (expFrom) sp.set("from", expFrom);
      if (expTo) sp.set("to", expTo);
      const res = await fetch(`/audit/export?${sp.toString()}`);
      if (!res.ok) {
        setExpError((await res.text()) || "Export failed");
        return;
      }
      const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "audit-log.xlsx";
      downloadBytes(new Uint8Array(await res.arrayBuffer()), name, XLSX_MIME);
    } catch {
      setExpError("Export failed");
    } finally {
      setExporting(false);
    }
  }

  function setParam(key: string, value: string) {
    const sp = new URLSearchParams({ agent: agentFilter, project: projectFilter, page: "0" });
    sp.set(key, value);
    router.push(`/audit?${sp.toString()}`);
  }
  function goPage(p: number) {
    const sp = new URLSearchParams({ agent: agentFilter, project: projectFilter, page: String(p) });
    router.push(`/audit?${sp.toString()}`);
  }

  return (
    <div>
      <p className="page-sub mb-3">
        Page {page + 1} of {pageCount} · {total} total
      </p>

      <div className="flex items-end gap-2.5 flex-wrap card p-3 mb-4">
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          Agent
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
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          Project
          <select
            defaultValue={projectFilter}
            className="input ctl"
            onChange={(e) => setParam("project", e.target.value)}
          >
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e] ml-auto">
          Export from
          <input type="date" value={expFrom} onChange={(e) => setExpFrom(e.target.value)} className="input ctl" />
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-[#52514e]">
          to
          <input type="date" value={expTo} onChange={(e) => setExpTo(e.target.value)} className="input ctl" />
        </label>
        <button
          onClick={exportXlsx}
          disabled={exporting}
          className="btn ctl"
        >
          {exporting ? "Preparing…" : "Export Excel"}
        </button>
      </div>
      {expError && <p className="-mt-2 mb-3 text-[12.5px] text-[#8a1f17]">{expError}</p>}

      <div className="card overflow-auto max-h-[65vh]">
        <table className="w-full text-[12.5px] border-collapse">
          <thead className="sticky top-0 bg-[#f6f5f1]">
            <tr>
              {["When", "Actor", "Agent", "Project", "Field", "Old value", "New value"].map((h) => (
                <th key={h} className="text-left px-3 py-1.5 text-[11px] uppercase tracking-wide text-[#6b6963] border-b border-[#d8d6ce]">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-[#e7e6df] hover:bg-[#f6f5f1]">
                <td className="px-3 py-1.5 whitespace-nowrap">{new Date(r.ts).toLocaleString()}</td>
                <td className="px-3 py-1.5">{r.actor_id ? agentById.get(r.actor_id)?.name ?? r.actor_id : "—"}</td>
                <td className="px-3 py-1.5">{r.agent_id ? agentById.get(r.agent_id)?.name ?? r.agent_id : "—"}</td>
                <td className="px-3 py-1.5">{r.project_id ? projectById.get(r.project_id)?.name ?? r.project_id : "—"}</td>
                <td className="px-3 py-1.5">{r.field}</td>
                <td className="px-3 py-1.5 text-[#6b6963]">{r.old_value ?? ""}</td>
                <td className="px-3 py-1.5">{r.new_value ?? ""}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <EmptyState bare title="No audit entries." hint="Changes made in the app will appear here." />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="joined mt-3" role="group" aria-label="Pages">
        <button type="button" disabled={page <= 0} onClick={() => goPage(page - 1)}>
          ← Prev
        </button>
        <button type="button" disabled={page >= pageCount - 1} onClick={() => goPage(page + 1)}>
          Next →
        </button>
      </div>
    </div>
  );
}
