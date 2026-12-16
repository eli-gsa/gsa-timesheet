"use client";

import { useEffect } from "react";
import { startTranslating } from "@/lib/i18n/engine";
import { LANGS, isLang, type LangCode } from "@/lib/i18n/languages";

// Sets the page language and translates everything inside the app shell into the
// signed-in person's language (the app's own text is English; see lib/i18n).
export default function LanguageProvider({ lang, children }: { lang: LangCode; children: React.ReactNode }) {
  useEffect(() => {
    const l = LANGS.find((x) => x.code === lang);
    document.documentElement.lang = l ? l.locale.slice(0, 2) : "en";
    const root = document.getElementById("app-root");
    if (!root || lang === "en") return;
    return startTranslating(lang, root);
  }, [lang]);

  return (
    <div id="app-root" className="h-full">
      {children}
    </div>
  );
}

export { isLang };
