"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireAgent } from "@/lib/data";
import { logAudit } from "@/lib/audit";
import type { ContactRole, Role, TimesheetView } from "@/lib/types";
import { isValidTimeZone } from "@/lib/timezones";
import { isLang } from "@/lib/i18n/languages";

export async function updateAgentRole(agentId: string, role: Role) {
  const me = await requireAdmin();
  const supabase = await createClient();

  const { data: existing } = await supabase.from("agents").select("role, name").eq("id", agentId).maybeSingle();
  // Only admins can be guide contacts, so demoting someone clears it.
  const { error } = await supabase
    .from("agents")
    .update(role === "admin" ? { role } : { role, contact_role: null })
    .eq("id", agentId);
  if (error) throw new Error(error.message);

  await logAudit(supabase, {
    actorId: me.id,
    agentId,
    field: "role",
    oldValue: existing?.role ?? null,
    newValue: role,
  });

  revalidatePath("/team");
}

// Gives (or clears) the guide contact role on an account. Display only: it
// decides whose name and email the Help guide shows, and changes no permissions.
export async function setContactRole(agentId: string, contactRole: ContactRole | null) {
  const me = await requireAdmin();
  if (contactRole !== null && contactRole !== "head_admin" && contactRole !== "head_technical") {
    throw new Error("Unknown contact role.");
  }
  const supabase = await createClient();

  const { data: existing } = await supabase.from("agents").select("role, contact_role").eq("id", agentId).maybeSingle();
  // Only admins can be contacts.
  if (contactRole !== null && existing?.role !== "admin") throw new Error("Only an admin can be a guide contact.");

  // One person per role: whoever held it before loses it.
  if (contactRole !== null) {
    const { data: others } = await supabase
      .from("agents")
      .select("id")
      .eq("contact_role", contactRole)
      .neq("id", agentId);
    for (const o of (others ?? []) as { id: string }[]) {
      const { error: clearErr } = await supabase.from("agents").update({ contact_role: null }).eq("id", o.id);
      if (clearErr) throw new Error(clearErr.message);
      await logAudit(supabase, { actorId: me.id, agentId: o.id, field: "contact_role", oldValue: contactRole, newValue: null });
    }
  }

  const { error } = await supabase.from("agents").update({ contact_role: contactRole }).eq("id", agentId);
  if (error) throw new Error(error.message);

  await logAudit(supabase, {
    actorId: me.id,
    agentId,
    field: "contact_role",
    oldValue: (existing?.contact_role as string | null) ?? null,
    newValue: contactRole,
  });

  revalidatePath("/team");
  revalidatePath("/help");
}

export async function setAgentActive(agentId: string, active: boolean) {
  const me = await requireAdmin();
  const supabase = await createClient();

  const { error } = await supabase.from("agents").update({ active }).eq("id", agentId);
  if (error) throw new Error(error.message);

  await logAudit(supabase, {
    actorId: me.id,
    agentId,
    field: "active",
    newValue: String(active),
  });

  revalidatePath("/team");
}

// Self-service: an agent can set their own view window from the Timesheet
// page; an admin can set anyone's. RLS ("agents: self or admin can update")
// enforces this too - the check here just gives a clean error instead of a
// raw Postgres permission failure.
export async function updateAgentViewWindow(agentId: string, startSlot: number, endSlot: number) {
  const me = await requireAgent();
  if (me.id !== agentId && me.role !== "admin") {
    throw new Error("Not authorized to edit this agent's view window.");
  }
  const supabase = await createClient();

  if (startSlot < 0 || endSlot > 48 || startSlot >= endSlot) {
    throw new Error("Invalid view window");
  }

  const { error } = await supabase
    .from("agents")
    .update({ view_start_slot: startSlot, view_end_slot: endSlot })
    .eq("id", agentId);
  if (error) throw new Error(error.message);

  await logAudit(supabase, {
    actorId: me.id,
    agentId,
    field: "view_window",
    newValue: `${startSlot}-${endSlot}`,
  });

  revalidatePath("/team");
  revalidatePath("/timesheet");
}

