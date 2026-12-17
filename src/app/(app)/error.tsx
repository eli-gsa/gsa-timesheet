"use client";

import { useEffect } from "react";
import Link from "next/link";

// Shown inside the app shell when a page fails to load, instead of the framework's
// default error screen. "Try again" re-runs the page; the reference helps support.
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto mt-16 max-w-md text-center" role="alert">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf1f0] text-[#b3261e]">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5M12 16.2h.01" />
        </svg>
      </div>
      <h2 className="page-title mb-1">Something went wrong</h2>
      <p className="mb-5 text-[13.5px] text-[#52514e]">
        This page could not be loaded. Your data is safe. Try again, and if it keeps happening, tell your admin.
      </p>
      <div className="flex justify-center gap-2">
        <button className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link className="btn" href="/">
          Go to home
        </Link>
      </div>
      {error.digest && <p className="mt-5 text-[11.5px] tabular-nums text-[#6b6963]">Reference: {error.digest}</p>}
    </div>
  );
}
