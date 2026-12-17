# GSA Timesheet — go-live setup

Everything that can be built without your accounts has been built: the full
Next.js app (timesheet grid, agents, projects, reports/CSV export, audit
log, settings, Google sign-in) and the complete Supabase database schema
with row-level security. What's left is account creation and a handful of
values only you can provide — there's no more code to write to reach a
working live site.

Total hands-on time: roughly 30–45 minutes.

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project (the
   Free tier works to start — see the go-live plan doc for the Free vs Pro
   tradeoff, mainly backups). On the creation form's **Security** section:
   leave **Enable Data API** checked (required), uncheck **Automatically
   expose new tables** (the migrations below grant access explicitly
   instead, matching the RLS policies), and check **Enable automatic RLS**
   as a free safety net for any table added later outside these migrations.
2. In **Project Settings → API**, copy:
   - `Project URL` → this is `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. In the Supabase SQL Editor, run the migration files **in order**:
   - `supabase/migrations/0001_schema.sql`
   - `supabase/migrations/0002_rls.sql`
   - `supabase/migrations/0003_seed.sql` — **edit the two placeholder values
     at the top first**: your real Workspace domain and your real admin
     email. Without this step nobody can sign in.
   - `supabase/migrations/0004_drop_rates.sql` — removes the rates feature
     (table + policies) entirely, per later decision; skip this one only if
     you're setting up before that change and want rates for some reason.
   - `supabase/migrations/0005_timesheet_view.sql` — adds the per-agent
     Month/Week timesheet view preference.
   - `supabase/migrations/0006_agent_timezone.sql` — adds the per-agent
     timezone (set by an admin on the Team page) and a guard trigger so only
     admins can change role/active/timezone/name/email. Entries stay on the
     agent's local wall clock; the timezone is what converts them to UTC in
     reporting. Run it **before** deploying the matching code.
   - `supabase/migrations/0007_project_allocations.sql` — adds per-agent,
     per-project hour allocations (the campaign countdown) and the
     `agent_project_totals` function behind it. Run **before** deploying.
   - `supabase/migrations/0008_invoicing.sql` — adds the Invoicing feature's
     tables (private per-admin hourly rates, a record of exported invoices)
     and aggregate functions (also used by the agents' My Summary page). Run
     **before** deploying. Rates are admin-private and are deliberately not
     exposed in the `reporting` schema.
   - `supabase/migrations/0009_allocations.sql` — flexible hours-remaining:
     allocations with a top-up ledger, counting windows, close/renew and
     weekly/monthly caps. Copies any existing single-number allocation across
     (nothing is lost) and replaces it in the app. Run **before** deploying.
   - `supabase/migrations/0010_hours_aggregates.sql` — database-side hour
     totals so the Overview, Agents, Projects and Reports pages stay correct
     past the API's 1,000-row limit. Functions only; run **before** deploying.
   - `supabase/migrations/0011_unassign_keeps_hours.sql` — unassigning an agent
     keeps their logged hours: a guard trigger stops non-admins editing hours on
     projects they're no longer assigned to, plus a per-project/agent hours
     aggregate for the admin campaign table. No data changes. Run **before**
     deploying.
   - `supabase/migrations/0012_uk_time_storage.sql` — hours are stored in UK
     time (BST/GMT handled automatically) while agents type and see their own
     local time. Set every agent's timezone on the Team page **first**, then run
     this **before** deploying: existing hours (typed in each agent's own time)
     are converted once, with a backup in `timesheet_entries_pre_uk`. Agents with
     no timezone are treated as UK. After it, re-run
     `supabase/reporting_views_utc.sql` if the `reporting` schema exists.
   - `supabase/migrations/0013_assign_hours.sql` — Assign Hours: per-campaign
     week schedules, weekly hours per agent, admin-only cell colours, and the
     "hours changed" flag for agents. New tables only; logged hours and the old
     allocation tables are untouched (the old allocation feature is removed from
     the app, its data is kept). Run **before** deploying.
   - `supabase/migrations/0014_hour_week_logged.sql` — hours logged inside each
     Assign Hours week (UK dates), for the hours-left strip, the Assigned Hours
     page and the admin table. One function and one index; no data changes. Run
     **before** deploying.
   - `supabase/migrations/0015_lead_bonuses_and_groups.sql` — lead bonuses
     (rate per lead, per agent per campaign per week, currency per campaign),
     a `lead_date` on every lead (existing leads are back-filled), and campaign
     groups for Reports. Additive; no existing data is changed. Run **before**
     deploying.
   - `supabase/migrations/0016_hour_budget_restrictions.sql` — optional "stay
     within schedule" restriction per agent per campaign (Assign Hours and Lead
     Bonuses -> Restrictions). New table plus a database check on timesheet
     entries. Nothing changes for anyone until a restriction is switched on.
     Run **before** deploying.
   - `supabase/migrations/0017_guide_contacts.sql` — the Help guide: two new
     roles ("head admin", "head technical" — display/contact only), a function
     that lets signed-in users read who holds them, and a table for the
     "Was this helpful?" feedback (Audit log -> Feedback). Additive. Run
     **before** deploying.
   - `supabase/migrations/0018_admin_lead_dates.sql` — lets an admin move any
     lead to any date (also in a past month); the lead then belongs to the
     month of its new date. Agents stay limited to the lead's own month.
     Replaces one database function; nothing else changes. Run **before**
     deploying.
   - `supabase/migrations/0019_language.sql` — adds the per-person display
     language (`agents.language`, default `en`). Run **before** deploying.
   - `supabase/migrations/0020_guide_editor.sql` — the in-app guide editor: a
     table that keeps every edit admins make to guide wording (nothing is ever
     overwritten) and a table for screenshots attached to guide tasks. Additive.
     Run **before** deploying.
   - `supabase/migrations/0021_default_view_hours_per_day.sql` — Settings now has
     "Hours per working day" and "Default timesheet view"; this seeds the hours
     from the old work day and makes new agents start on the default view.
     Safe to run before or after deploying.
   - *(Optional, only if the read-only `reporting` schema exists)*
     `supabase/reporting_views_utc.sql` — adds `timezone`, `agent_timezone`
     and `starts_at_utc` to the reporting views.

## 2. Create a Google OAuth client (for Workspace sign-in)

1. In [Google Cloud Console](https://console.cloud.google.com), create (or
   reuse) a project, then **APIs & Services → Credentials → Create
   Credentials → OAuth client ID** (type: Web application).
2. Authorized redirect URI: use the callback URL Supabase shows you in
   **Authentication → Providers → Google** (looks like
   `https://<your-project>.supabase.co/auth/v1/callback`).
