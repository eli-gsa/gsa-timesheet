import type { SupabaseClient } from "@supabase/supabase-js";
import { buildAgentGuide } from "./agentGuide";
import { buildAdminGuide } from "./adminGuide";
import { applyEdits, type EditRow, type ImageRow } from "./edits";
import { toSimple, type Guide } from "./types";

export type LoadedGuides = { agent: Guide; adminSimple?: Guide; adminDetailed?: Guide };

// Builds the guides from the code and lays the admins' in-app edits, screenshots and
// "mark as new" notes on top. Before migration 0020 is run the two tables don't
// exist: that just means "no edits yet", never an error. Admin-guide content is only
// built for admins (and the database rules hide its rows from everyone else too).
export async function loadGuides(supabase: SupabaseClient, isAdmin: boolean): Promise<LoadedGuides> {
  let current: EditRow[] = [];
  let newsRows: EditRow[] = [];
  let images: ImageRow[] = [];
  const cur = await supabase.rpc("guide_current_edits");
  if (!cur.error) current = (cur.data as EditRow[] | null) ?? [];
  const nw = await supabase.from("guide_edits").select("*").eq("mark_new", true).order("created_at", { ascending: false });
  if (!nw.error) newsRows = (nw.data as EditRow[] | null) ?? [];
  const im = await supabase
    .from("guide_images")
    .select("id,guide,item_id,position,caption,mime,width,height")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (!im.error) images = (im.data as ImageRow[] | null) ?? [];

  const out: LoadedGuides = { agent: applyEdits(buildAgentGuide(), current, newsRows, images) };
  if (isAdmin) {
    const detailed = applyEdits(buildAdminGuide(), current, newsRows, images);
    out.adminDetailed = detailed;
    out.adminSimple = toSimple(detailed);
  }
  return out;
}
