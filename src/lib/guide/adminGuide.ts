import { developerItems } from "./adminDeveloper";
import { numberGuide, toSimple, type Callout, type Guide, type GuideItem } from "./types";

// GSA Timesheet: Admin Guide. One source for both editions: the detailed guide is
// written here in full, and the simple edition is derived from it (each task's
// short `simple` steps plus its warnings; see toSimple). Admin-only: agents never
// receive this content. Every app update must also update this file: edit the
// task, add a `news` line and bump `updated` (and `version` for a real release).

const WHO = "Admins";

type Opts = {
  simple?: string[];
  intro?: string[];
  see?: string;
  mistakes?: string[];
  callouts?: Callout[];
  keywords?: string[];
  who?: string;
  addedOn?: string;
};

function t(id: string, title: string, where: string, summary: string, steps: string[], o: Opts = {}): GuideItem {
  return {
    id,
    num: "",
    who: o.who ?? WHO,
    title,
    where,
    summary,
    keywords: o.keywords ?? [],
    intro: o.intro,
    steps,
    simple: o.simple,
    see: o.see,
    mistakes: o.mistakes,
    callouts: o.callouts,
    addedOn: o.addedOn,
  };
}

const start: GuideItem[] = [
  t(
    "a-map",
    "Find your way around",
    "Sidebar",
    "What each page in the sidebar is for.",
    [
      "Look at the sidebar on the left. Admins see every page; agents only see My Timesheet, My Summary, Schedule and Lead Summary, and Help.",
      "**Overview** is this month at a glance: hours, active agents and projects.",
      "**Agents** lists everyone who has signed in. Here you archive people, open their timesheets, set time zones and set the guide contacts.",
      "**Projects** is where you add campaigns, assign agents to them, and group campaigns for reports.",
      "**Assign Hours and Lead Bonuses** is the weekly plan: hours per agent per week, lead bonuses, and the optional hours limit.",
      "**Reports** and **Invoicing** report on hours worked and produce the monthly invoices.",
      "**Audit log** is the record of every change, plus feedback on this guide.",
      "**Settings** controls who can sign in, who is pre-approved as admin, the hours per working day, the default timesheet view and lead types.",
      "**My Timesheet**, **My Summary** and **Schedule and Lead Summary** are the pages agents use, available to you for your own hours. **Help** holds this guide and the Agent guide.",
    ],
    {
      simple: [
        "**Overview**: this month at a glance (hours, active agents and projects).",
        "**Agents**: everyone who has signed in. Archive people, see their timesheets, set guide contacts.",
        "**Projects**: your campaigns. Add them, assign agents, group them for reports.",
        "**Assign Hours and Lead Bonuses**: the weekly hours plan for each agent, lead bonuses and the optional hours limit.",
        "**Reports** and **Invoicing**: reports on hours worked, and monthly invoices.",
        "**Audit log**: a record of every change, plus feedback on this guide.",
        "**Settings**: who can sign in, who is pre-approved as admin, hours per working day, the default timesheet view and lead types.",
        "**My Timesheet**, **My Summary**, **Schedule and Lead Summary** and **Help**: the same pages agents use.",
      ],
      see: "The sidebar lists these pages in this order, with Help last.",
      keywords: ["menu", "navigation", "sidebar", "pages", "where is"],
    }
  ),
  t(
    "a-new-agent",
    "Add a new agent",
    "Agents",
    "New people appear by themselves the first time they sign in.",
    [
      "In **Google Workspace**, create the person's company email address.",
      "Ask them to open the timesheet and click **Sign in with Google** using that address.",
      "Open **Agents**. Their name now appears in the list as an **agent**.",
      "Set their **Timezone** if they do not work on UK time (see Set an agent's time zone).",
      "Open **Projects** and assign them to their campaigns (see Assign agents to a project).",
      "Optionally set their hours for the coming weeks in **Assign Hours and Lead Bonuses**.",
    ],
    {
      simple: [
        "Create the person's email address on Google Workspace.",
        "Ask them to sign in to the timesheet with it.",
        "Open **Agents**. They are now in the list.",
        "Open **Projects** and assign them to their campaigns (see Assign agents to a project).",
      ],
      see: "The person appears in **Agents** with the role **agent**, and sees an empty timesheet until you assign them to a campaign.",
      mistakes: [
        "Looking for an **Add agent** button. There isn't one: people are added by signing in.",
        "Forgetting to assign campaigns, so the agent sees nothing to log hours on.",
      ],
      callouts: [{ kind: "note", text: "Only Google accounts on the allowed sign-in domains can get in (see Control who can sign in)." }],
      keywords: ["create", "onboard", "new starter", "new user", "invite", "add person"],
    }
  ),
];

const overview: GuideItem[] = [
  t(
    "a-overview",
    "Check how the month is going",
    "Overview",
    "Cards and charts for the current month.",
    [
      "Open **Overview**. It opens on the current month. Use the month selector under the heading to look at an earlier month (arrows, or click the month name).",
      "Read the cards across the top: **Hours logged this month**, **Agents active this month**, **Total agents**, **Active projects** and **Avg hours / day so far**.",
      "Click a card for a breakdown. For example, **Hours logged this month** opens **Hours per caller** and **Hours per project**.",
      "Check **Hours by Project** for how this month's hours are split between campaigns. Click it to zoom in.",
      "Check **Daily Hours: Last 30 Days** for dips or spikes. Click it to zoom in.",
    ],
    {
      simple: [
        "Open **Overview**, and use the month selector under the heading to switch month.",
        "Read the cards: **Hours logged this month**, **Agents active this month**, **Active projects**, **Avg hours / day so far** and **Total agents**.",
        "Click a card for a breakdown (for example **Hours per caller** or **Hours per project**).",
        "Check **Daily Hours: Last 30 Days** for dips or spikes. Click it to zoom in.",
      ],
      see: "The figures cover the month you picked (the current one by default), on UK dates. For other months the daily chart shows every day of that month.",
      keywords: ["dashboard", "home", "totals", "hours this month", "chart"],
    }
  ),
];

