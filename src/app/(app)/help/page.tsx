import { createClient } from "@/lib/supabase/server";
import { requireAgent } from "@/lib/data";
import { loadGuides } from "@/lib/guide/load";
import type { Contact } from "@/lib/guide/types";
import { isLang } from "@/lib/i18n/languages";
import HelpClient, { type HelpGuides } from "./HelpClient";

// The Help tab. Agents see the Agent guide. Admins also get the Admin guide (Simple
// and Detailed editions); that content is only built and sent for admins, never
// for agents. Contacts come from the head admin / head technical roles, so they
// update by themselves when those roles are reassigned. Admins' in-app edits and
// screenshots are laid over the built-in text (see lib/guide/load.ts).
export const metadata = { title: "Help" };

export default async function HelpPage() {
  const me = await requireAgent();
  const isAdmin = me.role === "admin";
  const supabase = await createClient();

  const guides: HelpGuides = await loadGuides(supabase, isAdmin, isLang(me.language) ? me.language : "en");

  const { data } = await supabase.rpc("guide_contacts");
  const contacts = ((data as Contact[] | null) ?? []).filter((c) => c.contact_role);

  return <HelpClient guides={guides} contacts={contacts} isAdmin={isAdmin} />;
}