// Self-service: an agent's Month/Week timesheet grid preference, persisted
// so it sticks across sessions/devices, same pattern as the view window.
export async function updateTimesheetView(agentId: string, view: TimesheetView) {
  const me = await requireAgent();
  if (me.id !== agentId && me.role !== "admin") {
    throw new Error("Not authorized to edit this agent's timesheet view.");
  }
  if (view !== "month" && view !== "week") {
    throw new Error("Invalid timesheet view");
  }
  const supabase = await createClient();

  const { error } = await supabase.from("agents").update({ timesheet_view: view }).eq("id", agentId);
  if (error) throw new Error(error.message);

  revalidatePath("/timesheet");
}

// Admin-only: the IANA timezone (e.g. "Europe/London") that an agent's local
// wall-clock entries are on. null clears it back to "not set". Entries
// themselves never change - this only affects how they convert to UTC in
// reporting and what "today" means for that agent. The agents_guard trigger
// (0006) enforces admin-only at the database too.
export async function updateAgentTimezone(agentId: string, timezone: string | null) {
  const me = await requireAdmin();
  if (timezone !== null && !isValidTimeZone(timezone)) {
    throw new Error("Unknown timezone");
  }
  const supabase = await createClient();

  const { data: existing } = await supabase.from("agents").select("timezone").eq("id", agentId).maybeSingle();
  const { error } = await supabase.from("agents").update({ timezone }).eq("id", agentId);
  if (error) throw new Error(error.message);

  await logAudit(supabase, {
    actorId: me.id,
    agentId,
    field: "timezone",
    oldValue: existing?.timezone ?? null,
    newValue: timezone ?? "(not set)",
  });

  revalidatePath("/team");
  revalidatePath("/timesheet");
}

// Display language. Anyone sets their own; an admin can set anyone's. It only
// changes how that person's own screen reads (migration 0019).
export async function setLanguage(agentId: string, lang: string) {
  const me = await requireAgent();
  if (me.id !== agentId && me.role !== "admin") {
    throw new Error("Not authorized to change this agent's language.");
  }
  if (!isLang(lang)) throw new Error("Unknown language");
  const supabase = await createClient();

  const { data: existing } = await supabase.from("agents").select("language").eq("id", agentId).maybeSingle();
  const { error } = await supabase.from("agents").update({ language: lang }).eq("id", agentId);
  if (error) {
    if (/language/i.test(error.message)) {
      throw new Error("The language setting isn't available yet. Run the latest database update (0019) first.");
    }
    throw new Error(error.message);
  }

  await logAudit(supabase, {
    actorId: me.id,
    agentId,
    field: "language",
    oldValue: existing?.language ?? "en",
    newValue: lang,
  });

  revalidatePath("/", "layout");
}

// Hard delete: permanently removes the agent and, via ON DELETE CASCADE,
// their project assignments, timesheet entries, and leads. The audit trail
// is preserved (audit_log.agent_id is ON DELETE SET NULL), which is why the
// audit entry below is written *before* the delete - it still references
// agentId at that point, and the FK cascade nulls it out once the agent row
// is gone, matching the prototype's "Delete" behaviour exactly.
//
// Caveat: this deletes the public.agents row only, not the underlying
// Supabase Auth user (agents.id references auth.users, not the other way
// round) - deleting Auth users requires a service-role key this app doesn't
// hold. In the unlikely case that person signs in again, they'll need an
// admin to re-provision them (their old auth session, if any, would 404 in
// a login loop rather than silently recreate their old agent row).
export async function deleteAgent(agentId: string) {
  const me = await requireAdmin();
  if (agentId === me.id) {
    throw new Error("You can't delete the agent you're currently signed in as.");
  }
  const supabase = await createClient();
  const { data: agent } = await supabase.from("agents").select("name").eq("id", agentId).maybeSingle();

  await logAudit(supabase, {
    actorId: me.id,
    agentId,
    field: "agent_deleted",
    oldValue: agent?.name ?? agentId,
    newValue: "Deleted permanently",
  });

  const { error } = await supabase.from("agents").delete().eq("id", agentId);
  if (error) throw new Error(error.message);

  revalidatePath("/team");
  revalidatePath("/timesheet");
  revalidatePath("/projects");
  revalidatePath("/reports");
  revalidatePath("/");
}

export async function addAdminEmail(email: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("admin_emails").insert({ email: email.toLowerCase().trim() });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function removeAdminEmail(email: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("admin_emails").delete().eq("email", email);
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function addAllowedDomain(domain: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("allowed_domains")
    .insert({ domain: domain.toLowerCase().trim() });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function removeAllowedDomain(domain: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("allowed_domains").delete().eq("domain", domain);
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}
