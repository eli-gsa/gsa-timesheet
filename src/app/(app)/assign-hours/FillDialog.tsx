"use client";

import { useState } from "react";

export type FillTarget = { w: string; a: string };

// Autofill: one value into every cell of the chosen scope (whole campaign, one
// agent across all weeks, or one week across all agents).
export default function FillDialog({
  title,
  kind,
  currency,
  targets,
  hasValue,
  onClose,
  onApply,
}: {
  title: string;
  kind: "hours" | "bonus";
  currency: string;
  targets: FillTarget[];
  hasValue: (w: string, a: string) => boolean;
  onClose: () => void;
  onApply: (chosen: FillTarget[], value: number | null) => void;
}) {
  const [text, setText] = useState("");
  const [onlyEmpty, setOnlyEmpty] = useState(true);

  const t = text.trim();
  const raw = t === "" ? null : Number(t);
  const max = kind === "hours" ? 999 : 999999;
  const valid = raw === null || (Number.isFinite(raw) && raw >= 0 && raw <= max);
  // Blank clears; for bonuses 0 also clears (0 = no bonus).
  const value = raw === null || (kind === "bonus" && raw === 0) ? null : raw;
  const clearing = value === null;
  const chosen = clearing ? targets.filter((x) => hasValue(x.w, x.a)) : onlyEmpty ? targets.filter((x) => !hasValue(x.w, x.a)) : targets;

  return (
    <div className="fixed inset-0 z-[100] bg-[#0b0b0b]/40 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm bg-white border border-[#e7e6df] rounded-2xl p-5 shadow-[0_12px_32px_rgba(11,11,11,0.16)]" onClick={(e) => e.stopPropagation()}>
        <h4 className="text-[16px] font-semibold tracking-tight mb-0.5">Autofill</h4>
        <p className="text-[12.5px] text-[#52514e] mb-3">{title}</p>

        <label className="block text-[12px] text-[#52514e] mb-2">
          {kind === "hours" ? "Hours" : `Bonus per lead (${currency})`}
          <input
            autoFocus
            value={text}
            inputMode="decimal"
            onChange={(e) => setText(e.target.value)}
            placeholder={kind === "hours" ? "e.g. 20" : "e.g. 5.00"}
            className="input mt-1 w-full"
          />
        </label>
        <p className="text-[11.5px] text-[#6b6963] mb-2">
          {kind === "hours" ? "Leave blank to clear the cells." : "Leave blank or 0 to clear (no bonus). Positive amounts only."}
        </p>
        <label className={`flex items-center gap-1.5 text-[12.5px] mb-3 ${clearing ? "opacity-40" : ""}`}>
          <input type="checkbox" disabled={clearing} checked={onlyEmpty} onChange={(e) => setOnlyEmpty(e.target.checked)} />
          Only fill empty cells (keep existing values)
        </label>

        {!valid && <p className="text-[12px] text-[#8a1f17] mb-2">Enter a number between 0 and {max}.</p>}
        <p className="text-[12px] text-[#52514e] mb-3">
          {clearing ? "Will clear" : "Will set"} <b>{chosen.length}</b> {chosen.length === 1 ? "cell" : "cells"}
          {targets.length !== chosen.length ? ` (of ${targets.length})` : ""}. <span>Unassigned agents are skipped.</span>
        </p>

        <div className="flex items-center gap-2 justify-end">
          <button onClick={onClose} className="btn">
            Cancel
          </button>
          <button
            disabled={!valid || chosen.length === 0 || chosen.length > 5000}
            onClick={() => onApply(chosen, value)}
            className="btn btn-primary"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
