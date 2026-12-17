import type { GuideItem, Block } from "./types";

// Developer handover section of the Admin guide (detailed edition only).
// Written for two readers at once: a developer taking the app over, and an admin
// with no technical background who needs to know what exists and who to call.
// Facts here must match SETUP.md and supabase/migrations; update both together.

function d(
  id: string,
  title: string,
  where: string,
  summary: string,
  blocks: Block[],
  o: { keywords?: string[]; callouts?: GuideItem["callouts"]; who?: string } = {}
): GuideItem {
  return {
    id,
    num: "",
    who: o.who ?? "Developer, or the Head technical contact",
    title,
    where,
    summary,
    keywords: o.keywords ?? [],
    steps: [],
    blocks,
    callouts: o.callouts,
  };
}

export const developerItems: GuideItem[] = [
  d(
    "d-brief",
    "One-page hand-over brief",
    "This guide",
    "Everything a new owner needs on one page. Start here.",
    [
      { t: "p", text: "**What it is.** GSA Timesheet is a web app where telemarketing agents log their working hours and leads, and admins schedule hours, run reports and create invoices. It is used every day, so treat every change as a change to a live system." },
      { t: "p", text: "**How it is built.** A Next.js website hosted on Vercel, with all data and sign-in held by Supabase (a hosted Postgres database). Code lives in a GitHub repository. Staff sign in with their Google Workspace account." },
      { t: "h", text: "The five things to know" },
      {
        t: "list",
        ordered: true,
        items: [
          "**Code and data are separate.** Deploying code never changes data. Database changes are SQL files in the repository (folder `supabase/migrations`) that are run by hand in the Supabase SQL editor.",
          "**Run the SQL first, then deploy the matching code.** The app expects the new tables and functions to exist. Deploying first makes pages fail until the SQL is run.",
          "**Security lives in the database.** Every table has row level security. The app only ever uses the public (anon) key plus the signed-in person's session, so what a person can see is decided by the database, not the page.",
          "**Times are stored in UK time.** Agents type and see their own time zone; the database converts it. Reports, invoices and weekly schedules all count on UK dates.",
          "**Every change is audited.** Hours, leads, roles, schedule changes and guide downloads are written to the Audit log. Do not bypass it when changing data by hand.",
        ],
      },
      { t: "h", text: "Your first hour" },
      {
        t: "list",
        ordered: true,
        items: [
          "Get access to the four accounts in 'Accounts and who owns what' (GitHub, Vercel, Supabase, Google Cloud).",
          "Open the live site, sign in as an admin and click through every sidebar page.",
          "Open Vercel and find the latest deployment. Check it is green.",
          "Open Supabase and look at **Table Editor** (read only; do not edit rows by hand yet).",
          "Read 'Backups and restoring' and confirm a recent backup exists.",
        ],
      },
    ],
    { keywords: ["handover", "hand over", "overview", "new owner", "takeover", "leaving"] }
  ),

  d(
    "d-architecture",
    "How the pieces fit together",
    "Architecture",
    "A picture of the services behind the app and what each one does.",
    [
      {
        t: "layers",
        layers: [
          { label: "People", nodes: [{ title: "Agents and admins", sub: "Any web browser" }] },
          { label: "The website", nodes: [{ title: "Vercel", sub: "Hosts and runs the Next.js app; rebuilds on every GitHub change" }] },
          {
            label: "Data and sign-in",
            nodes: [
              { title: "Supabase Auth", sub: "Sign-in sessions; hands off to Google" },
              { title: "Supabase Postgres", sub: "All data, row level security, SQL functions" },
            ],
          },
          { label: "Outside services", nodes: [{ title: "Google Workspace", sub: "Who the staff are" }, { title: "GitHub", sub: "The code, and the trigger for deploys" }] },
        ],
        links: [
          "HTTPS requests",
          "Reads and writes, as the signed-in person",
          "Sign-in with Google; code pushed to GitHub",
        ],
      },
      { t: "h", text: "What each service does" },
      {
        t: "table",
        head: ["Service", "Job", "If it is down"],
        widths: [1.2, 2.6, 2],
        rows: [
          ["Vercel", "Builds and serves the website. Holds the three environment variables.", "Nobody can open the app. Data is safe."],
          ["Supabase", "Stores every table, runs sign-in, enforces who can see what.", "The app loads but shows errors, and nobody can sign in."],
          ["Google Workspace / Cloud", "Proves who someone is when they click Sign in with Google.", "Nobody new can sign in. People already signed in keep working until their session ends."],
          ["GitHub", "Holds the code history. A change here makes Vercel deploy.", "No new deploys. The live app is unaffected."],
        ],
      },
      { t: "h", text: "Technology" },
      {
        t: "list",
        items: [
          "Next.js 16 (App Router) and React 19, written in TypeScript, styled with Tailwind CSS 4.",
          "Supabase: Postgres, Auth and row level security. The app talks to it with the `@supabase/ssr` and `supabase-js` libraries.",
          "PDF files are built in the app with `pdf-lib`; Excel files with a small built-in writer. There is no separate server or job runner.",
        ],
      },
    ],
    { keywords: ["architecture", "diagram", "stack", "vercel", "supabase", "how it works"] }
  ),

  d(
    "d-accounts",
    "Accounts and who owns what",
    "GitHub, Vercel, Supabase, Google",
    "The services the app depends on and where to find each one.",
    [
      {
        t: "table",
        head: ["Service", "Where to find it", "What you can do there", "Owner login"],
        widths: [1, 2, 2.6, 1.6],
        rows: [
          ["GitHub", "Repository `gsa-timesheet`", "Read the code; upload a change; see history.", "Record here"],
          ["Vercel", "Project `gsa-timesheet`", "See deployments, roll back, edit environment variables, view logs.", "Record here"],
          ["Supabase", "The project named in the Project URL", "Run SQL, view tables, manage sign-in, restore backups.", "Record here"],
          ["Google Cloud Console", "APIs & Services > Credentials", "Edit the OAuth client used for Sign in with Google.", "Record here"],
          ["Google Workspace admin", "admin.google.com", "Create and remove staff email addresses.", "Record here"],
        ],
      },
      { t: "p", text: "The **Owner login** column is for the company to fill in: which company-owned account holds each service. Keep these logins owned by GSA, not by one person, so access survives staff changes." },
    ],
    { keywords: ["accounts", "owner", "logins", "access", "credentials"], callouts: [{ kind: "warning", text: "Never paste passwords or secret keys into this guide, an email or a chat. Record where they are stored, not what they are." }] }
  ),

  d(
    "d-env",
    "Environment variables",
    "Vercel > Project > Settings > Environment Variables",
    "The three settings the app needs. Names only: the values live in Vercel.",
    [
      {
        t: "table",
        head: ["Name", "What it is", "Where to get it"],
        widths: [2.4, 2.4, 2.4],
        rows: [
          ["NEXT_PUBLIC_SUPABASE_URL", "The address of the Supabase project.", "Supabase > Project Settings > API > Project URL"],
          ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "The public key the app uses. It is safe in the browser because row level security protects the data.", "Supabase > Project Settings > API > anon public key"],
          ["NEXT_PUBLIC_WORKSPACE_DOMAIN", "The Google Workspace domain people sign in with (for example the company domain).", "The company's Google Workspace domain"],
        ],
      },
      { t: "p", text: "Set all three for **Production** and **Preview**. After changing one, redeploy: open **Deployments**, choose the latest, and use **Redeploy**." },
      { t: "p", text: "The app does not use the Supabase service-role (secret) key anywhere. If you ever find it in the code or in Vercel, treat that as a mistake and remove it." },
    ],
    { keywords: ["env", "environment", "settings", "keys", "variables", "supabase url"] }
  ),

  d(
    "d-database",
    "The database in plain terms",
    "Supabase > Table Editor",
    "What each table holds and the rules that protect it.",
    [
      {
        t: "table",
        head: ["Table", "Holds"],
        widths: [2, 5],
        rows: [
          ["agents", "One row per person who has signed in: name, email, role (agent or admin), active/archived, time zone, guide contact role."],
          ["projects, project_agents", "Campaigns, and which agents are assigned to which."],
          ["timesheet_entries", "Every half-hour of logged time: who, which campaign, the real instant, and the UK date and slot."],
          ["leads, lead_types", "Leads logged against a month, and the types agents can choose."],
          ["hour_weeks, hour_assignments, hours_flags", "Assign Hours: each campaign's weeks, the hours given per agent per week, and the 'hours changed' flag agents see."],
          ["hour_restrictions", "The optional 'stay within schedule' block per agent per campaign."],
          ["lead_bonus_settings, lead_bonus_rates", "Currency per campaign, and the bonus per lead per agent per week."],
          ["project_groups, project_group_members", "Campaign groups used in Reports."],
          ["invoice_rates, invoices", "Private hourly rates per admin, and the record of invoice numbers issued."],
          ["audit_log", "Every change, with who made it, when, and the old and new value."],
          ["settings, allowed_domains, admin_emails", "Hours per working day and the default timesheet view (hours_per_day, default_view_window), which domains may sign in, and which emails become admins on first sign-in."],
          ["guide_feedback", "'Was this helpful?' answers from the Help guide (Audit log > Feedback)."],
          ["guide_edits, guide_images", "Admins' in-app edits to guide wording (every version kept) and the screenshots attached to guide tasks (stored as base64 text, up to 2 MB each)."],
          ["allocations, allocation_entries", "The retired 'hours remaining' feature. Kept for history, no longer used by the app."],
        ],
      },
      { t: "h", text: "Rules the database enforces on its own" },
      {
        t: "list",
        items: [
          "**Row level security** on every table: agents see only their own rows; admins see everything.",
          "**Allowed domains.** A trigger refuses sign-ups from any domain not listed in Settings.",
          "**Protected fields.** A guard trigger (`agents_guard`) stops anyone except an admin changing role, active status, time zone, name, email or contact role.",
          "**Frozen hours.** An agent unassigned from a campaign can still see their hours but can no longer change them.",
          "**UK time.** Every entry's UK date and slot are derived from its real instant by a trigger.",
          "**Restrictions.** When switched on for an agent and campaign, a check refuses hours beyond that week's assigned total.",
          "**The 1,000-row limit.** Supabase returns at most 1,000 rows per request, so totals are counted by SQL functions, not by downloading rows.",
        ],
      },
    ],
    { keywords: ["tables", "schema", "rls", "row level security", "triggers", "postgres", "data model"] }
  ),

  d(
    "d-migrations",
    "Database changes (migrations) and the run order",
    "supabase/migrations",
    "All 17 SQL files, what each one does, and the rule for running them.",
    [
      { t: "p", text: "A **migration** is a SQL file that changes the database. They are numbered and must be run **in order**, once each, in the Supabase **SQL Editor**. The live database should have 0001 to 0020 applied (0018 to 0020 are the newest)." },
      {
        t: "table",
        head: ["File", "What it does"],
        widths: [2.6, 5],
        rows: [
          ["0001_schema", "Core tables."],
          ["0002_rls", "Row level security, and the trigger that creates a person's row on first Google sign-in."],
          ["0003_seed", "Allowed domain and first admin emails (edited with the real values before running)."],
          ["0004_drop_rates", "Removed an early rates feature."],
          ["0005_timesheet_view", "Saves each agent's Month or Week view choice."],
          ["0006_agent_timezone", "Per-agent time zone, and the guard on protected fields."],
          ["0007_project_allocations", "Per-agent campaign allocations (later replaced)."],
          ["0008_invoicing", "Invoicing: private rates, issued-invoice record, and total functions."],
          ["0009_allocations", "Flexible hours remaining (since retired)."],
          ["0010_hours_aggregates", "Database-side totals so pages stay correct beyond 1,000 rows."],
          ["0011_unassign_keeps_hours", "Unassigning an agent freezes, but keeps, their hours."],
          ["0012_uk_time_storage", "One-off conversion to UK time storage. Keeps a backup table, timesheet_entries_pre_uk."],
          ["0013_assign_hours", "Assign Hours: weeks, weekly hours, 'hours changed' flag (it also created a hour_colours table for a cell-colour brush that has since been removed; the table is now unused)."],
          ["0014_hour_week_logged", "Hours logged inside each Assign Hours week."],
          ["0015_lead_bonuses_and_groups", "Lead bonuses, lead dates and campaign groups."],
          ["0016_hour_budget_restrictions", "Optional 'stay within schedule' restriction."],
          ["0017_guide_contacts", "Head admin and Head technical roles, and the guide feedback table."],
          ["0018_admin_lead_dates", "Admins may move a lead to any date; the lead follows its date into that month."],
          ["0019_language", "Display language per person (agents.language)."],
          ["0020_guide_editor", "The in-app guide editor: edit history (guide_edits) and screenshots (guide_images)."],
        ],
      },
      { t: "h", text: "How to run a new migration" },
      {
        t: "list",
        ordered: true,
        items: [
          "Open the Supabase project and choose **SQL Editor** in the left menu.",
          "Click **New query**, paste the whole SQL file and click **Run**.",
          "Read the result. **Success. No rows returned** is normal. Any red error means stop and do not deploy.",
          "Only then upload the matching code to GitHub so Vercel deploys it.",
        ],
      },
      { t: "p", text: "Migrations are written to be safe to re-run and to add rather than remove. The exception is the early ones (0004, 0012), which are already applied and must not be run again." },
    ],
    {
      keywords: ["migration", "sql", "supabase", "run order", "database change", "deploy"],
      callouts: [{ kind: "warning", text: "SQL first, then code. Deploying code that expects a table or function that is not there breaks pages for every user until the SQL is run." }],
    }
  ),

  d(
    "d-google",
    "Google sign-in setup",
    "Google Cloud Console and Supabase",
    "How sign-in with Google is wired, and what to fix when it breaks.",
    [
      { t: "h", text: "How it fits together" },
      { t: "p", text: "Clicking **Sign in with Google** sends the person to Google through Supabase Auth. Google sends them back to the Supabase callback address, Supabase starts a session, and the app's `/auth/callback` page takes them in. The app asks Google to show only the company domain (`hd`), and the database separately refuses any domain not listed in Settings." },
      { t: "h", text: "Setting it up from scratch" },
      {
        t: "list",
        ordered: true,
        items: [
          "In **Google Cloud Console**, open **APIs & Services > Credentials** and create an **OAuth client ID** of type **Web application**.",
          "In Supabase, open **Authentication > Providers > Google**. Copy the **callback URL** shown there.",
          "Paste that callback URL into the OAuth client's **Authorized redirect URIs** in Google.",
          "Copy the Google **Client ID** and **Client secret** into the Supabase Google provider and switch it on.",
          "In Supabase, open **Authentication > URL Configuration**. Set **Site URL** to the live address and add `https://<live address>/auth/callback` to **Redirect URLs**.",
          "Optional: restrict the Google consent screen to **Internal** so only the company's own accounts can use it.",
        ],
      },
      { t: "h", text: "If sign-in breaks" },
      {
        t: "table",
        head: ["What people see", "Likely cause", "Fix"],
        widths: [2.3, 2.5, 3],
        rows: [
          ["Sign-in sends people to localhost", "Site URL or Redirect URLs in Supabase are wrong.", "Correct them under Authentication > URL Configuration."],
          ["'Sign-in failed, your account may not be on an allowed domain'", "Their email domain is not in Settings > Allowed sign-in domains.", "Add the domain in the app's Settings page."],
          ["Google shows 'redirect_uri_mismatch'", "The callback URL in Google differs from Supabase's.", "Copy the callback URL from Supabase again into Google."],
          ["Everyone suddenly fails", "The Google client secret was changed or expired.", "Paste the current secret into the Supabase Google provider."],
        ],
      },
    ],
    { keywords: ["google", "oauth", "login", "sign in", "workspace", "redirect"] }
  ),

  d(
    "d-deploy",
    "Deploying a change",
    "GitHub and Vercel",
    "The two ways to ship an update, how to check it worked, and how to undo it.",
    [
      { t: "p", text: "Vercel watches the GitHub repository. Any change to the main branch builds and, if the build passes, goes live within a few minutes. A change that fails to build is **not** published; the old version keeps running." },
      { t: "h", text: "Way 1: upload files (no Git needed)" },
      {
        t: "list",
        ordered: true,
        items: [
          "Unzip the update on your computer.",
          "On GitHub, open the repository, click **Add file > Upload files**, and drag in the changed folders (`src`, `supabase`, and `SETUP.md`). Do not upload `package.json` unless the update says so.",
          "Write a short message and choose **Commit changes** to the main branch.",
        ],
      },
      { t: "h", text: "Way 2: Git" },
      {
        t: "code",
        text: "git pull\n# make the change\ngit add -A\ngit commit -m \"Describe the change\"\ngit push",
      },
      { t: "h", text: "Check it worked" },
      {
        t: "list",
        ordered: true,
        items: [
          "In Vercel, open **Deployments**. The newest one should say **Ready**. If it says **Error**, open it and read the build log.",
          "Open the live site and test the page that changed.",
          "In Vercel, **Logs** shows runtime errors if something misbehaves.",
        ],
      },
      { t: "h", text: "Undoing a bad deploy" },
      { t: "p", text: "In Vercel, open **Deployments**, find the last good one, open its menu and choose **Promote to Production** (or **Instant Rollback**). This takes seconds and does not touch the database. If the bad release came with SQL, the rollback does not undo that SQL; check the migration was additive before rolling back." },
    ],
    {
      keywords: ["deploy", "github", "vercel", "upload", "rollback", "release", "update"],
      callouts: [{ kind: "warning", text: "Every app update must also update the guides: edit the guide files in `src/lib/guide`, add a line to the What's new list and change the version and date. Admins can also edit wording inside the app (Help > Edit this task); those edits are stored in the database and sit on top of the text in the code, so a task an admin has edited shows their version until someone uses Reset to original text." }],
    }
  ),

  d(
    "d-backups",
    "Backups and restoring",
    "Supabase",
    "How to make sure the data can be recovered, and what to do after a loss.",
    [
      { t: "p", text: "The code is safe in GitHub. The **data** lives only in Supabase, so backups matter. What Supabase keeps automatically depends on the plan: the free plan has no automatic backups, and paid plans keep daily backups for a limited time. Check the current figures in Supabase's documentation and in **Database > Backups** for this project." },
      { t: "h", text: "What to do now" },
      {
        t: "list",
        ordered: true,
        items: [
          "Open Supabase, then **Database > Backups**, and note what plan and retention applies.",
          "If there are no automatic backups, take a manual copy on a schedule (at least monthly, and always before a risky migration): in the **Table Editor** export the key tables (`timesheet_entries`, `leads`, `agents`, `projects`, `project_agents`, `hour_weeks`, `hour_assignments`, `invoices`, `audit_log`) as CSV, or use the `pg_dump` tool with the project's connection string.",
          "Store copies somewhere owned by the company, not on a personal computer.",
        ],
      },
      { t: "h", text: "Restoring" },
      {
        t: "list",
        ordered: true,
        items: [
          "Work out what was lost and when. Do not make more changes to the damaged database until you have decided how to restore.",
          "If a backup is listed under **Database > Backups**, use **Restore** on the right one. This replaces the current data with the backup, so anything entered since is lost.",
          "If you only have CSV or `pg_dump` copies, restore into a **new** Supabase project first, check the data, then point the three environment variables at the new project and redeploy.",
          "After any restore, sign in as an admin and check Overview totals and a recent timesheet against what you expect.",
        ],
      },
      { t: "p", text: "Try a restore into a spare project once, before you ever need one. A backup that has never been restored is only a hope." },
    ],
    { keywords: ["backup", "restore", "recover", "disaster", "data loss", "pg_dump", "export"] }
  ),

  d(
    "d-limits",
    "Things that surprise people",
    "Design notes",
    "Behaviour that looks odd until you know the reason.",
    [
      {
        t: "table",
        head: ["What you notice", "Why"],
        widths: [2.6, 4.6],
        rows: [
          ["An agent's hours appear at a different clock time for an admin", "Agents type in their own time zone; entries are stored as a real instant and shown on UK dates for reports. Set each agent's time zone on the Agents page."],
          ["A week in Assign Hours is not a calendar week", "Assign Hours weeks are created Monday to Friday, with editable dates. An agent's My Summary week runs Monday to Sunday. They are different things."],
          ["An unassigned agent still appears in Assign Hours", "Their earlier hours, bonuses or leads are kept and still shown, marked Unassigned."],
          ["Totals are right even over 1,000 entries", "Totals are counted in SQL, not by downloading rows."],
          ["Deleting an agent deletes their hours", "Deleting cascades. Archive instead; the app warns before a delete."],
          ["Adding a person does not exist as a form", "People appear the first time they sign in with a Workspace account."],
        ],
      },
    ],
    { keywords: ["quirks", "gotchas", "why", "weird", "design notes", "limits"] }
  ),

  d(
    "d-support",
    "Support routes and who owns the app",
    "Who to call",
    "Who answers which kind of question, and where to escalate.",
    [
      {
        t: "table",
        head: ["Problem", "First stop", "Then"],
        widths: [2.6, 2.4, 2.4],
        rows: [
          ["An agent's hours, schedule or campaign question", "Head admin", "The agent's team lead"],
          ["App not loading, errors, wrong totals, something broken", "Head technical", "Vercel and Supabase status pages and support"],
          ["Cannot sign in", "Head technical (see Google sign-in setup)", "Google Workspace admin"],
          ["Need a new Workspace email", "Google Workspace admin", "-"],
          ["Data lost or damaged", "Head technical: see Backups and restoring", "Supabase support"],
        ],
      },
      { t: "p", text: "The current Head admin and Head technical are named under **Who to contact** in this guide; they update by themselves when the roles are reassigned on the Agents page." },
      { t: "p", text: "**Ownership.** Whoever holds the Head technical role owns the app day to day: they run SQL, deploy updates and keep the guides current. If that person leaves, give the role to the next owner on the Agents page, hand over the four accounts and this section, and update the Owner login column in 'Accounts and who owns what'." },
    ],
    { keywords: ["support", "escalate", "owner", "contact", "who to call", "responsible"] }
  ),
];
