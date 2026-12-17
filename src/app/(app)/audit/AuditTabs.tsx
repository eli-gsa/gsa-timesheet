import Link from "next/link";

// Audit log has two views: every recorded change, and the "Was this helpful?"
// feedback people leave on guide tasks.
export default function AuditTabs({ active, unreviewed }: { active: "changes" | "feedback"; unreviewed: number }) {
  const tab = (key: "changes" | "feedback", href: string, label: string, badge?: number) => (
    <Link
      href={href}
      className={`px-3 py-2 text-[13.5px] border-b-2 -mb-px ${
        active === key
          ? "border-[#2a78d6] font-semibold text-[#2a78d6]"
          : "border-transparent text-[#52514e] hover:text-[#0b0b0b]"
      }`}
    >
      {label}
      {badge ? (
        <span className="ml-1.5 rounded-full bg-[#2a78d6] px-1.5 py-0.5 text-[10.5px] font-bold text-white">{badge}</span>
      ) : null}
    </Link>
  );
  return (
    <div className="mb-4 flex gap-1 border-b border-[#e7e6df]">
      {tab("changes", "/audit", "Changes")}
      {tab("feedback", "/audit?view=feedback", "Feedback", unreviewed)}
    </div>
  );
}