const agents: GuideItem[] = [
  t(
    "a-view-agent",
    "Look at an agent's hours or timesheet",
    "Agents",
    "See what an agent has logged and which projects they are on.",
    [
      "Open **Agents** and type part of the name into **Search by name…**.",
      "Read **Hours this month** in the table.",
      "Click **View assigned projects** to see their campaigns.",
      "Click **View timesheet** to open their timesheet. You see exactly what they see, and you can correct entries for them.",
    ],
    {
      simple: [
        "Open **Agents** and search for the name.",
        "Use **View timesheet** to open their timesheet, or **View assigned projects** to see their campaigns.",
        "**Hours this month** is shown in the table.",
      ],
      see: "The agent's timesheet opens with their name in the page, in their own time zone.",
      callouts: [
        { kind: "warning", text: "Anything you change on an agent's timesheet is saved against them and recorded in the Audit log with your name. Agents are told timesheet entries are subject to audit." },
      ],
      keywords: ["see hours", "check agent", "correct hours", "fix timesheet", "edit entries"],
    }
  ),
  t(
    "a-timezone",
    "Set an agent's time zone",
    "Agents > Timezone",
    "Tell the app which clock an agent works on.",
    [
      "Open **Agents** and find the person.",
      "In the **Timezone** column, click the box and start typing a place (for example `Africa/Johannesburg`), then pick it from the list.",
      "Leave it blank for UK time.",
    ],
    {
      simple: [
        "Open **Agents** and find the person.",
        "In **Timezone**, pick their zone (blank means UK time).",
      ],
      see: "The agent now types and sees times on their own clock. Reports, invoices and weekly schedules still count on UK dates.",
      mistakes: ["Setting an agent's zone to the office's zone instead of where they actually work."],
      callouts: [
        { kind: "note", text: "Hours are saved as UK time automatically. Changing a zone changes how new and existing entries are displayed for that agent, not the real moment they were logged." },
      ],
      keywords: ["timezone", "time zone", "clock", "utc", "bst", "gmt", "johannesburg"],
    }
  ),
  t(
    "a-role",
    "Make someone an admin, or an agent again",
    "Agents > Role",
    "Change what a person can see and do.",
    [
      "Open **Agents** and find the person.",
      "In the **Role** column, choose **admin** or **agent**.",
      "Ask them to refresh the page. Their sidebar changes straight away.",
    ],
    {
      simple: ["Open **Agents** and find the person.", "In **Role**, choose **admin** or **agent**."],
      callouts: [
        { kind: "warning", text: "Admins can see every agent's hours and the Audit log, and can change anything. Only give the role to people who need it. Demoting an admin also removes their guide contact role." },
      ],
      keywords: ["promote", "demote", "permissions", "access level", "admin rights"],
    }
  ),
  t(
    "a-contact-role",
    "Set who the guide contacts are",
    "Agents > Guide contact",
    "Choose the Head admin and Head technical shown in every guide.",
    [
      "Open **Agents**.",
      "Find the admin who should be the contact for scheduling and hours questions. In **Guide contact**, choose **Head admin**.",
      "Find the admin who should be the contact for technical problems. Choose **Head technical**.",
      "Open **Help** and check the **Who to contact** section shows the right names.",
    ],
    {
      simple: [
        "Open **Agents**.",
        "In the **Guide contact** column, choose **Head admin** or **Head technical** for the right person.",
        "The guide's Who to contact section updates by itself.",
      ],
      intro: ["Only one person can hold each role. Choosing it for someone new removes it from the previous holder."],
      callouts: [{ kind: "note", text: "These roles only decide whose name is shown. They give no extra permissions. Only admins can hold them." }],
      keywords: ["contact", "head admin", "head technical", "who to ask", "support"],
    }
  ),
  t(
    "a-archive-agent",
    "Archive an agent who has left",
    "Agents > Archive",
    "Hide someone without losing their hours.",
    [
      "Open **Agents** and find the person.",
      "Click **Archive** in the **Actions** column. They disappear from the **Active** list and can no longer be assigned.",
      "To see archived people, click **Archived** above the table. Click **Restore** to bring someone back.",
      "Their hours, leads and history stay in reports and invoices.",
    ],
    {
      simple: [
        "Open **Agents** and find the person.",
        "Click **Archive**. To bring them back later, open the **Archived** filter and click **Restore**.",
      ],
      callouts: [
        { kind: "warning", text: "Archive, do not delete. If an agent's hours are genuine, accurate and reflect actual hours worked, they must never be deleted. **Delete** permanently erases every timesheet entry and lead they logged. Use it only for an account created by mistake." },
      ],
      keywords: ["leaver", "deactivate", "remove agent", "left", "resign", "delete agent", "restore"],
    }
  ),
  t(
    "a-language",
    "Set the language the app is shown in",
    "Header drop-down, or Agents > Language",
    "Change the language of the screens for yourself or for someone else.",
    [
      "To change your own, use the **Language** drop-down in the top bar (next to **Sign out**). The page reloads in the new language.",
      "To change someone else's, open **Agents** and use the **Language** drop-down in their row.",
      "The choices are English, Français, Deutsch, Español, Italiano, Português and Nederlands. English is the default.",
      "Each person's language only changes their own screen. Nobody else sees the change.",
    ],
    {
      simple: [
        "Use the **Language** drop-down in the top bar to change your own.",
        "To change someone else's, use the **Language** drop-down in their row on **Agents**.",
      ],
      see: "Menus, buttons, messages and dates change to the chosen language. Names, project names and anything typed by people stay as they were typed.",
      callouts: [
        { kind: "note", text: "The translations are a first draft. Anything not translated yet shows in English. The guides (Help page) and PDF downloads follow your language too, but text an admin has changed in the app stays as it was written, and Excel exports are still in English for now." },
      ],
      mistakes: ["Expecting exported Excel files to change language. They are English only for now."],
      keywords: ["language", "translate", "french", "german", "spanish", "italian", "portuguese", "dutch", "english"],
    }
  ),
  t(
    "a-lead-date",
    "Change the date of an agent's lead",
    "Agents > View timesheet > Leads",
    "Move a lead to another date, even in a different month.",
    [
      "Open **Agents** and click **View timesheet** on the agent.",
      "Click **Leads** and choose the project.",
      "Change the date on the lead's row. As an admin you can choose **any date**, including one in a past month.",
      "Click away from the date box to save it.",
    ],
    {
      simple: [
        "Open **Agents**, click **View timesheet**, then **Leads**.",
        "Change the date on the lead's row to any date you need. It saves when you click away.",
      ],
      see: "The lead moves to the month of its new date. It leaves the old month's list and counts in the new month's lead totals and bonuses.",
      callouts: [
        { kind: "warning", text: "Moving a lead into a different month changes that month's lead counts and bonuses. The change is recorded in the Audit log, including the month it moved from and to." },
        { kind: "note", text: "Agents cannot do this. An agent can only set a lead's date inside the month the lead belongs to." },
      ],
      keywords: ["lead date", "move lead", "wrong month", "change date", "back date", "last month"],
    }
  ),
];

