import Link from "next/link";

// Audit log has two views: every recorded change, and the "Was this helpful?"
// feedback people leave on guide tasks.
export default function AuditTabs({ active, unreviewed }: { active: "changes" | "feedback"; unreviewed: number }) {
  const tab = (key: "changes" | "feedback", href: string, label: string, badge?: number) => (
    <Link href={href} className={active === key ? "on" : ""} aria-current={active === key ? "page" : undefined}>
      {label}
      {badge ? (
        <span className="ml-1.5 rounded-full bg-[#2a78d6] px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-white">{badge}</span>
      ) : null}
    </Link>
  );
  return (
    <div className="seg ctl mb-4" role="tablist">
      {tab("changes", "/audit", "Changes")}
      {tab("feedback", "/audit?view=feedback", "Feedback", unreviewed)}
    </div>
  );
}
