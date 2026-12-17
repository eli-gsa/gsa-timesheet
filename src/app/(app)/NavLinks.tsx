"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Role } from "@/lib/types";
import Spinner from "@/components/Spinner";
import { useConfirm } from "@/components/Toast";
import { hasUnsaved } from "@/components/unsaved";

type IconName =
  | "clock"
  | "bars"
  | "calendar"
  | "overview"
  | "users"
  | "folder"
  | "sliders"
  | "report"
  | "receipt"
  | "shield"
  | "gear"
  | "help";

// Small 24x24 line icons (drawn here so the app needs no icon library).
const ICONS: Record<IconName, React.ReactNode> = {
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  bars: <path d="M5 20V10M12 20V4M19 20v-7" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  overview: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18.5 14.4c1.8.8 3 2.7 3 5.6" />
    </>
  ),
  folder: <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" />,
  sliders: (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
  report: (
    <>
      <path d="M6 3h8l5 5v13H6z" />
      <path d="M14 3v5h5M9 13h7M9 17h7" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01" />
    </>
  ),
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="mt-px shrink-0"
    >
      {ICONS[name]}
    </svg>
  );
}

// Swaps the icon for a spinner while this link's page is loading, so a click
// is acknowledged straight away even when the page takes a moment to appear.
function NavIcon({ name }: { name: IconName }) {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="mt-px flex h-[17px] w-[17px] shrink-0 items-center justify-center text-[#2570c8]" role="status" aria-label="Loading">
      <Spinner size={16} />
    </span>
  ) : (
    <Icon name={name} />
  );
}

type NavItem = { href: string; label: string; icon: IconName };

const MY_WORK: NavItem[] = [
  { href: "/timesheet", label: "My Timesheet", icon: "clock" },
  { href: "/summary", label: "My Summary", icon: "bars" },
  { href: "/assigned-hours", label: "Schedule and Lead Summary", icon: "calendar" },
];

const ADMIN: NavItem[] = [
  { href: "/", label: "Overview", icon: "overview" },
  { href: "/team", label: "Agents", icon: "users" },
  { href: "/projects", label: "Projects", icon: "folder" },
  { href: "/assign-hours", label: "Assign Hours and Lead Bonuses", icon: "sliders" },
  { href: "/reports", label: "Reports", icon: "report" },
  { href: "/invoicing", label: "Invoicing", icon: "receipt" },
  { href: "/audit", label: "Audit log", icon: "shield" },
  { href: "/settings", label: "Settings", icon: "gear" },
];

const HELP: NavItem = { href: "/help", label: "Help", icon: "help" };

export default function NavLinks({
  role,
  version,
  onNavigate,
}: {
  role: Role;
  version?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const confirm = useConfirm();

  // Leaving a page with unsaved edits asks first.
  async function guard(e: React.MouseEvent, href: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href === pathname) {
      onNavigate?.();
      return;
    }
    if (hasUnsaved()) {
      e.preventDefault();
      const ok = await confirm({
        title: "Leave without saving?",
        message: "You have changes that have not been saved. They will be lost if you leave this page.",
        confirmLabel: "Leave page",
        cancelLabel: "Stay",
        danger: true,
      });
      if (!ok) return;
      onNavigate?.();
      router.push(href);
      return;
    }
    onNavigate?.();
  }

  const link = (l: NavItem) => {
    const on = pathname === l.href;
    return (
      <Link
        key={l.href}
        href={l.href}
        onClick={(e) => void guard(e, l.href)}
        aria-current={on ? "page" : undefined}
        className={`group relative flex items-start gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] leading-snug transition-colors ${
          on ? "bg-[#e8f0fb] font-semibold text-[#1f5ea3]" : "text-[#52514e] hover:bg-[#f1f0ec] hover:text-[#0b0b0b]"
        }`}
      >
        {on && <span aria-hidden className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#2a78d6]" />}
        <span className={on ? "text-[#2570c8]" : "text-[#6b6963] group-hover:text-[#2c2b28]"}>
          <NavIcon name={l.icon} />
        </span>
        <span>{l.label}</span>
      </Link>
    );
  };

  return (
    <div className="flex min-h-full flex-col gap-0.5">
      {role === "admin" && <div className="eyebrow px-2.5 pb-1 pt-1">My work</div>}
      {MY_WORK.map(link)}
      {role === "admin" && (
        <>
          <div className="eyebrow px-2.5 pb-1 pt-5">Administration</div>
          {ADMIN.map(link)}
        </>
      )}
      <div className="mt-auto pt-4">{link(HELP)}</div>
      {version && <p className="px-2.5 pt-3 text-[11px] text-[#6b6963] tabular-nums">{version}</p>}
    </div>
  );
}