const projects: GuideItem[] = [
  t(
    "a-add-project",
    "Add a project (campaign)",
    "Projects > + Add project",
    "Create a campaign agents can log hours on.",
    [
      "Open **Projects** and click **+ Add project**.",
      "Type the **Name** exactly as you want it to appear everywhere (timesheets, reports, invoices).",
      "Pick a **Color**. It is used for the campaign's slots and charts, so choose one that stands out from the others.",
      "Click **Create**.",
      "Assign agents to it (see the next task) and, if you use schedules, set up its weeks in Assign Hours and Lead Bonuses.",
    ],
    {
      simple: ["Open **Projects** and click **+ Add project**.", "Type the **Name**, pick a **Color**, and click **Create**."],
      mistakes: ["Creating a duplicate because the old campaign was archived. Check the **Archived** filter first."],
      keywords: ["new campaign", "create project", "add campaign", "colour", "color"],
    }
  ),
  t(
    "a-assign-agents",
    "Assign agents to a project",
    "Projects",
    "Choose who can log hours on a campaign.",
    [
      "Open **Projects** and click the project's row. Its edit panel opens below the row.",
      "Under **Assigned agents**, tick the agents who should work on it and untick those who should not. Each change is saved as you make it.",
      "Click **View assigned agents** on the row to check the final list. Agents only see campaigns they are assigned to.",
    ],
    {
      simple: [
        "Open **Projects** and click the project.",
        "Under **Assigned agents**, add or remove people.",
      ],
      see: "The agent's timesheet shows the campaign the next time they open or refresh it.",
      callouts: [
        { kind: "note", text: "Unassigning an agent keeps every hour they already logged. Those hours stay visible to them but are frozen: they can no longer be changed except by an admin." },
      ],
      keywords: ["add agent to campaign", "unassign", "remove from project", "who is on"],
    }
  ),
  t(
    "a-rename-project",
    "Change a project's name or colour",
    "Projects",
    "Edit a campaign that already exists.",
    [
      "Open **Projects** and click the project's row. Its edit panel opens below it.",
      "Change the **Name** or **Color** and click **Save**.",
    ],
    {
      simple: ["Open **Projects**, click the project's row, change the name or colour and save."],
      callouts: [{ kind: "note", text: "A new name appears everywhere, including past reports and invoice exports." }],
      keywords: ["rename", "edit project", "recolour"],
    }
  ),
  t(
    "a-archive-project",
    "Archive a project that has ended",
    "Projects > Archive",
    "Take a finished campaign out of daily use.",
    [
      "Open **Projects** and find the project.",
      "Click **Archive**. It disappears from agents' timesheets and from the **Active** list.",
      "To bring it back, click **Archived**, find it and click **Restore**.",
      "Its hours stay in reports, schedules and invoices.",
    ],
    {
      simple: [
        "Open **Projects** and find the project.",
        "Click **Archive**. Use the **Archived** filter and **Restore** to bring it back.",
      ],
      callouts: [
        { kind: "warning", text: "Archive, do not delete. If the hours logged on a campaign are genuine, accurate and reflect actual hours worked, never delete it. **Delete** permanently erases every timesheet entry and lead logged against it. Use it only for a campaign created by mistake." },
      ],
      keywords: ["end campaign", "finished", "close project", "delete project", "restore"],
    }
  ),
  t(
    "a-groups",
    "Group projects for reports",
    "Projects > Campaign groups",
    "A group lets you report on several campaigns together.",
    [
      "On **Projects**, find the groups section above the table. Click to add a group.",
      "Type a **Group name**.",
      "Under **Campaigns in this group**, select the campaigns to include.",
      "Click **Create group**. Use **Edit** to change it later.",
      "In **Reports**, the group now appears under **Groups** in the campaign picker.",
    ],
    {
      simple: [
        "On **Projects**, find the groups section and click to add a group.",
        "Type a **Group name** and select the **Campaigns in this group**.",
        "Save. The group can now be picked in **Reports**.",
      ],
      callouts: [{ kind: "note", text: "Deleting a group only removes the grouping. Campaigns and their hours are untouched." }],
      keywords: ["campaign group", "combine campaigns", "client", "bundle"],
    }
  ),
];