3. Copy the generated Client ID and Client Secret into Supabase's Google
   provider settings (**Authentication → Providers → Google**) and enable it.
4. In the same Google Cloud project, if you want to *require* the Workspace
   domain at the Google consent-screen level too (belt-and-braces, on top of
   the domain check already enforced in the database), restrict the OAuth
   consent screen to your internal Workspace organization.

## 3. Set environment variables

Copy `.env.example` to `.env.local` for local development, and set the same
three values as **Environment Variables** in the Vercel project (Production
+ Preview):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_WORKSPACE_DOMAIN=yourcompany.com
```

## 4. Deploy to Vercel

1. Push this project to a GitHub repo (or upload it directly in the Vercel
   dashboard).
2. In Vercel, **Add New Project**, import the repo, set the three
   environment variables from step 3, and deploy. Framework preset
   (Next.js) is auto-detected — no build config changes needed.
3. Once deployed, go back to Supabase → **Authentication → URL
   Configuration** and set the **Site URL** and **Redirect URLs** to your
   Vercel domain (e.g. `https://timesheet.yourcompany.com/auth/callback` and
   the bare domain), otherwise Google will redirect back to `localhost`.

## 5. Try it

1. Visit the deployed URL, sign in with the admin email you put in
   `admin_emails` (step 1). You should land on **Overview** with the admin
   nav.
2. Add a project or two (**Projects** page), assign agents to them.
3. Have a couple of agents sign in — they'll appear automatically on the
   **Agents** page as `agent` role the moment they first sign in.
4. Log a few hours on **My Timesheet**, confirm **Reports → Export CSV**
   and **Audit log** are populating.

## What was deliberately simplified vs. the HTML prototype

- **Audit log entries are per bulk action, not per cell.** Selecting 20
  timesheet slots and assigning them to a project logs one audit row
  ("Project X × 20 slot(s)"), not 20 separate rows. This keeps the audit
  table from exploding on ordinary use; say the word if you'd rather have
  per-cell granularity.
- **Adding a brand-new agent happens by them signing in**, not through an
  "Add agent" form in the app — matches the decided model (you provision the
  email on Google Workspace; they appear here on first login). You *can*
  pre-approve an email as admin, and manage allowed domains, from the
  **Settings** page without touching SQL again after initial setup.
- **Historical data import**: not started — you mentioned you'll provide
  the historical spreadsheet later. Once you have it, send it over and it
  can be loaded straight into `timesheet_entries` and `leads` via a one-off
  script against the Supabase database.
- **Rates were removed entirely** (by decision, not oversight) — no rates
  table, no rate UI, no Rate/Amount columns in the CSV export. If a rates
  feature ever comes back, it'd need to be rebuilt from scratch.

Everything else — the Overview page's zoomable bar/pie project chart and
daily-hours line chart, the "N projects" / Project Summary / Leads buttons
and their modals, the per-timesheet view-window editor, and the Agents/
Projects/Reports tabs (search, active/archived toggle, assigned-agent and
assigned-project modals with links, Archive vs. permanent Delete) — now
matches the prototype's behaviour.

## Beyond the prototype

- **Week view on the Timesheet page.** Agents can toggle between Month and
  Week; the choice is saved per agent (so it sticks next time they sign in).
  Week view inherits the same view-window hours as Month view, just over 7
  days instead of the whole month. Project Summary's own nav matches
  whichever mode the grid was in when you opened it; Leads stays scoped to
  the calendar month either way (there's no weekly lead-tracking concept in
  the data model).
