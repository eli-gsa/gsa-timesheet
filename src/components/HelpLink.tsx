"use client";

import Link, { useLinkStatus } from "next/link";
import Spinner from "./Spinner";

// Shows the "?" until the click is being handled, then a spinner while the
// Help tab loads.
function Mark() {
  const { pending } = useLinkStatus();
  return pending ? <Spinner size={12} className="text-[#2a78d6]" /> : <>?</>;
}

// Small "?" button that opens the Help tab at the matching task.
export default function HelpLink({ to, label = "Help for this page" }: { to: string; label?: string }) {
  return (
    <Link
      href={`/help?open=${encodeURIComponent(to)}#${to}`}
      title={label}
      aria-label={label}
      className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#d8d6ce] bg-white text-[11px] font-semibold text-[#77756f] transition-colors hover:border-[#2a78d6] hover:bg-[#e8f0fb] hover:text-[#2a78d6]"
    >
      <Mark />
    </Link>
  );
}
