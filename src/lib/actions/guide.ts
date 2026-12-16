"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireAgent } from "@/lib/data";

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