const hours: GuideItem[] = [
  t(
    "a-weeks",
    "Set up the weeks for a project",
    "Assign Hours and Lead Bonuses",
    "Create the scheduled weeks agents are given hours in.",
    [
      "Open **Assign Hours and Lead Bonuses** and find the project. Click its heading to open it.",
      "Next to **Set up**, type how many weeks you need (1 to 26) and click **Create**. Weeks run Monday to Friday, starting from the next Monday.",
      "To change a week's dates, click the dates at the top of its column, edit **Starts** and **Ends**, and click **Save**.",
      "To add more weeks later, click **+ Add week**. Campaign tables start collapsed; click the arrow beside a campaign to expand it.",
      "To remove a week, open it and choose **Delete week**, then confirm.",
    ],
    {
      simple: [
        "Open **Assign Hours and Lead Bonuses** and find the project.",
        "Next to **Set up**, type how many weeks you need and click **Create**. Weeks run Monday to Friday, starting from the next Monday.",
        "To change a week's dates, click the dates at the top of its column.",
      ],
      see: "The project shows one column per week, with a row for every assigned agent.",
      callouts: [
        { kind: "warning", text: "Deleting a week deletes the hours assigned in it. Hours agents have already logged are not touched." },
        { kind: "note", text: "A week here is whatever dates you set (usually Monday to Friday). It is separate from the Monday to Sunday week agents see on My Summary." },
      ],
      keywords: ["schedule", "weeks", "plan", "dates", "add week", "delete week"],
    }
  ),
  t(
    "a-assign-hours",
    "Assign hours to agents",
    "Assign Hours and Lead Bonuses > Hours",
    "Type each agent's hours for each week.",
    [
      "Open **Assign Hours and Lead Bonuses** and choose the **Hours** tab.",
      "In the project's table, click a cell for an agent and week and type their hours. It saves by itself: the top right says **Saving…** and then **Saved**.",
      "The small number in brackets under each cell is how many hours the agent has already logged in that week (UK dates). Compare it with what you assigned.",
      "To fill many cells at once, use **Fill** at the top of a week (that week for everyone), **Fill** on an agent's row (all weeks for them) or **Autofill campaign** (everything). Enter the value and click **Apply**.",
      "Use **Export…** for an Excel or PDF copy of the schedule.",
    ],
    {
      simple: [
        "Open **Assign Hours and Lead Bonuses** and choose the **Hours** tab.",
        "Type hours into a cell for an agent and week. It saves by itself (the top right says **Saving…** then **Saved**).",
        "To fill many cells at once, use **Autofill campaign** or the fill button above a week, then click **Apply**.",
      ],
      see: "Agents see their hours on Schedule and Lead Summary, and a banner tells them when the hours change.",
      mistakes: [
        "Typing hours on the wrong campaign. Each project has its own table; check the heading.",
        "Expecting assigned hours to stop agents logging more. They don't, unless you switch on a restriction.",
      ],
      callouts: [
        { kind: "warning", text: "Agents see these numbers and are told when they change. Hours are a plan, not a promise (agents are told this too), so change them freely but carefully." },
      ],
      keywords: ["weekly hours", "schedule hours", "assign", "fill", "autofill", "export schedule"],
    }
  ),
  t(
    "a-lead-bonus",
    "Set lead bonuses",
    "Assign Hours and Lead Bonuses > Lead bonus",
    "Set what is paid per lead, per agent per week.",
    [
      "Choose the **Lead bonus** tab.",
      "At the top of the project, choose the **Currency** for that campaign.",
      "Type the bonus **per lead** for each agent and week. Zero or blank means no bonus.",
      "Use **Fill** or **Autofill campaign** to set many at once.",
      "Choose the **Number of leads** tab to see the leads counted from agents' timesheets for each week. This tab is read only.",
      "Use **Export…** and choose number of leads, rate and bonus, or all.",
    ],
    {
      simple: [
        "Choose the **Lead bonus** tab.",
        "Type the bonus per lead for each agent and week. Zero or blank means no bonus.",
        "The **Number of leads** tab shows leads counted from agents' timesheets. It is read-only.",
      ],
      see: "The bonus = number of leads in the week × your rate. Agents see their bonus on Schedule and Lead Summary once a rate is set.",
      mistakes: ["Setting the rate in the wrong currency. Check the **Currency** on the project first."],
      keywords: ["bonus", "commission", "per lead", "currency", "payout"],
    }
  ),
  t(
    "a-restrictions",
    "Stop agents logging too many hours",
    "Assign Hours and Lead Bonuses > Restrictions",
    "Optionally block agents from logging more than their assigned weekly hours.",
    [
      "Choose the **Restrictions** tab.",
      "For each agent, choose **Allowed** or **Blocked** under **Logging over schedule**. Use **Block all** or **Allow all** to change everyone at once.",
      "The right-hand column shows this week's logged and assigned hours, with **at limit** once a blocked agent reaches their hours.",
    ],
    {
      simple: [
        "Choose the **Restrictions** tab.",
        "Set an agent to **Blocked** (or use **Block all**). Use **Allow all** to switch it off. The default is **Allowed**.",
      ],
      see: "A blocked agent can't save hours beyond the week's assigned total on that campaign. Each week is its own budget, so filling next week in advance is fine within that week's hours.",
      callouts: [
        { kind: "note", text: "Nothing changes for anyone until a restriction is switched on. It is not enforced for dates outside a scheduled week, or for weeks with no hours entered for the agent. Hours already logged are never removed." },
      ],
      keywords: ["block", "limit", "cap", "over schedule", "allowed", "blocked"],
    }
  ),
];

const reports: GuideItem[] = [
  t(
    "a-report",
    "Run a report on hours worked",
    "Reports",
    "Hours by project and person for any period.",
    [
      "Open **Reports**.",
      "Pick the **From** and **To** dates.",
      "Choose a **Person**, or leave it on everyone.",
      "In **Campaigns / groups**, pick campaigns or groups. A group reports its campaigns together.",
      "Click **Apply** and read the totals and charts.",
      "Click **Export…**, choose the format (Excel, PDF or both) and click **Download**. Both downloads as one zip.",
    ],
    {
      simple: [
        "Open **Reports**.",
        "Pick **From** and **To** dates, a **Person**, and the **Campaigns / groups**.",
        "Click **Apply** and read the totals and charts.",
        "Click **Export…**, pick Excel, PDF or both, then **Download**.",
      ],
      see: "Totals count on UK dates, so a period always starts and ends at UK midnight. Click any of the four figures at the top (Total hours, Distinct days worked, Avg hours / day worked, Projects touched) to see what is behind it. On the \"Hours by project over time\" chart, use the campaign picker above it to choose which lines are shown (the top 7 by hours are shown to start with).",
      mistakes: ["Forgetting to click **Apply** after changing a filter, then exporting the old figures."],
      keywords: ["report", "export", "hours by campaign", "excel", "pdf", "totals"],
    }
  ),
];

