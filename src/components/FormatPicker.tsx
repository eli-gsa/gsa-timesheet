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
      <div className="inline-flex rounded-md border border-[#c3c2b7] bg-white p-0.5 text-[12.5px]" role="radiogroup" aria-label={label}>
        {FORMAT_LABELS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="radio"
            aria-checked={value === f.key}
            onClick={() => onChange(f.key)}
            className={`rounded px-2.5 py-1 ${value === f.key ? "bg-[#2a78d6] text-white font-semibold" : "text-[#52514e] hover:bg-[#f3f2ee]"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
