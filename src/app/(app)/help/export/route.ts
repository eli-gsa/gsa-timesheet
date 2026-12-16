import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAgent } from "@/lib/data";
import { logAudit } from "@/lib/audit";
import { buildAgentGuide } from "@/lib/guide/agentGuide";
import { buildAdminGuides } from "@/lib/guide/adminGuide";
import { buildGuidePdf } from "@/lib/guide/guidePdf";
import { guidePdfName } from "@/lib/guide/format";
import type { Contact } from "@/lib/guide/types";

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

  let guide;
  if (which === "agent") {
    guide = buildAgentGuide();
  } else if (which === "admin") {
    // The Admin guide is admin-only: refused here on the server, not just hidden in the UI.
    if (me.role !== "admin") return bad(403, "Not allowed");
    const g = buildAdminGuides();
    guide = edition === "detailed" ? g.detailed : g.simple;
  } else {
    return bad(404, "Unknown guide");
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("guide_contacts");
  const contacts = ((data as Contact[] | null) ?? []).filter((c) => c.contact_role);

  const bytes = await buildGuidePdf(guide, contacts);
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
