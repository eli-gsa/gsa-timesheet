"use client";

import { FORMAT_LABELS, type ExportFormat } from "@/lib/exportFormat";

// Excel / PDF / Both selector used by every export (the audit log is Excel only).
export default function FormatPicker({
  value,
  onChange,
  label = "Format",
}: {
  value: ExportFormat;
  onChange: (f: ExportFormat) => void;
  label?: string;
}) {
  return (
    <div className="flex items-center gap-2 text-[12px] text-[#52514e]">
      {label && <span>{label}</span>}
      <div className="seg ctl" role="radiogroup" aria-label={label}>
        {FORMAT_LABELS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="radio"
            aria-checked={value === f.key}
            onClick={() => onChange(f.key)}
            className={value === f.key ? "on" : ""}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
