"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/types";
import NavLinks from "./NavLinks";

// Below the md breakpoint the side menu becomes a slide-over drawer opened from
// a menu button in the header.
export default function MobileNav({ role, version }: { role: Role; version: string }) {
  // The drawer is "open for" the page it was opened on, so it closes by itself
  // as soon as the page changes.
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = useCallback((v: boolean) => setOpenAt(v ? pathname : null), [pathname]);

  // Escape closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <div className="md:hidden no-print">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-[#2c2b28] hover:bg-[#f1f0ec]"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-[150]" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-[#0b0b0b]/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="drawer-in absolute inset-y-0 left-0 flex w-[272px] max-w-[85vw] flex-col bg-[#fcfcfb] shadow-[0_12px_32px_rgba(11,11,11,0.2)]">
            <div className="flex items-center justify-between border-b border-[#e7e6df] px-4 py-3">
              <span className="text-[15px] font-semibold tracking-tight">GSA Timesheet</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-[#6b6963] hover:bg-[#f1f0ec]"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <NavLinks role={role} version={version} onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