const invoicing: GuideItem[] = [
  t(
    "a-rates",
    "Set hourly rates",
    "Invoicing > Hourly rates",
    "Rates are kept per agent per project and carry forward.",
    [
      "Open **Invoicing**, choose the **month** and the **Currency**.",
      "In **Hourly rates**, type each agent's rate on each project. A rate carries forward to later months until you change it. Carried-forward rates show in italics.",
      "To set a whole project at once, type a number in its **fill** box and press Enter.",
      "Click **Save rates**.",
      "Check the **Amount due** table: it is hours × rate.",
    ],
    {
      simple: [
        "Open **Invoicing** and choose the month.",
        "In **Hourly rates**, type each agent's rate. A rate carries forward to later months until you change it (carried-forward rates show in italics).",
        "To set a whole project at once, type a number in its fill box and press Enter.",
        "Click **Save rates**.",
      ],
      callouts: [
        { kind: "note", text: "Only you can see your rates: each admin's rates are private to them. Changing a rate in one month does not change earlier months." },
        { kind: "warning", text: "If you leave the page with unsaved rate changes, you lose them. Click **Save rates** first." },
      ],
      keywords: ["rate", "hourly rate", "pay rate", "money", "currency"],
    }
  ),
  t(
    "a-invoice",
    "Create an invoice",
    "Invoicing > Invoice…",
    "Make a PDF invoice for one agent for the month.",
    [
      "Open **Invoicing** and pick the month.",
      "Make sure the agent's rates are saved. **Invoice…** is unavailable until unsaved changes are saved, or if the agent has no hours that month.",
      "On the agent's row, click **Invoice…**.",
      "Check the **Invoice number**, then click **Download PDF**.",
    ],
    {
      simple: [
        "Open **Invoicing** and pick the month.",
        "On the agent's row, click **Invoice…**.",
        "Check the **Invoice number**, then click **Download PDF**.",
      ],
      callouts: [{ kind: "note", text: "Exporting again for the same month re-uses the agent's invoice number, so you never create duplicates." }],
      keywords: ["invoice", "pdf invoice", "invoice number", "bill"],
    }
  ),
  t(
    "a-invoice-grid",
    "Download the month's invoicing grid",
    "Invoicing > Export",
    "One file with everyone's hours and amounts.",
    [
      "Open **Invoicing** and pick the month and currency.",
      "Click **Export…** and choose Excel, PDF or both.",
      "Click **Download**.",
    ],
    {
      simple: ["Open **Invoicing** and pick the month.", "Click **Export…**, choose Excel, PDF or both, then **Download**."],
      keywords: ["export", "monthly grid", "payroll", "excel"],
    }
  ),
];

const audit: GuideItem[] = [
  t(
    "a-audit",
    "Check who changed what",
    "Audit log > Changes",
    "Every change to hours, leads and more is recorded.",
    [
      "Open **Audit log**.",
      "Use the **Agent** and **Project** drop-downs to narrow the list. The newest changes are first, and you can page through them.",
      "Read each line: who made the change, when, what changed, and the old and new values.",
      "To keep a copy, choose **Export from** and **to** dates and click **Export Excel**.",
    ],
    {
      simple: [
        "Open **Audit log**.",
        "Filter by **Agent** or **Project**.",
        "To keep a copy, choose a date range and click **Export Excel**.",
      ],
      see: "Changes include hours, leads, roles, schedules, restrictions and guide downloads.",
      callouts: [{ kind: "note", text: "Bulk actions are recorded once, not once per cell: selecting 20 slots and assigning a project logs one line." }],
      keywords: ["audit", "history", "who changed", "log", "track changes", "export audit"],
    }
  ),
  t(
    "a-feedback",
    "Read feedback on the guide",
    "Audit log > Feedback",
    "See where people found the guide unhelpful.",
    [
      "Open **Audit log** and click the **Feedback** tab. A badge shows how many answers you haven't reviewed.",
      "Read each comment. Answers marked not helpful show what was missing or unclear.",
      "Tick **Reviewed** once you have dealt with it.",
      "If the guide needs fixing, update the guide with the next app update.",
    ],
    {
      simple: ["Open **Audit log** and click the **Feedback** tab.", "Read each comment, then tick **Reviewed**."],
      keywords: ["feedback", "helpful", "comments", "improve guide"],
    }
  ),
];

const settings: GuideItem[] = [
  t(
    "a-signin",
    "Control who can sign in",
    "Settings > Allowed sign-in domains",
    "Only Google accounts on listed domains can get in.",
    [
      "Open **Settings**.",
      "Under **Allowed sign-in domains**, type a domain (for example `company.com`) and click **Add**.",
      "Click **Remove** next to a domain to stop new sign-ins from it.",
    ],
    {
      simple: [
        "Open **Settings**.",
        "Under **Allowed sign-in domains**, type a domain and click **Add**. Click **Remove** to take one away.",
      ],
      callouts: [
        { kind: "warning", text: "If no domain is listed, nobody can sign in. Make sure your own domain stays on the list." },
        { kind: "note", text: "This is enforced by the database, not just by the Google account picker." },
      ],
      keywords: ["domain", "workspace", "allow", "login", "access", "sign in"],
    }
  ),
  t(
    "a-admins",
    "Pre-approve an admin",
    "Settings > Pre-approved admins",
    "Pre-approve an email so they become an admin when they first sign in.",
    [
      "Open **Settings**.",
      "Under **Pre-approved admins**, type their email and click **Add**.",
      "When that person first signs in, they become an admin automatically.",
      "For someone who has already signed in, change their role on the **Agents** page instead.",
    ],
    {
      simple: ["Open **Settings**.", "Under **Pre-approved admins**, type their email and click **Add**."],
      callouts: [
        { kind: "note", text: "To hand the app over, make someone else an admin. They decide what happens to the previous admin's account." },
      ],
      keywords: ["admin email", "new admin", "first sign in", "promote"],
    }
  ),
  t(
    "a-workday",
    "Set the hours per working day",
    "Settings > Hours per working day",
    "The length of a working day, used for day counts in My Summary.",
    [
      "Open **Settings**.",
      "Under **Hours per working day**, type the number of hours (for example 9 or 7.5).",
      "Click **Save**.",
    ],
    {
      simple: ["Open **Settings**.", "Under **Hours per working day**, type the hours and click **Save**."],
      see: "My Summary and Project Summary divide hours by this number to show days worked.",
      keywords: ["work day", "working hours", "hours per day", "day length", "days worked"],
    }
  ),
  t(
    "a-default-view",
    "Set the default timesheet view",
    "Settings > Default timesheet view",
    "The hours of the day agents see in their timesheet to start with.",
    [
      "Open **Settings**.",
      "Under **Default timesheet view**, choose **From** and **To**.",
      "Click **Save**.",
    ],
    {
      simple: ["Open **Settings**.", "Under **Default timesheet view**, choose **From** and **To** and click **Save**."],
      see: "New agents start on this window, and so does anyone who has not changed their own. Agents who set their own **View window** keep it.",
      callouts: [{ kind: "note", text: "Agents can still change their own view window at any time from the top-left corner of their timesheet grid." }],
      keywords: ["default view", "view window", "hours shown", "new agents", "timesheet hours", "24 hours"],
    }
  ),
  t(
    "a-lead-types",
    "Manage lead types",
    "Settings > Configure Lead Types",
    "The categories agents choose from when logging a lead.",
    [
      "Open **Settings**.",
      "Under **Configure Lead Types**, type a **New lead type** and click **Add**.",
      "Click **Remove** beside a type to retire it.",
    ],
    {
      simple: ["Open **Settings**.", "Under **Configure Lead Types**, type a **New lead type** and click **Add**."],
      keywords: ["leads", "types", "categories", "outcome"],
    }
  ),
];

