import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAgent } from "@/lib/data";
import { BUILTIN_SHOTS } from "@/lib/guide/shots/meta";
import { builtinShotData } from "@/lib/guide/shots/load";

export const dynamic = "force-dynamic";

// GET /help/image/<id>: the screenshot itself. The database rules decide who may
// read it (everyone for the Agent guide, admins only for the Admin guide).
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const me = await getCurrentAgent();
  if (!me || !me.active) return new NextResponse("Not signed in", { status: 401 });
  const { id } = await ctx.params;
  if (/^b-[a-z0-9-]{1,40}$/.test(id)) {
    // Screenshots that ship with the app. Admin-guide ones are for admins only.
    const shot = BUILTIN_SHOTS.find((s) => s.id === id);
    if (!shot || (shot.guide === "admin" && me.role !== "admin")) return new NextResponse("Not found", { status: 404 });
    const b64 = await builtinShotData(id);
    if (!b64) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(Buffer.from(b64, "base64"), {
      headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=3600" },
    });
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const supabase = await createClient();
  const { data } = await supabase.from("guide_images").select("mime,data").eq("id", id).maybeSingle();
  if (!data) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(Buffer.from(data.data as string, "base64"), {
    headers: {
      "Content-Type": data.mime as string,
      // Images never change once saved (a replacement is a new id), so they can be cached.
      "Cache-Control": "private, max-age=86400, immutable",
    },
  });
}
