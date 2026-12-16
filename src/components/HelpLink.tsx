import Link from "next/link";

// Small "?" button that opens the Help tab at the matching task.
export default function HelpLink({ to, label = "Help for this page" }: { to: string; label?: string }) {
  return (
    <Link
      href={`/help#${to}`}
      title={label}
      aria-label={label}
      className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#c3c2b7] text-[11.5px] font-semibold text-[#52514e] hover:border-[#2a78d6] hover:bg-[#e8f0fb] hover:text-[#2a78d6]"
    >
      ?
    </Link>
  );
}