const helpTab: GuideItem[] = [
  t(
    "a-edit-guide",
    "Edit the text of a guide task",
    "Help > Edit this task",
    "Change the wording of any task in the Agent or Admin guide without a developer.",
    [
      "Open **Help**. Use the **Guide** drop-down to choose the Admin guide or the Agent guide.",
      "Open the task you want to change and click **Edit this task**.",
      "On the **Text** tab, change the title, the summary, the steps and the rest. Use **+ Add a step**, the arrows to reorder and the **✕** to remove a line.",
      "To make a button or menu name bold (as it appears on screen), select it in a box and click **B**.",
      "Tick **Mark as new** and write one line if you want the change to appear under **What's new**.",
      "Click **Save changes**. The change is live straight away for everyone who can see that guide.",
    ],
    {
      simple: [
        "Open **Help**, open the task and click **Edit this task**.",
        "Change the text and click **Save changes**. It is live straight away.",
      ],
      see: "The task shows your new wording. The date at the top of the guide ('Last updated') moves to today, and the change is recorded in the Audit log with your name.",
      callouts: [
        { kind: "note", text: "You can only change the words of tasks that already exist. Adding, deleting and reordering whole tasks is a developer change for now." },
        { kind: "tip", text: "Made a mistake? Open **Edit this task**, go to the **History** tab and click **Restore this version** beside an earlier one. Nothing is ever lost." },
      ],
      mistakes: ["Typing a button name without bold. Names of buttons and menus are bold, exactly as they appear on screen."],
      keywords: ["edit guide", "change wording", "update help", "typo", "rewrite", "history", "restore", "what's new"],
    }
  ),
  t(
    "a-guide-screenshot",
    "Add a screenshot to a guide task",
    "Help > Edit this task > Screenshots",
    "Paste or upload a picture, mark it up, and place it under the steps.",
    [
      "Take a screenshot of the screen (for example Windows key + Shift + S, or Cmd + Shift + 4 on a Mac, which copies it to the clipboard).",
      "In **Help**, open the task, click **Edit this task** and choose the **Screenshots** tab.",
      "Press **Ctrl + V** (Cmd + V on a Mac) to paste it, or drop a file on the box, or click **Choose a file…**.",
      "Mark it up: choose **Arrow**, **Box**, **Blur** or **Number** and drag on the picture. **Blur** hides names, emails and amounts. **Number** drops markers 1, 2, 3 that you explain in the caption. **Undo** removes the last mark.",
      "Type a **Caption** and click **Save screenshot**.",
      "To reorder, change a caption or remove a screenshot, use the **Screenshots** tab again.",
    ],
    {
      simple: [
        "Open the task, click **Edit this task**, choose **Screenshots** and paste (Ctrl + V) or choose a file.",
        "Mark it up, add a caption and click **Save screenshot**.",
      ],
      see: "The screenshot appears under the steps at half the page width with a rounded frame and its caption, in the app and in the PDF.",
      callouts: [
        { kind: "warning", text: "Hide anything private before saving: agent names, email addresses, pay rates and amounts. Use **Blur**. Once saved, anyone who can read that guide can see the picture. Admin guide screenshots are only visible to admins." },
        { kind: "note", text: "Each task holds up to 6 screenshots. Large pictures are shrunk automatically to fit 2 MB. Screenshots stay in English in every language." },
      ],
      mistakes: ["Leaving real agent names or rates visible in a screenshot."],
      keywords: ["screenshot", "picture", "image", "paste", "annotate", "arrow", "blur", "caption"],
    }
  ),
];

const monthEnd: GuideItem[] = [
  t(
    "a-month-end",
    "Month-end routine",
    "Overview, Reports, Invoicing",
    "The checklist to run in the first days of each month.",
    [
      "Remind agents to finish filling in last month's timesheets, and to log leads against the right month.",
      "Open **Audit log** and look for anything unusual (large edits late in the month, deleted entries).",
      "Open **Reports**, pick last month and check hours by project against what you expect.",
      "Open **Invoicing**, choose the month, check **Hourly rates** and click **Save rates**.",
      "Create each agent's invoice with **Invoice…**, or export the month's grid.",
      "In **Assign Hours and Lead Bonuses**, set up next month's weeks and hours, and set lead bonus rates.",
    ],
    {
      simple: [
        "Remind agents to finish filling in last month's timesheets.",
        "Open **Audit log** and look for anything unusual.",
        "Open **Reports** and check last month's hours by project.",
        "Open **Invoicing**, choose the month, check **Hourly rates**, then create each agent's invoice.",
        "Set up next month's weeks and hours in **Assign Hours and Lead Bonuses**.",
      ],
      keywords: ["end of month", "checklist", "monthly", "payroll", "close month"],
    }
  ),
];

const rules: GuideItem[] = [
  t(
    "a-rule-archive",
    "Archive freely, delete rarely",
    "Good to know",
    "Never delete accurate data.",
    [
      "Archiving hides something and can be undone. Deleting is permanent and also erases everything logged against it.",
      "If hours are genuine, accurate and reflect actual hours worked, archive: never delete.",
      "Delete only genuine mistakes, such as a campaign created by accident or someone who left before starting.",
      "The app warns you before every delete that has hours attached.",
    ],
    { simple: ["Archiving hides something and can be undone. Deleting is permanent.", "Only delete genuine mistakes, such as a campaign created by accident or someone who left before starting."] }
  ),
  t(
    "a-rule-audit",
    "Entries are audited and hours are not binding",
    "Good to know",
    "Two rules agents are told as well.",
    [
      "Timesheet entries are subject to audit, so everything you change is attributable to you.",
      "Assigned hours are not binding and are subject to change.",
    ],
    { simple: ["Timesheet entries are subject to audit.", "Assigned hours are not binding and are subject to change."] }
  ),
  t(
    "a-rule-time",
    "Time is stored in UK time",
    "Good to know",
    "Why times can look different to different people.",
    [
      "Agents type and see their own local time. Every entry is saved as a real moment and counted on UK dates.",
      "All reports, invoices and weekly schedules use UK dates. An agent working late in another time zone can therefore have hours that land on the next UK day.",
      "Set each agent's time zone on **Agents** so their own view is right.",
    ],
    { simple: ["Agents see their own time; reports and invoices count on UK dates.", "Set each agent's time zone on **Agents**."] }
  ),
];

