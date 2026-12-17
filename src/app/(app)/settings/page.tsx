import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import type { LeadType } from "@/lib/types";
import { parseWorkSettings, WORK_SETTING_KEYS } from "@/lib/workSettings";
import SettingsClient from "./SettingsClient";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [{ data: leadTypes }, { data: workSettings }, { data: domains }, { data: adminEmails }] =
    await Promise.all([
      supabase.from("lead_types").select("*").order("name"),
      supabase.from("settings").select("key, value").in("key", WORK_SETTING_KEYS),
      supabase.from("allowed_domains").select("*").order("domain"),
      supabase.from("admin_emails").select("*").order("email"),
    ]);

  const { hoursPerDay, defaultView } = parseWorkSettings(workSettings);

  return (
    <SettingsClient
      leadTypes={(leadTypes as LeadType[]) ?? []}
      hoursPerDay={hoursPerDay}
      defaultView={defaultView}
      domains={(domains ?? []).map((d) => d.domain as string)}
      adminEmails={(adminEmails ?? []).map((a) => a.email as string)}
    />
  );
}
