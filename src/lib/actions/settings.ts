"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import { logAudit } from "@/lib/audit";
import { parseWorkSettings, WORK_SETTING_KEYS } from "@/lib/workSettings";

export async function addLeadType(name: string) {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("lead_types").insert({ name: name.trim() });
  if (error) throw new Error(error.message);
  await logAudit(supabase, { actorId: me.id, field: "lead_type_added", newValue: name.trim() });
  revalidatePath("/settings");
}

export async function removeLeadType(id: string, name: string) {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("lead_types").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await logAudit(supabase, { actorId: me.id, field: "lead_type_removed", oldValue: name });
  revalidatePath("/settings");
}

export async function updateHoursPerDay(hours: number) {
  const me = await requireAdmin();
  if (!(hours > 0 && hours <= 24)) throw new Error("Hours per day must be between 0.5 and 24.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .upsert({ key: "hours_per_day", value: { hours } }, { onConflict: "key" });
  if (error) throw new Error(error.message);
  await logAudit(supabase, { actorId: me.id, field: "hours_per_day", newValue: String(hours) });
  revalidatePath("/settings");
  revalidatePath("/summary");
}

// Saves the default timesheet window and moves agents who never set their own
// onto it: those still on the original 00:00-24:00 or on the previous default.
export async function updateDefaultViewWindow(startSlot: number, endSlot: number) {
  const me = await requireAdmin();
  if (startSlot < 0 || endSlot > 48 || startSlot >= endSlot) throw new Error("Invalid view window");
  const supabase = await createClient();
  const { data: rows } = await supabase.from("settings").select("key, value").in("key", WORK_SETTING_KEYS);
  const prev = parseWorkSettings(rows).defaultView;

  const { error } = await supabase
    .from("settings")
    .upsert({ key: "default_view_window", value: { startSlot, endSlot } }, { onConflict: "key" });
  if (error) throw new Error(error.message);

  const { error: e2 } = await supabase
    .from("agents")
    .update({ view_start_slot: startSlot, view_end_slot: endSlot })
    .or(
      `and(view_start_slot.eq.0,view_end_slot.eq.48),and(view_start_slot.eq.${prev.startSlot},view_end_slot.eq.${prev.endSlot})`
    );
  if (e2) throw new Error(e2.message);

  await logAudit(supabase, { actorId: me.id, field: "default_view_window", newValue: `${startSlot}-${endSlot}` });
  revalidatePath("/settings");
  revalidatePath("/timesheet");
  revalidatePath("/team");
}
