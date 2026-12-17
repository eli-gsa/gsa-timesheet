// Shown instantly while a page's data loads, so navigation never looks frozen.
export default function Loading() {
  return (
    <div className="max-w-5xl" role="status" aria-label="Loading">
      <div className="skeleton mb-2 h-7 w-56" />
      <div className="mb-6 flex gap-2.5">
        <div className="skeleton h-9 w-44" />
        <div className="skeleton h-9 w-28" />
        <div className="skeleton ml-auto h-9 w-24" />
      </div>
      <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card px-3.5 py-3">
            <div className="skeleton mb-2.5 h-3 w-24" />
            <div className="skeleton h-6 w-16" />
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-[#e7e6df] bg-[#f6f5f1] px-3 py-3">
          <div className="skeleton h-3 w-40" />
        </div>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 border-t border-[#e7e6df] px-3 py-3 first:border-t-0">
            <div className="skeleton h-3.5 w-40" />
            <div className="skeleton h-3.5 w-16" />
            <div className="skeleton ml-auto h-3.5 w-20" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
