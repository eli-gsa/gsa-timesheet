// A friendly "nothing here yet" panel: a quiet icon, one line of what is empty,
// and (optionally) what to do next. Use it inside a card or on its own.
export default function EmptyState({
  title,
  hint,
  bare = false,
  children,
}: {
  title: string;
  hint?: string;
  bare?: boolean; // true = no card border (when already inside one)
  children?: React.ReactNode;
}) {
  return (
    <div className={`${bare ? "" : "card"} flex flex-col items-center px-6 py-10 text-center`}>
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#f1f0ec] text-[#6b6963]">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3.5 13.5 6 6.5h12l2.5 7" />
          <path d="M3.5 13.5V18a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-4.5h-5l-1.5 2h-4l-1.5-2z" />
        </svg>
      </div>
      <p className="text-[13.5px] font-semibold text-[#2c2b28]">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-[12.5px] text-[#6b6963]">{hint}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
