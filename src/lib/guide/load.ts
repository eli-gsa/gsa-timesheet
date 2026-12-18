import type { SupabaseClient } from "@supabase/supabase-js";
import { buildAgentGuide } from "./agentGuide";
import { buildAdminGuide } from "./adminGuide";
import { applyEdits, type EditRow, type ImageRow } from "./edits";
import { toSimple, type Guide } from "./types";
import { loadGuideTr, translateGuide } from "./translate";
import { BUILTIN_SHOTS } from "./shots/meta";
import { allItems } from "./types";

// Lays the screenshots that ship with the app in front of the ones admins attached.
function attachBuiltin(g: Guide, which: "agent" | "admin") {
  const byId = new Map(allItems(g).map((x) => [x.item.id, x.item]));
  const mine = BUILTIN_SHOTS.filter((s) => s.guide === which);
  for (const s of [...mine].reverse()) {
    const it = byId.get(s.item);
    if (!it) continue;
    (it.images ??= []).unshift({ id: s.id, caption: s.caption, w: s.w, h: s.h, mime: "image/png", builtin: true });
  }
}

// The built-in screenshots show the English screens, so only their captions are translated.
function translateCaptions(g: Guide, tr: Record<string, string> | undefined): Guide {
  if (!tr) return g;
  for (const { item } of allItems(g)) {
    for (const im of item.images ?? []) if (im.builtin) im.caption = tr[im.caption] ?? im.caption;
  }
  return g;
}

export type LoadedGuides = {
  agent: Guide;
  adminSimple?: Guide;
  adminDetailed?: Guide;
  // Admins reading in another language: the English guides, because the task editor
  // always works on the English text (what you see in the editor is what is saved).
  edit?: { agent: Guide; adminDetailed?: Guide };
};

// Builds the guides from the code and lays the admins' in-app edits, screenshots and
// "mark as new" notes on top. Before migration 0020 is run the two tables don't
// exist: that just means "no edits yet", never an error. Admin-guide content is only
// built for admins (and the database rules hide its rows from everyone else too).
export async function loadGuides(supabase: SupabaseClient, isAdmin: boolean, lang = "en"): Promise<LoadedGuides> {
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

  const agent = applyEdits(buildAgentGuide(), current, newsRows, images);
  const detailed = isAdmin ? applyEdits(buildAdminGuide(), current, newsRows, images) : undefined;
  attachBuiltin(agent, "agent");
  if (detailed) attachBuiltin(detailed, "admin");
  const tr = await loadGuideTr(lang);
  if (!tr) {
    return { agent, adminDetailed: detailed, adminSimple: detailed ? toSimple(detailed) : undefined };
  }
  const capTr = (await import("./shots/captions")).default[lang];
  const tAgent = translateCaptions(structuredClone(translateGuide(agent, tr, lang)), capTr);
  const tDetailed = detailed ? translateGuide(detailed, tr, lang) : undefined;
  return {
    agent: tAgent,
    adminDetailed: tDetailed,
    adminSimple: tDetailed ? toSimple(tDetailed) : undefined,
    edit: detailed ? { agent, adminDetailed: detailed } : undefined,
  };
}
