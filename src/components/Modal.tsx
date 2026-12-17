"use client";

import { useEffect } from "react";

// Shared dialog shell used by every modal in the app (stat tile zooms, chart
// zooms, agent/project list popups, delete confirmations, etc). Mirrors the
// prototype's uiDialog(): a dimmed overlay, a boxed panel with a close X,
// click-outside-to-close, and Escape-to-close.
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
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-[#0b0b0b]/40 backdrop-blur-[2px] flex items-start justify-center z-50 pt-16 px-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative bg-white border border-[#e7e6df] rounded-2xl p-5 w-full my-auto shadow-[0_12px_32px_rgba(11,11,11,0.16)]"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full text-lg leading-none text-[#77756f] transition-colors hover:bg-[#f1f0ec] hover:text-[#0b0b0b]"
          onClick={onClose}
          aria-label="Close"
        >
          ×
        </button>
        <h3 className="mb-1 pr-8 text-[16px] font-semibold tracking-tight">{title}</h3>
        {subtitle && <p className="mb-3 text-[12.5px] text-[#77756f]">{subtitle}</p>}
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
        role === "admin" ? "bg-[#e8f0fb] text-[#2a78d6]" : "bg-[#ececE6] text-[#52514e]"
      }`}
    >
      {role}
    </span>
  );
}
