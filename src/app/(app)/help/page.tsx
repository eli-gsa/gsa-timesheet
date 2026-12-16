import { createClient } from "@/lib/supabase/server";
import { requireAgent } from "@/lib/data";
import { buildAgentGuide } from "@/lib/guide/agentGuide";
import { buildAdminGuides } from "@/lib/guide/adminGuide";
import type { Contact } from "@/lib/guide/types";
import HelpClient, { type HelpGuides } from "./HelpClient";

// The Help tab. Agents see the Agent guide. Admins also get the Admin guide (Simple
// and Detailed editions); that content is only built and sent for admins, never
// for agents. Contacts come from the head admin / head technical roles, so they
// update by themselves when those roles are reassigned.
export default async function HelpPage() {
  const me = await requireAgent();
  const isAdmin = me.role === "admin";

  const guides: HelpGuides = { agent: buildAgentGuide() };
  if (isAdmin) {
    const a = buildAdminGuides();
    guides.adminSimple = a.simple;
    guides.adminDetailed = a.detailed;
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("guide_contacts");
  const contacts = ((data as Contact[] | null) ?? []).filter((c) => c.contact_role);

  return <HelpClient guides={guides} contacts={contacts} isAdmin={isAdmin} />;
}