- **App-wide busy overlay.** Any in-flight save (assigning cells, editing a
  lead, archiving a project, etc.) now dims the screen and shows a spinner
  until it resolves, so you can't fire off a second action while the first
  is still in flight. One shared mechanism (`src/components/BusyOverlay.tsx`)
  drives this everywhere rather than each page having its own.

- **Export formats (no SQL).** Every export now has an Excel / PDF / Both
  selector (Both downloads as one zip). Hours schedule, Reports and the
  Invoicing grid gained PDF; Lead bonuses / Number of leads gained Excel
  (with a choice of number of leads, rate and bonus, or all). The audit-log
  export stays Excel only. The per-agent invoice PDF is unchanged.

- **Help guide (SQL 0017 first).** New **Help** tab for everyone: the Agent
  guide (task list, search, step-by-step tasks, troubleshooting, glossary, who
  to contact, what's new), "?" buttons on My Timesheet / My Summary / Schedule
  that jump to the matching task, a "Was this helpful?" question on every task
  (answers land in **Audit log -> Feedback**), and **Download PDF**. Agents can
  only download the Agent guide (enforced on the server); every download is
  logged in the Audit log as `guide_download`. Set who the contacts are under
  **Agents -> Guide contact** (Head admin / Head technical); the guide's
  "Who to contact" updates by itself. The guide's text lives in
  `src/lib/guide/agentGuide.ts`. **Rule: every app update also updates the
  guide** (edit that file, add a line to `news`, bump `updated`/`version`).

- **Admin guide (no SQL).** Admins also get the **Admin guide** on the Help
  tab, in a **Simple** and a **Detailed** edition (drop-downs at the top; the
  Detailed edition adds the developer handover: architecture, accounts,
  environment variables, all migrations, Google sign-in, deploying, backups,
  support). **Download PDF** lets an admin pick the edition. Agents never
  receive any Admin-guide content, and the server refuses their PDF request.
  The text lives in `src/lib/guide/adminGuide.ts` (tasks, troubleshooting,
  glossary) and `src/lib/guide/adminDeveloper.ts` (handover). Each task has full
  `steps` for the Detailed edition and short `simple` steps for the Simple
  edition (which also keeps only warnings and drops the handover). **Same
  rule:** a change to an admin page updates `adminGuide.ts` (and a new SQL file
  or hosting change updates `adminDeveloper.ts`), with a `news` line.
- **Delete warning (no SQL).** Deleting an agent or campaign that has logged
  hours now says clearly that genuine, accurate hours mean **Archive**, not
  Delete. Behaviour is otherwise unchanged (there is no hard block).

## What's still genuinely a decision, not a default

- Whether to keep this on Vercel's free Hobby tier long-term or fold it
  into another Vercel Pro team — see the go-live plan doc's cost section.
  Hobby's ToS is non-commercial-use only, so this is a build/launch-phase
  arrangement rather than a permanent answer; nothing about the app itself
  needs to change either way.
- Supabase Free vs Pro — Free has zero backups, which is the main reason
  Pro ($25/mo) was recommended once this is real payroll-adjacent data.

- **Language (SQL 0019 first).** A **Language** drop-down in the top bar lets
  each person choose English, French, German, Spanish, Italian, Portuguese or
  Dutch; an admin can also set anyone's under **Agents -> Language**. It only
  changes that person's own screen. The text is translated in the browser from
  the dictionaries in `src/lib/i18n/dictA.ts`, `dictB.ts`, `dictC.ts` (one row
  per phrase: English, fr, de, es, it, pt, nl). A phrase with no row simply
  stays English, so **when you add or change screen text, add a row there**.
  Translations are first-draft quality. Help guides, PDFs and Excel exports are
  not translated yet.

- **Admin lead dates (SQL 0018 first).** In an agent's timesheet, **Leads**,
  an admin can set any date on a lead; the lead moves to that date's month and
  the audit entry shows the move. Agents are unchanged.

- **PDF contents and bookmarks.** The guide PDFs now have a clickable
  contents page and a bookmark panel.

- **Guide editor and screenshots (SQL 0020 first).** On **Help**, every task
  has **Edit this task** for admins: a form for the wording (title, where,
  summary, steps, short steps, what you should see, mistakes, callouts), a bold
  button, an optional "Mark as new" line for What's new, a **History** tab with
  Restore, and **Reset to original text**. The **Screenshots** tab takes a
  pasted or chosen picture, lets the admin mark it up (arrow, box, blur, numbered
  marker), compresses it under 2 MB and shows it half width under the steps, in
  the app and in the PDF. Admin-guide edits and pictures are visible to admins
  only (database rules). Edited wording lives in the database and overrides the
  text in `src/lib/guide/*.ts` until it is reset. Not included yet: adding,
  deleting or reordering whole tasks; translated guides.
