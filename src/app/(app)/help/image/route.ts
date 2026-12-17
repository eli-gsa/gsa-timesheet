import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAgent } from "@/lib/data";
import { logAudit } from "@/lib/audit";
import { buildAgentGuide } from "@/lib/guide/agentGuide";
import { buildAdminGuide } from "@/lib/guide/adminGuide";
import { allItems } from "@/lib/guide/types";
import { imageSize } from "@/lib/guide/imageInfo";

export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB per screenshot (the browser compresses to fit)
const MAX_PER_TASK = 6;

const json = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status });

// POST /help/image  (multipart: guide, itemId, caption, file)  — admins only.
// A route rather than a server action because pictures are bigger than the 1 MB
// server-action limit.
export async function POST(request: NextRequest) {
  const me = await getCurrentAgent();
  if (!me || !me.active) return json(401, { error: "Not signed in." });
  if (me.role !== "admin") return json(403, { error: "Only admins can add screenshots." });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { error: "Couldn't read the upload." });
  }
  const guide = String(form.get("guide") ?? "");
  const itemId = String(form.get("itemId") ?? "");
  const caption = String(form.get("caption") ?? "").trim().slice(0, 300);
  const file = form.get("file");
  if (guide !== "agent" && guide !== "admin") return json(400, { error: "Unknown guide." });
  if (!(file instanceof File)) return json(400, { error: "No picture received." });
  if (file.size > MAX_BYTES) return json(413, { error: "That picture is over 2 MB." });
  const mime = file.type;
  if (mime !== "image/png" && mime !== "image/jpeg") return json(400, { error: "Only PNG or JPEG pictures." });

  const g = guide === "agent" ? buildAgentGuide() : buildAdminGuide();
  const item = allItems(g).find((x) => x.item.id === itemId)?.item;
  if (!item) return json(400, { error: "That task doesn't exist." });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const size = imageSize(bytes, mime);
  if (!size || size.w < 1 || size.h < 1 || size.w > 6000 || size.h > 6000) return json(400, { error: "That doesn't look like a valid picture." });

  const supabase = await createClient();
  const { count, error: ce } = await supabase
    .from("guide_images")
    .select("id", { count: "exact", head: true })
    .eq("guide", guide)
    .eq("item_id", itemId);
  if (ce) return json(500, { error: "The guide editor isn't available yet. Run the latest database update (0020) first." });
  if ((count ?? 0) >= MAX_PER_TASK) return json(400, { error: `A task can hold at most ${MAX_PER_TASK} screenshots.` });

  const { data, error } = await supabase
    .from("guide_images")
    .insert({
      created_by: me.id,
      guide,
      item_id: itemId,
      position: count ?? 0,
      caption,
      mime,
      width: size.w,
      height: size.h,
      data: Buffer.from(bytes).toString("base64"),
    })
    .select("id")
    .single();
  if (error || !data) return json(500, { error: "Couldn't save the screenshot. Please try again." });

  await logAudit(supabase, {
    actorId: me.id,
    field: "guide_image",
    newValue: `${guide} guide: screenshot added to "${item.title}"`,
  });
  return json(200, { id: data.id });
}
