import { redirect } from "next/navigation";
import Image from "next/image";
import { getCurrentAgent } from "@/lib/data";
import { signOut } from "@/lib/actions/auth";
import NavLinks from "./NavLinks";
import MobileNav from "./MobileNav";
import { ToastProvider } from "@/components/Toast";
import { appVersionLabel } from "@/lib/version";
import { BusyProvider } from "@/components/BusyOverlay";
import LanguageProvider from "@/components/LanguageProvider";
import LanguagePicker from "@/components/LanguagePicker";
import ViewSwitch from "./ViewSwitch";
import { isLang } from "@/lib/i18n/languages";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const agent = await getCurrentAgent();

  if (!agent) {
    // Signed in with Google but no agents row (trigger failed, or the row
    // was deleted). Nothing useful to show — send back to login.
    redirect("/login");
  }

  if (!agent.active) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f9f9f7] px-4">
        <div className="max-w-sm text-center">
          <h1 className="text-lg font-semibold mb-2">Account inactive</h1>
          <p className="text-sm text-[#6b6963]">
            Your account has been archived. Contact your admin if you think this is a mistake.
          </p>
        </div>
      </div>
    );
  }

  const lang = isLang(agent.language) ? agent.language : "en";
  const version = appVersionLabel();

  return (
    <LanguageProvider lang={lang}>
    <BusyProvider>
    <ToastProvider>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="h-full flex flex-col">
        <header className="no-print relative z-10 flex items-center gap-3 flex-wrap px-4 md:px-5 py-2 min-h-[52px] border-b border-[#e7e6df] bg-white shadow-[0_1px_2px_rgba(11,11,11,0.03)]">
          <div className="flex items-center gap-3 mr-auto">
            <MobileNav role={agent.role} version={version} />
            <Image src="/gsa-logo.png" alt="GSA Business Development" width={400} height={131} priority className="h-[26px] w-auto" />
            <span aria-hidden className="h-5 w-px bg-[#e7e6df]" />
            <h1 className="hidden sm:block text-[15px] font-semibold tracking-tight text-[#0b0b0b]">GSA Timesheet</h1>
          </div>
          <div className="flex items-center gap-3 text-[12.5px] text-[#52514e]">
            <div className="hidden sm:flex items-center gap-2" translate="no">
              <span
                aria-hidden
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e8f0fb] text-[11px] font-semibold text-[#1f5ea3]"
              >
                {agent.name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase())
                  .join("")}
              </span>
              <span className="font-medium text-[#2c2b28]">{agent.name}</span>
            </div>
            <span
              className={`hidden sm:inline rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                agent.role === "admin" ? "bg-[#e8f0fb] text-[#1f5ea3]" : "bg-[#efeee9] text-[#52514e]"
              }`}
            >
              {agent.role}
            </span>
            {(agent.role === "admin" || agent.previewAsAgent) && <ViewSwitch previewing={!!agent.previewAsAgent} />}
            <LanguagePicker agentId={agent.id} lang={lang} />
            <form action={signOut}>
              <button className="btn btn-sm">Sign out</button>
            </form>
          </div>
        </header>
        <div className="flex flex-1 min-h-0">
          <nav aria-label="Main" className="no-print hidden md:block w-[232px] shrink-0 border-r border-[#e7e6df] bg-[#fcfcfb] px-3 py-4 overflow-y-auto">
            <NavLinks role={agent.role} version={version} />
          </nav>
          <main id="main" tabIndex={-1} className="print-main flex-1 min-w-0 overflow-y-auto px-4 py-5 md:px-8 md:py-7 outline-none">{children}</main>
        </div>
      </div>
    </ToastProvider>
    </BusyProvider>
    </LanguageProvider>
  );
}
