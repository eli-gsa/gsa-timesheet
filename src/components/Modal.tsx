"use client";

import { useEffect, useId, useRef } from "react";

// Shared dialog shell used by every modal in the app (stat tile zooms, chart
// zooms, agent/project list popups, delete confirmations, etc). Mirrors the
// prototype's uiDialog(): a dimmed overlay, a boxed panel with a close X,
// click-outside-to-close, and Escape-to-close.
const STACK: object[] = [];

export default function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidth = 480,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: number;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Parents pass a fresh onClose every render; keep the latest in a ref so the
  // effect below runs once per open (not on every keystroke).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // Escape closes only the top-most dialog; Tab stays inside it; focus goes
  // into the dialog on open and returns to where it was on close.
  useEffect(() => {
    const token = {};
    STACK.push(token);
    const prev = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus();

    function focusables() {
      return panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null)
        : [];
    }
    function onKey(e: KeyboardEvent) {
      if (STACK[STACK.length - 1] !== token) return;
      if (e.key === "Escape") {
        closeRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const els = focusables();
      if (!els.length) {
        e.preventDefault();
        return;
      }
      const first = els[0];
      const last = els[els.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const i = STACK.indexOf(token);
      if (i >= 0) STACK.splice(i, 1);
      prev?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 bg-[#0b0b0b]/40 backdrop-blur-[2px] flex items-start justify-center z-50 pt-16 px-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="modal-in relative bg-white border border-[#e7e6df] rounded-2xl p-5 w-full my-auto shadow-[0_12px_32px_rgba(11,11,11,0.16)] outline-none"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full text-lg leading-none text-[#6b6963] transition-colors hover:bg-[#f1f0ec] hover:text-[#0b0b0b]"
          onClick={onClose}
          aria-label="Close"
        >
          ×
        </button>
        <h3 id={titleId} className="mb-1 pr-8 text-[16px] font-semibold tracking-tight">{title}</h3>
        {subtitle && <p className="mb-3 text-[12.5px] text-[#6b6963]">{subtitle}</p>}
        <div>{children}</div>
        {footer && <div className="flex justify-end gap-2 mt-3.5">{footer}</div>}
      </div>
    </div>
  );
}

export function ModalButton({
  children,
  onClick,
  variant = "subtle",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "subtle" | "danger";
  disabled?: boolean;
}) {
  const cls = variant === "primary" ? "btn-primary" : variant === "danger" ? "btn-danger" : "";
  return (
    <button
      type="button"
      className={`btn ${cls} ${variant === "primary" ? "" : "font-semibold"}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

// A row in an agent/project list modal (badge + name button + optional
// trailing hours), matching the prototype's agentListModal() rows.
export function ListRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-[#f3f2ee] text-[12.5px]">
      {children}
    </div>
  );
}

export function RoleBadge({ role }: { role: "admin" | "agent" }) {
  return (
    <span
      className={`inline-block rounded px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${
        role === "admin" ? "bg-[#e8f0fb] text-[#2570c8]" : "bg-[#ececE6] text-[#52514e]"
      }`}
    >
      {role}
    </span>
  );
}
