"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setFeedbackReviewed } from "@/lib/actions/guide";

export type FeedbackRow = {
  id: string;
  created_at: string;
  agent: string;
  guide: string;
  itemId: string;
  num: string;
  title: string;
  helpful: boolean;
  comment: string | null;
  reviewed: boolean;
};

function ukWhen(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Europe/London",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AuditFeedback({ rows, showAll, error }: { rows: FeedbackRow[]; showAll: boolean; error?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [local, setLocal] = useState<Record<string, boolean>>({});

  function toggle(id: string, next: boolean) {
    setLocal((p) => ({ ...p, [id]: next }));
    start(async () => {
      try {
        await setFeedbackReviewed(id, next);
        router.refresh();
      } catch {
        setLocal((p) => ({ ...p, [id]: !next }));
      }
    });
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="page-sub">
          What agents and admins said on the &ldquo;Was this helpful?&rdquo; question at the end of each guide task.
        </p>
        <div className="seg ctl">
          <button
            onClick={() => router.push("/audit?view=feedback")}
            className={!showAll ? "on" : ""}
          >
            Not reviewed
          </button>
          <button
            onClick={() => router.push("/audit?view=feedback&show=all")}
            className={showAll ? "on" : ""}
          >
            All
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-md border border-[#f0c9a0] bg-[#fdf3e7] px-3 py-2 text-[13px] text-[#8a4b08]">{error}</p>
      ) : rows.length === 0 ? (
        <p className="card px-4 py-8 text-center text-[13px] text-[#77756f]">
          {showAll ? "No feedback yet." : "Nothing waiting for review."}
        </p>
      ) : (
        <div className="card max-h-[65vh] overflow-auto">
          <table className="w-full border-collapse text-[12.5px]">
            <thead className="sticky top-0 bg-[#f6f5f1]">
              <tr>
                {["When (UK)", "Who", "Guide", "Task", "Helpful", "Comment", "Reviewed"].map((h) => (
                  <th key={h} className="border-b border-[#e7e6df] px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[#52514e]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const reviewed = local[r.id] ?? r.reviewed;
                return (
                  <tr key={r.id} className="border-b border-[#efeee9] align-top">
                    <td className="whitespace-nowrap px-3 py-1.5 text-[#52514e]">{ukWhen(r.created_at)}</td>
                    <td className="px-3 py-1.5">{r.agent}</td>
                    <td className="px-3 py-1.5 capitalize">{r.guide}</td>
                    <td className="px-3 py-1.5">
                      <a href={`/help#${r.itemId}`} className="text-[#2a78d6] hover:underline">
                        {r.num && <span className="mr-1 font-semibold text-[#77756f]">{r.num}</span>}
                        {r.title}
                      </a>
                    </td>
                    <td className="px-3 py-1.5">
                      <span className={r.helpful ? "font-semibold text-[#1d7a45]" : "font-semibold text-[#b3261e]"}>
                        {r.helpful ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="max-w-[320px] px-3 py-1.5 text-[#2c2b28]">{r.comment ?? <span className="text-[#d8d6ce]">-</span>}</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="checkbox"
                        checked={reviewed}
                        disabled={pending}
                        onChange={(e) => toggle(r.id, e.target.checked)}
                        aria-label="Mark as reviewed"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
