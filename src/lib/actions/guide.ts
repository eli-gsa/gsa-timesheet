"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireAgent } from "@/lib/data";
import { logAudit } from "@/lib/audit";
import { buildAgentGuide } from "@/lib/guide/agentGuide";
import { buildAdminGuide } from "@/lib/guide/adminGuide";
import { allItems, type GuideId } from "@/lib/guide/types";
import { cleanEdit, changedFields, type EditRow, type ItemEdit } from "@/lib/guide/edits";

// "Was this helpful?" on a guide task. Stored for admins to review under
// Audit > Feedback. Each person can only add rows as themselves (RLS).
export async function submitGuideFeedback(input: {
  guide: "agent" | "admin";
  itemId: string;
  itemTitle: string;
  helpful: boolean;
  comment?: string;
}) {
  const me = await requireAgent();
  if (input.guide !== "agent" && input.guide !== "admin") throw new Error("Unknown guide.");
  // The Admin guide is for admins only.
  if (input.guide === "admin" && me.role !== "admin") throw new Error("Not allowed.");
  const comment = (input.comment ?? "").trim().slice(0, 1000);
  const supabase = await createClient();
  const { error } = await supabase.from("guide_feedback").insert({
    agent_id: me.id,
    guide: input.guide,
    item_id: input.itemId.slice(0, 80),
    item_title: input.itemTitle.slice(0, 200),
    helpful: !!input.helpful,
    comment: comment || null,
  });
  if (error) throw new Error("Couldn't save your feedback. Please try again.");
}

export async function setFeedbackReviewed(id: string, reviewed: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("guide_feedback").update({ reviewed }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/audit");
}

// ---------------------------------------------------------------------------
// Guide editor (admins only). Every change is a new row in guide_edits: nothing is
// overwritten, so the history can always be restored.
// ---------------------------------------------------------------------------

function builtIn(guide: GuideId, itemId: string) {
  if (guide !== "agent" && guide !== "admin") throw new Error("Unknown guide.");
  const g = guide === "agent" ? buildAgentGuide() : buildAdminGuide();
  const hit = allItems(g).find((x) => x.item.id === itemId);
  if (!hit) throw new Error("That task doesn't exist.");
  return hit.item;
}

const MIGRATION_HINT = "The guide editor isn't available yet. Run the latest database update (0020) first.";

function dbError(message: string): Error {
  return new Error(/guide_edits|guide_images|schema cache|does not exist/i.test(message) ? MIGRATION_HINT : message);
}

export async function saveGuideEdit(input: {
  guide: GuideId;
  itemId: string;
  content: ItemEdit;
  markNew: boolean;
  note?: string;
}) {
  const me = await requireAdmin();
  const item = builtIn(input.guide, input.itemId);
  const cleaned = cleanEdit(input.content);
  if (!cleaned.ok) throw new Error(cleaned.error);
  const note = (input.note ?? "").trim().slice(0, 300);
  const supabase = await createClient();
  const { error } = await supabase.from("guide_edits").insert({
    guide: input.guide,
    item_id: input.itemId,
    editor_id: me.id,
    action: "edit",
    content: cleaned.value,
    mark_new: !!input.markNew,
    note: input.markNew ? note || `Updated: ${cleaned.value.title}` : null,
  });
  if (error) throw dbError(error.message);
  await logAudit(supabase, {
    actorId: me.id,
    field: "guide_edit",
    oldValue: `${input.guide} guide: ${item.title}`,
    newValue: `edited "${cleaned.value.title}"`,
  });
  revalidatePath("/help");
}

export async function restoreGuideEdit(editId: string) {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data: row, error: e1 } = await supabase.from("guide_edits").select("*").eq("id", editId).maybeSingle();
  if (e1) throw dbError(e1.message);
  if (!row) throw new Error("That version no longer exists.");
  const r = row as EditRow;
  const item = builtIn(r.guide, r.item_id);
  const { error } = await supabase.from("guide_edits").insert({
    guide: r.guide,
    item_id: r.item_id,
    editor_id: me.id,
    action: "restore",
    content: r.content,
    mark_new: false,
  });
  if (error) throw dbError(error.message);
  await logAudit(supabase, {
    actorId: me.id,
    field: "guide_edit",
    oldValue: `${r.guide} guide: ${item.title}`,
    newValue: `restored the version of ${r.created_at.slice(0, 16).replace("T", " ")} UTC`,
  });
  revalidatePath("/help");
}