const trouble: Record<string, GuideItem[]> = {
  agents: [
    t(
      "at-no-agent",
      "A new person is not in the Agents list",
      "Agents",
      "They have to sign in once before they appear.",
      [
        "Check they have signed in with the company Google account, not a personal one.",
        "If sign-in fails, check their email domain is under **Settings > Allowed sign-in domains**.",
        "Ask them to try again, then refresh **Agents**.",
      ],
      { keywords: ["missing", "not showing", "new starter", "cannot find"] }
    ),
    t(
      "at-no-campaign",
      "An agent says they have no campaign to log on",
      "Projects",
      "They are probably not assigned, or the campaign is archived.",
      [
        "Open **Projects** and check the campaign is not under **Archived**.",
        "Open the campaign and check the agent is under **Assigned agents**.",
        "Ask the agent to refresh their timesheet.",
      ],
      { keywords: ["blank timesheet", "empty", "no projects", "assigned"] }
    ),
  ],
  hours: [
    t(
      "at-cant-log",
      "An agent can't log more hours",
      "Assign Hours and Lead Bonuses > Restrictions",
      "A restriction is probably switched on.",
      [
        "Open **Assign Hours and Lead Bonuses**, then **Restrictions**.",
        "Find the agent. If they show **Blocked** and **at limit**, they have used the week's assigned hours.",
        "Either raise their hours for the week on the **Hours** tab, or set them to **Allowed**.",
      ],
      { keywords: ["blocked", "limit", "cannot save", "weekly limit", "restriction"] }
    ),
    t(
      "at-hours-differ",
      "Hours differ between pages or look a day out",
      "Reports, Agents, Assign Hours",
      "Almost always a time zone or date-range difference.",
      [
        "Remember reports, invoices and weekly schedules count on UK dates; an agent's own view uses their time zone.",
        "Check the agent's **Timezone** on **Agents** is correct.",
        "Check the **From** and **To** dates in **Reports** include the whole period, and that you clicked **Apply**.",
        "In **Assign Hours**, the bracketed number is only hours inside that scheduled week, so it can be lower than the month total.",
      ],
      { keywords: ["mismatch", "wrong total", "day out", "not matching", "discrepancy"] }
    ),
    t(
      "at-weeks-missing",
      "A project has no weeks to put hours in",
      "Assign Hours and Lead Bonuses",
      "Weeks have to be set up for each campaign first.",
      [
        "Open the project in **Assign Hours and Lead Bonuses**.",
        "Next to **Set up**, enter the number of weeks and click **Create**.",
        "If the project is archived, tick **Show inactive campaigns** to see it.",
      ],
      { keywords: ["no weeks", "empty table", "cannot assign", "inactive"] }
    ),
  ],
  money: [
    t(
      "at-no-invoice",
      "Invoice… is greyed out",
      "Invoicing",
      "Unsaved rates, or no hours that month.",
      [
        "If you changed any rate, click **Save rates** first.",
        "Check the agent has hours in the chosen month and currency.",
        "Untick **Hide all-zero rows/columns** if you cannot see the agent at all.",
      ],
      { keywords: ["disabled", "greyed out", "cannot invoice", "no hours"] }
    ),
    t(
      "at-rate-missing",
      "A rate is missing or wrong",
      "Invoicing > Hourly rates",
      "Rates carry forward, so a change can be hiding in an earlier month.",
      [
        "Italic rates were carried forward from an earlier month. Type a new number to start a new rate from this month.",
        "Check the **Currency** matches the currency you entered the rates in.",
        "Remember rates are private to each admin: another admin will not see yours.",
      ],
      { keywords: ["rate", "carried forward", "italic", "different admin"] }
    ),
  ],
  signin: [
    t(
      "at-signin",
      "Someone can't sign in",
      "Settings, Google",
      "Check the domain, then the account.",
      [
        "Check their email domain is listed under **Settings > Allowed sign-in domains**.",
        "Ask them to use their company Google account, not a personal one.",
        "If **everyone** can't sign in, contact the Head technical: see Who to contact.",
      ],
      { keywords: ["login", "locked out", "google", "cannot access", "sign in failed"] }
    ),
  ],
};

