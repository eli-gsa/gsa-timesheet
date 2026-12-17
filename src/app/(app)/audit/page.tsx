import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data";
import type { Agent, AuditLogRow, Project } from "@/lib/types";
import AuditClient from "./AuditClient";
import AuditTabs from "./AuditTabs";
import AuditFeedback, { type FeedbackRow } from "./AuditFeedback";
import { buildAgentGuide } from "@/lib/guide/agentGuide";
import { allItems } from "@/lib/guide/types";
import HelpLink from "@/components/HelpLink";

const PAGE_SIZE = 50;

export const metadata = { title: "Audit log" };

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ agent?: string; project?: string; page?: string; view?: string; show?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(0, Number(params.page) || 0);

  const supabase = await createClient();

  // Unreviewed guide feedback (the table exists once migration 0017 has been run).
  const { count: unreviewed } = await supabase
    .from("guide_feedback")
    .select("id", { count: "exact", head: true })
    .eq("reviewed", false);

  if (params.view === "feedback") {
    const showAll = params.show === "all";
    let fq = supabase
      .from("guide_feedback")
      .select("id, created_at, agent_id, guide, item_id, item_title, helpful, comment, reviewed")
      .order("created_at", { ascending: false })
      .limit(500);
    if (!showAll) fq = fq.eq("reviewed", false);
    const [{ data: fb, error: fbErr }, { data: people }] = await Promise.all([
      fq,
      supabase.from("agents").select("id, name"),
    ]);
    const nameOf = new Map(((people ?? []) as { id: string; name: string }[]).map((a) => [a.id, a.name]));
    const numOf = new Map(allItems(buildAgentGuide()).map((x) => [x.item.id, x.item.num]));
    const rows: FeedbackRow[] = ((fb ?? []) as {
      id: string; created_at: string; agent_id: string | null; guide: string; item_id: string;
      item_title: string; helpful: boolean; comment: string | null; reviewed: boolean;
    }[]).map((r) => ({
      id: r.id,
      created_at: r.created_at,
      agent: (r.agent_id && nameOf.get(r.agent_id)) || "Unknown",
      guide: r.guide,
      itemId: r.item_id,
      num: numOf.get(r.item_id) ?? "",
      title: r.item_title,
      helpful: r.helpful,
      comment: r.comment,
      reviewed: r.reviewed,
    }));
    return (
      <div>
        <h2 className="page-title flex items-center gap-2 mb-3">
          Audit log <HelpLink to="a-feedback" />
        </h2>
        <AuditTabs active="feedback" unreviewed={unreviewed ?? 0} />
        <AuditFeedback rows={rows} showAll={showAll} error={fbErr ? "Feedback isn't available yet. Run the latest database update (0017) first." : undefined} />
      </div>
    );
  }

  let query = supabase
    .from("audit_log")
    .select("*", { count: "exact" })
    .order("ts", { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

  if (params.agent && params.agent !== "all") query = query.eq("agent_id", params.agent);
  if (params.project && params.project !== "all") query = query.eq("project_id", params.project);

  const [{ data: rows, count }, { data: agents }, { data: projects }] = await Promise.all([
    query,
    supabase.from("agents").select("*").order("name"),
    supabase.from("projects").select("*").order("name"),
  ]);

  return (
    <div>
      <h2 className="page-title flex items-center gap-2 mb-3">
        Audit log <HelpLink to="audit-log" />
      </h2>
      <AuditTabs active="changes" unreviewed={unreviewed ?? 0} />
      <AuditClient
      rows={(rows as AuditLogRow[]) ?? []}
      total={count ?? 0}
      page={page}
      pageSize={PAGE_SIZE}
      agents={(agents as Agent[]) ?? []}
      projects={(projects as Project[]) ?? []}
      agentFilter={params.agent || "all"}
      projectFilter={params.project || "all"}
    />
    </div>
  );
}
