"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
    </svg>
  );
}

// ‹ December 2026 › - the centre button opens the browser's month picker.
export default function MonthNav({
  month,
  label,
  prev,
  next,
  current,
  basePath = "/summary",
}: {
  month: string; // YYYY-MM
  label: string;
  prev: string;
  next: string;
  current: string; // this month, YYYY-MM
  basePath?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const go = (m: string) => router.push(m === current ? basePath : `${basePath}?month=${m}`);

  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      <div className="joined relative" role="group" aria-label="Navigate">
        <button type="button" className="icon" aria-label="Previous" onClick={() => go(prev)}>
          <Chevron dir="left" />
        </button>
        <button
          type="button"
          className="min-w-[11rem] tabular-nums"
          title="Pick a month"
          onClick={() => {
            const el = inputRef.current;
            if (!el) return;
            try {
              el.showPicker();
            } catch {
              el.focus();
              el.click();
            }
          }}
        >
          {label}
        </button>
        <button type="button" className="icon" aria-label="Next" onClick={() => go(next)}>
          <Chevron dir="right" />
        </button>
        <input
          ref={inputRef}
          type="month"
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-9 right-9 opacity-0"
          value={month}
          onChange={(e) => {
            if (e.target.value) go(e.target.value);
          }}
        />
      </div>
      {month !== current && (
        <button type="button" className="btn btn-ghost ctl" onClick={() => go(current)}>
          This month
        </button>
      )}
    </div>
  );
}
