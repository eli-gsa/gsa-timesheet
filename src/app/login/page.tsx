"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Spinner from "@/components/Spinner";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginCard />
    </Suspense>
  );
}

function LoginCard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // /auth/callback sends people back here with ?error=... when sign-in is refused.
  const callbackError = useSearchParams().get("error");
  const shownError = error ?? callbackError;

  async function signInWithGoogle() {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const origin = window.location.origin;
    const domain = process.env.NEXT_PUBLIC_WORKSPACE_DOMAIN;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback`,
        // Restricts Google's account chooser to this Workspace domain.
        // This is a UX nicety only — the real enforcement is server-side,
        // in the handle_new_user() trigger (supabase/migrations/0002_rls.sql),
        // which rejects any email outside allowed_domains regardless of what
        // Google itself allowed through.
        queryParams: domain ? { hd: domain } : undefined,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f9f9f7] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#e7e6df] bg-white p-8 text-center shadow-[0_12px_32px_rgba(11,11,11,0.08)]">
        <Image
          src="/gsa-logo.png"
          alt="GSA Business Development"
          width={400}
          height={131}
          priority
          className="mx-auto mb-6 h-14 w-auto"
        />
        <h1 className="mb-1 text-[19px] font-semibold tracking-tight text-[#0b0b0b]">GSA Timesheet</h1>
        <p className="mb-6 text-[13.5px] text-[#52514e]">Sign in with your Workspace Google account to continue.</p>
        <button
          onClick={signInWithGoogle}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#d8d6ce] bg-white px-4 py-2.5 text-[14px] font-medium text-[#0b0b0b] shadow-sm transition-colors hover:bg-[#f6f5f1] disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? (
            <Spinner size={18} className="text-[#2570c8]" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.9 32.9 29.4 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5 12.7 4.5 3.5 13.7 3.5 25S12.7 45.5 24 45.5 44.5 36.3 44.5 25c0-1.5-.2-3-.5-4.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.5 29.6 4.5 24 4.5c-7.7 0-14.4 4.4-17.7 10.2z" />
              <path fill="#4CAF50" d="M24 45.5c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.4C29.6 36.5 26.9 37.5 24 37.5c-5.4 0-9.9-3.1-11.3-7.9l-6.6 5.1C9.6 41.1 16.3 45.5 24 45.5z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.7 2-2 3.7-3.7 4.9l6.6 5.4C41.9 35.6 44.5 30.7 44.5 25c0-1.5-.2-3-.9-4.5z" />
            </svg>
          )}
          {loading ? "Redirecting…" : "Continue with Google"}
        </button>
        {shownError && (
          <p role="alert" className="mt-4 rounded-lg border border-[#f0c9c5] bg-[#fdf1f0] px-3 py-2.5 text-left text-[13px] text-[#8a1f17]">
            {shownError}
          </p>
        )}
        <p className="mt-6 text-[12px] text-[#6b6963]">
          Access is limited to agents provisioned on the company Google Workspace.
        </p>
      </div>
    </main>
  );
}
