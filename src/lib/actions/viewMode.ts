"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { VIEW_AS_AGENT, VIEW_COOKIE } from "@/lib/viewMode";

// Switches an admin between the admin view and the agent view, then returns to the same
// page (an admin-only page sends the agent view on to the timesheet by itself).
export async function setViewMode(formData: FormData) {
  const mode = formData.get("mode") === VIEW_AS_AGENT ? VIEW_AS_AGENT : "admin";
  const raw = String(formData.get("path") ?? "/");
  const path = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";

  // Only a real admin may use this (the check reads the database row, not the cookie).
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("agents").select("role").eq("id", user.id).maybeSingle();
  if (data?.role !== "admin") redirect("/timesheet");

  const jar = await cookies();
  if (mode === VIEW_AS_AGENT) {
    jar.set(VIEW_COOKIE, VIEW_AS_AGENT, { path: "/", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  } else {
    jar.delete(VIEW_COOKIE);
  }
  redirect(path);
}
