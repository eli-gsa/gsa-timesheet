"use client";

import { useState, useTransition } from "react";
import { setLanguage } from "@/lib/actions/agents";
import { LANGS, type LangCode } from "@/lib/i18n/languages";

// Small drop-down in the header. Changing it saves to the person's own account
// and reloads so the whole screen switches at once.
export default function LanguagePicker({ agentId, lang }: { agentId: string; lang: LangCode }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <label className="flex items-center gap-1 text-[12.5px]" translate="no">
      <span className="sr-only">Language</span>
      <select
        aria-label="Language"
        title="Language"
        value={lang}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          setErr(null);
          start(async () => {
            try {
              await setLanguage(agentId, next);
              window.location.reload();
            } catch (x) {
              setErr(x instanceof Error ? x.message : "Couldn't change language");
            }
          });
        }}
        className="rounded-md border border-[#c3c2b7] bg-white px-1.5 py-1 text-[12.5px] hover:bg-[#f3f2ee]"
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