// Back to the text that ships with the app.
export async function resetGuideItem(guide: GuideId, itemId: string) {
  const me = await requireAdmin();
  const item = builtIn(guide, itemId);
  const supabase = await createClient();
  const { error } = await supabase.from("guide_edits").insert({
    guide,
    item_id: itemId,
    editor_id: me.id,
    action: "reset",
    content: null,
    mark_new: false,
  });
  if (error) throw dbError(error.message);
  await logAudit(supabase, {
    actorId: me.id,
    field: "guide_edit",
    oldValue: `${guide} guide: ${item.title}`,
    newValue: "reset to the original text",
  });
  revalidatePath("/help");
}

export type HistoryRow = {
  id: string;
  created_at: string;
  by: string;
  action: "edit" | "restore" | "reset";
  changed: string[];
  note: string | null;
  current: boolean;
  restorable: boolean;
};

// Newest first. "changed" compares each version with the one before it.
export async function getGuideHistory(guide: GuideId, itemId: string): Promise<HistoryRow[]> {
  await requireAdmin();
  builtIn(guide, itemId);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("guide_edits")
    .select("*")
    .eq("guide", guide)
    .eq("item_id", itemId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw dbError(error.message);
  const rows = (data as EditRow[] | null) ?? [];
  const ids = [...new Set(rows.map((r) => r.editor_id).filter((x): x is string => !!x))];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data: ag } = await supabase.from("agents").select("id,name").in("id", ids);
    for (const a of (ag as { id: string; name: string }[] | null) ?? []) names.set(a.id, a.name);
  }
  let prev: ItemEdit | null = null;
  const out: HistoryRow[] = rows.map((r) => {
    const changed = r.action === "reset" ? [] : r.content && prev ? changedFields(prev, r.content) : [];
    const row: HistoryRow = {
      id: r.id,
      created_at: r.created_at,
      by: r.editor_id ? names.get(r.editor_id) ?? "Someone" : "Someone who has since left",
      action: r.action,
      changed,
      note: r.note,
      current: false,
      restorable: !!r.content,
    };
    if (r.action !== "reset") prev = r.content;
    else prev = null;
    return row;
  });
  if (out.length) out[out.length - 1].current = true;
  return out.reverse();
}

// ---- screenshots (the picture itself is uploaded through /help/image) ----

export async function updateImageCaption(imageId: string, caption: string) {
  const me = await requireAdmin();
  const text = caption.trim().slice(0, 300);
  const supabase = await createClient();
  const { error } = await supabase.from("guide_images").update({ caption: text }).eq("id", imageId);
  if (error) throw dbError(error.message);
  await logAudit(supabase, { actorId: me.id, field: "guide_image", newValue: `caption changed: ${text.slice(0, 80)}` });
  revalidatePath("/help");
}

// Moves a screenshot one place earlier (-1) or later (+1) within its task.
export async function moveGuideImage(imageId: string, dir: -1 | 1) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: one } = await supabase.from("guide_images").select("guide,item_id").eq("id", imageId).maybeSingle();
  if (!one) throw new Error("That screenshot no longer exists.");
  const { data: all, error } = await supabase
    .from("guide_images")
    .select("id")
    .eq("guide", one.guide)
    .eq("item_id", one.item_id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw dbError(error.message);
  const ids = ((all as { id: string }[] | null) ?? []).map((x) => x.id);
  const i = ids.indexOf(imageId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (let k = 0; k < ids.length; k++) {
    const { error: e2 } = await supabase.from("guide_images").update({ position: k }).eq("id", ids[k]);
    if (e2) throw dbError(e2.message);
  }
  revalidatePath("/help");
}

export async function deleteGuideImage(imageId: string) {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data: one } = await supabase.from("guide_images").select("guide,item_id,caption").eq("id", imageId).maybeSingle();
  const { error } = await supabase.from("guide_images").delete().eq("id", imageId);
  if (error) throw dbError(error.message);
  await logAudit(supabase, {
    actorId: me.id,
    field: "guide_image",
    oldValue: one ? `${one.guide} guide ${one.item_id}: ${one.caption || "(no caption)"}` : null,
    newValue: "screenshot deleted",
  });
  revalidatePath("/help");
}