export function buildAdminGuide(): Guide {
  return numberGuide(
    {
      id: "admin",
      title: "GSA Timesheet: Admin Guide",
      version: "Version 1.3 · December 2026",
      edition: "Detailed",
      updated: "2026-12-17",
      intro: [
        "This guide shows admins how to run the GSA Timesheet: setting up people and campaigns, planning hours, reporting, invoicing and keeping the records right.",
        "Tasks are listed in the order of the sidebar. Each one says where to find it, what to do, what you should see, and what to watch out for. Names of buttons and menus are in **bold**, exactly as they appear on screen.",
        "Admins also see the Agent guide, so you can check what your agents are told. Use the version switch at the top to move between the Simple and Detailed editions. The Detailed edition adds the technical handover section for whoever looks after the app.",
      ],
      sections: [
        { id: "getting-started", title: "Getting started", kind: "task", defaultOpen: false, items: start },
        { id: "overview", title: "Overview", kind: "task", defaultOpen: false, items: overview },
        { id: "agents", title: "Agents", kind: "task", defaultOpen: false, items: agents },
        { id: "projects", title: "Projects", kind: "task", defaultOpen: false, items: projects },
        { id: "assign-hours", title: "Assign Hours and Lead Bonuses", kind: "task", defaultOpen: false, items: hours },
        { id: "reports", title: "Reports", kind: "task", defaultOpen: false, items: reports },
        { id: "invoicing", title: "Invoicing", kind: "task", defaultOpen: false, items: invoicing },
        { id: "audit-log", title: "Audit log", kind: "task", defaultOpen: false, items: audit },
        { id: "settings", title: "Settings", kind: "task", defaultOpen: false, items: settings },
        { id: "help-tab", title: "Help and the guides", kind: "task", defaultOpen: false, items: helpTab },
        { id: "month-end", title: "Month-end routine", kind: "task", defaultOpen: false, items: monthEnd },
        {
          id: "troubleshooting",
          title: "Troubleshooting",
          kind: "trouble",
          intro: "Something not working? Find your page below.",
          defaultOpen: false,
          groups: [
            { id: "tr-agents", title: "Agents and campaigns", items: trouble.agents },
            { id: "tr-hours", title: "Hours and schedules", items: trouble.hours },
            { id: "tr-money", title: "Invoicing", items: trouble.money },
            { id: "tr-signin", title: "Signing in", items: trouble.signin },
          ],
        },
        { id: "good-to-know", title: "Good to know", kind: "rules", defaultOpen: false, items: rules },
        {
          id: "developer",
          title: "Developer handover",
          kind: "developer",
          intro: "For whoever looks after the app. Written so a non-technical reader can see what exists and who to call, and a developer can take over. Detailed edition only.",
          defaultOpen: false,
          items: developerItems,
        },
        {
          id: "glossary",
          title: "Glossary",
          kind: "glossary",
          defaultOpen: false,
          terms: [
            { term: "Agent", def: "A person who logs hours and leads. Everyone who is not an admin." },
            { term: "Admin", def: "A person who can see and manage everything: agents, campaigns, schedules, reports, invoicing and the audit log." },
            { term: "Campaign / project", def: "The work hours are logged against. The app calls it a project; they mean the same thing." },
            { term: "Group", def: "A set of campaigns that you can report on together." },
            { term: "Archive", def: "Hide an agent or campaign without losing anything. It can be restored." },
            { term: "Delete", def: "Permanently erase an agent or campaign and everything logged against it. Cannot be undone." },
            { term: "Slot", def: "One half-hour box in the timesheet grid." },
            { term: "Assigned hours", def: "The hours you plan for an agent on a campaign in a given scheduled week. A plan, not a promise." },
            { term: "Scheduled week", def: "A week you set up for a campaign in Assign Hours. Usually Monday to Friday; you can edit its dates." },
            { term: "Restriction", def: "An optional rule that stops an agent logging more than their assigned hours in a week on a campaign." },
            { term: "Lead bonus", def: "Money paid per lead, set per agent per week per campaign." },
            { term: "UK time", def: "The clock all hours are counted on, switching between BST and GMT. Agents still see their own local time." },
            { term: "Audit log", def: "The automatic record of every change: who, when, what and the old and new values." },
            { term: "Head admin / Head technical", def: "The two named contacts shown in the guides. Display only: they give no extra permissions." },
            { term: "Migration", def: "A SQL file that changes the database. Run in order, in Supabase, before the matching code is deployed." },
            { term: "Row level security", def: "Rules inside the database that decide which rows each person may see, so the pages cannot show more than they should." },
          ],
        },
        { id: "contacts", title: "Who to contact", kind: "contacts", defaultOpen: false },
        { id: "whats-new", title: "What's new", kind: "news", defaultOpen: false },
      ],
      news: [
        { date: "2026-12-17", text: "Polish: the app now shows loading placeholders and a clear error page, confirms before discarding or removing things, shows a short message when something is saved, works on phones with a slide-out menu, and prints cleanly. Leaving a page with unsaved changes now asks first.", itemId: "a-map" },
        { date: "2026-12-17", text: "Help: About this guide is now a collapsible section, and every section starts collapsed.", itemId: "a-map" },
        { date: "2026-12-17", text: "Help: Download PDF now sits beside the Edition selector and downloads the edition you are viewing. The separate PDF edition selector was removed.", itemId: "a-map" },
        { date: "2026-12-17", text: "A small spinner now replaces the icon in the left menu while a page is loading, so you know your click registered.", itemId: "a-map" },
        { date: "2026-12-17", text: "Settings: the Standard work day was split into Hours per working day (used for day counts) and Default timesheet view (the window agents see by default).", itemId: "a-default-view" },
        { date: "2026-12-17", text: "Invoicing: Export now works like Assign Hours. Click Export…, choose the format and click Download.", itemId: "a-invoice-grid" },
        { date: "2026-12-17", text: "Reports: Export now works like Assign Hours. Click Export…, choose the format and click Download.", itemId: "a-report" },
        { date: "2026-12-17", text: "Reports: the \"Hours by project over time\" chart now has a campaign picker, and the Automatic monthly breakdown section was removed from the page (exports still include it).", itemId: "a-report" },
        { date: "2026-12-17", text: "Reports: the four figures at the top are now clickable and open a breakdown.", itemId: "a-report" },
        { date: "2026-12-17", text: "Assign Hours: campaign tables now start collapsed, and the \"Next default\" note beside + Add week was removed.", itemId: "a-assign-hours" },
        { date: "2026-12-17", text: "The colour brush was removed from Assign Hours and Lead Bonuses.", itemId: "a-assign-hours" },
        { date: "2026-12-17", text: "Overview now has a month selector, so you can look at earlier months.", itemId: "a-overview" },
        { date: "2026-12-16", text: "Admins can now edit guide wording and add annotated screenshots inside the app, with history and restore.", itemId: "a-edit-guide" },
        { date: "2026-12-16", text: "The Admin guide was added, in Simple and Detailed editions, with a developer handover section.", itemId: "a-map" },
        { date: "2026-12-16", text: "Admins can now change the date of an agent's lead to any date, including a past month. The lead moves to that month.", itemId: "a-lead-date" },
        { date: "2026-12-16", text: "A language setting was added: English, French, German, Spanish, Italian, Portuguese and Dutch.", itemId: "a-language" },
        { date: "2026-12-16", text: "Deleting an agent or campaign that has hours now warns you to archive instead if the hours are genuine and accurate.", itemId: "a-rule-archive" },
      ],
    },
    "A"
  );
}

// The two editions an admin can open. Both come from the same source above.
export function buildAdminGuides(): { detailed: Guide; simple: Guide } {
  return { detailed: buildAdminGuide(), simple: toSimple(buildAdminGuide()) };
}
