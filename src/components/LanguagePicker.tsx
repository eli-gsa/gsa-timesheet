"use client";

import { useState } from "react";
import { setLanguage } from "@/lib/actions/agents";
import { LANGS, type LangCode } from "@/lib/i18n/languages";
import Spinner from "./Spinner";

// Small drop-down in the header, with a globe icon. Changing it saves to the
// person's own account and reloads so the whole screen switches at once. The
// globe turns into a spinner from the moment it is chosen until the new
// language has loaded.
export default function LanguagePicker({ agentId, lang }: { agentId: string; lang: LangCode }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <label className="relative flex items-center gap-1 text-[12.5px]" translate="no">
      <span className="sr-only">Language</span>
      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#52514e]">
        {busy ? <Spinner size={14} className="text-[#2570c8]" /> : <Globe />}
      </span>
      <select
        aria-label="Language"
        title="Language"
        aria-busy={busy}
        value={lang}
        disabled={busy}
        onChange={async (e) => {
          const next = e.target.value;
          setErr(null);
          setBusy(true);
          try {
            await setLanguage(agentId, next);
            window.location.reload();
          } catch (x) {
            setBusy(false);
            setErr(x instanceof Error ? x.message : "Couldn't change language");
          }
        }}
        className="input input-sm !pl-7"
      >
        {LANGS.map((l) => (
          <option key={l.code} value={l.code}>
            {l.name}
          </option>
        ))}
      </select>
      {err && <span className="text-[11px] text-[#b3261e]" title={err}>!</span>}
    </label>
  );
}

function Globe() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" />
      <ellipse cx="8" cy="8" rx="2.7" ry="6.2" />
      <path d="M1.8 8h12.4M2.6 5h10.8M2.6 11h10.8" />
    </svg>
  );
}
