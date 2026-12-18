import { builtinShotData } from "@/lib/guide/shots/load";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAgent } from "@/lib/data";
import { logAudit } from "@/lib/audit";
import { isLang } from "@/lib/i18n/languages";
import { loadGuides } from "@/lib/guide/load";
import { buildGuidePdf } from "@/lib/guide/guidePdf";
import { guidePdfName } from "@/lib/guide/format";
import { allItems, type Contact } from "@/lib/guide/types";

export const dynamic = "force-dynamic";

const bad = (status: number, message: string) =>
  new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

// GET /help/export?guide=agent  |  ?guide=admin&edition=simple|detailed
// Agents can only download the Agent guide; the Admin guide is refused here, on
// the server, not just hidden in the UI. Every download is written to the audit log.
export async function GET(request: NextRequest) {
  const me = await getCurrentAgent();
  if (!me || !me.active) return bad(401, "Not signed in");

  const which = request.nextUrl.searchParams.get("guide") ?? "agent";
  const edition = request.nextUrl.searchParams.get("edition") === "detailed" ? "detailed" : "simple";

  if (which !== "agent" && which !== "admin") return bad(404, "Unknown guide");
  // The Admin guide is admin-only: refused here on the server, not just hidden in the UI.
  if (which === "admin" && me.role !== "admin") return bad(403, "Not allowed");

  const supabase = await createClient();
  const lang = isLang(me.language) ? me.language : "en";
  const loaded = await loadGuides(supabase, me.role === "admin", lang);
  const guide = which === "agent" ? loaded.agent : edition === "detailed" ? loaded.adminDetailed! : loaded.adminSimple!;

  const { data } = await supabase.rpc("guide_contacts");
  const contacts = ((data as Contact[] | null) ?? []).filter((c) => c.contact_role);

  // Screenshots go into the PDF too: fetch their bytes (the Help page never needs them).
  const imageIds = allItems(guide).flatMap((x) => (x.item.images ?? []).map((i) => i.id));
  const images = new Map<string, { mime: string; bytes: Uint8Array }>();
  for (const id of imageIds.filter((x) => x.startsWith("b-"))) {
    const b64 = await builtinShotData(id);
    if (b64) images.set(id, { mime: "image/png", bytes: new Uint8Array(Buffer.from(b64, "base64")) });
  }
  const dbIds = imageIds.filter((x) => !x.startsWith("b-"));
  if (dbIds.length) {
    const { data: rows } = await supabase.from("guide_images").select("id,mime,data").in("id", dbIds);
    for (const r of (rows as { id: string; mime: string; data: string }[] | null) ?? []) {
      images.set(r.id, { mime: r.mime, bytes: new Uint8Array(Buffer.from(r.data, "base64")) });
    }
  }

  const bytes = await buildGuidePdf(guide, contacts, images, lang);
  const name = guidePdfName(guide);

  await logAudit(supabase, {
    actorId: me.id,
    agentId: me.id,
    field: "guide_download",
    newValue: `${guide.title}${guide.edition ? `, ${guide.edition} edition` : ""} (${guide.version})`,
  });

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
