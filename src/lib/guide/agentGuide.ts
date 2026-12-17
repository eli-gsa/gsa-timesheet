import { numberGuide, type Guide, type GuideItem } from "./types";

// GSA Timesheet: Agent Guide. Written for agents: casual, but thorough. Items
// follow the order you meet things on screen. Bold = a button or menu exactly as
// it appears. Item ids are permanent addresses: never rename one once published.

const WHO = "Every agent";
const blank = { num: "", who: WHO } as const;

const gettingStarted: GuideItem[] = [
  {
    ...blank,
    id: "sign-in",
    title: "Sign in for the first time",
    where: "Sign-in page",
    summary: "Sign in with your work Google account.",
    keywords: ["login", "log in", "signin", "google", "account", "password", "access"],
    steps: [
      "Open the timesheet address your admin gave you.",
      "Click **Continue with Google**.",
      "Choose your work Google account (the one on the company Google Workspace).",
      "You land on **My Timesheet**.",
    ],
    see: "The **My Timesheet** page with the current month, and your name and role at the top of the sidebar.",
    mistakes: [
      "Choosing a personal Google account. Only work accounts set up by your admin can get in.",
      "Typing the wrong email or password in the Google window.",
    ],
    callouts: [
      {
        kind: "tip",
        text: "If sign-in fails, double-check all your sign-in details and try again. If it fails a second time, contact an admin (see Who to contact).",
      },
    ],
  },
  {
    ...blank,
    id: "first-day",
    title: "Your first day: a quick checklist",
    where: "My Timesheet, My Summary, Schedule and Lead Summary",
    summary: "Five things to do the first time you open the timesheet.",
    keywords: ["start", "begin", "new", "setup", "set up", "onboarding", "first"],
    steps: [
      "Open **My Timesheet** and click the **projects** button (for example **3 projects**) to check that every campaign you work on is listed.",
      "Check that the times down the left of the grid match your own clock. If they look an hour or more out, tell an admin.",
      "Click **View window** and set the hours of the day you actually work, so the grid only shows those (see Choose which hours of the day you see).",
      "Log a few half-hours to get the feel of it (see Log your hours).",
      "Open **Schedule and Lead Summary** to see the hours you have been scheduled for, week by week.",
    ],
    see: "Your campaigns listed, times that match your own clock, a grid showing your working hours, and your scheduled hours on the Schedule page.",
    callouts: [
      {
        kind: "note",
        text: "Don't worry if your timesheet looks empty and you have no campaigns yet. That is normal for a new agent: an admin assigns your campaigns. Some people are already fully set up the first time they sign in.",
      },
    ],
  },
  {
    ...blank,
    id: "language",
    title: "Change the language",
    where: "Top bar, next to Sign out",
    summary: "Show the app in English, French, German, Spanish, Italian, Portuguese or Dutch.",
    keywords: ["language", "translate", "french", "german", "spanish", "italian", "portuguese", "dutch", "english"],
    steps: [
      "Click the **Language** drop-down in the top bar, next to **Sign out**.",
      "Choose your language. The page reloads and the menus, buttons and messages change.",
    ],
    see: "Everything on screen is shown in the language you chose. Your choice is saved, so it is the same next time you sign in.",
    callouts: [
      { kind: "note", text: "The translations are a first draft, and anything not translated yet stays in English. The guide and its PDF download are translated too, but text an admin has changed in the app stays as it was written." },
    ],
  },
  {
    ...blank,
    id: "daily-routine",
    title: "Your routine: what to check and when",
    where: "My Timesheet, Schedule and Lead Summary",
    summary: "A simple daily and weekly rhythm that keeps everything up to date.",
    keywords: ["daily", "weekly", "routine", "habit", "keep up to date", "up to date", "review"],
    steps: [
      "**Every day:** log the hours you worked on **My Timesheet** (see Log your hours).",
      "**Every day:** glance at **Schedule and Lead Summary**. Your scheduled hours can change, and a **Hours changed** banner will tell you when they do.",
      "**Every week:** check the cards at the top of **My Timesheet** to see how many hours you have left on each campaign this week.",
      "**Every month:** open **My Summary** to see your total hours by campaign and week.",
    ],
    callouts: [
      {
        kind: "note",
        text: "Keeping your timesheet up to date means admins are not flooded with questions about missing or unusual hours.",
      },
    ],
  },
];

const timesheet: GuideItem[] = [
  {
    ...blank,
    id: "hours-changed",
    title: "See when your assigned hours have changed",
    where: "My Timesheet (top of the page)",
    summary: "A blue banner tells you when an admin changes your assigned hours.",
    keywords: ["banner", "notification", "notice", "changed", "assigned hours", "update", "alert"],
    steps: [
      "Open **My Timesheet**. If your assigned hours changed, a blue banner appears at the top: **Hours changed. Your assigned hours have been updated.**",
      "Click **View** to go straight to **Schedule and Lead Summary** and see the new numbers.",
      "Click the **x** in the corner to dismiss the banner without looking.",
    ],
    see: "The banner disappears once you click **View** or **x**, and does not come back until your hours change again.",
  },
  {
    ...blank,
    id: "hours-left",
    title: "See how many hours you have left",
    where: "My Timesheet (cards at the top)",
    summary: "One card per campaign shows this week's hours used, hours left and the campaign total.",
    keywords: ["hours left", "remaining", "budget", "over", "red", "progress bar", "assigned", "countdown", "this week"],
    intro: [
      "At the top of **My Timesheet** you get one card for every campaign that has hours scheduled for the current week. Each card shows:",
    ],
    steps: [
      "The campaign name.",
      "**This week** with the dates of the scheduled week.",
      "A progress bar, plus **logged / assigned** hours, for example **12 / 15h**.",
      "How many hours are **left**, or how many you are **over**.",
      "**Campaign total**: all hours logged against all hours assigned for the whole campaign.",
    ],
    see: "A blue bar while you are under your hours, a green bar when you hit them exactly, and a red bar with **over** when you go beyond them.",
    callouts: [
      {
        kind: "note",
        text: "Hours are counted by UK date. A campaign with no scheduled week running today does not get a card.",
      },
      {
        kind: "note",
        text: "Going over only turns the card red, unless an admin has switched on the weekly limit for you on that campaign (see Understand \"Weekly limit reached\").",
      },
    ],
  },
  {
    ...blank,
    id: "views",
    title: "Switch between Month, Week and Day",
    where: "My Timesheet > Month / Week / Day",
    summary: "Choose how many days the grid shows and move forwards and backwards in time.",
    keywords: ["month", "week", "day", "view", "calendar", "navigate", "arrows", "today", "date picker", "go to date"],
    steps: [
      "Open **My Timesheet**.",
      "Under the **My Timesheet** heading, click **Month** (every day of the month), **Week** (seven days, Monday to Sunday) or **Day** (a single day).",
      "Use the arrows to move back or forward by a month, week or day.",
      "The middle button shows what you are looking at: the month and year (for example **December 2026**), the week's dates (for example **14 Dec – 20 Dec 2026**) or the date. In Month and Week view, click it to jump back to the current month or week.",
      "In Day view, click the date to pick any date from the calendar.",
    ],
    see: "The grid redraws for the period you chose, and your total hours logged for it appear at the right (**Day total**, **Week total** or **Month total**).",
    callouts: [
      { kind: "tip", text: "The app remembers whether you last used Month or Week and opens that next time. Day view is never remembered." },
    ],
  },
  {
    ...blank,
    id: "time-zone",
    title: "Check the times match your clock",
    where: "My Timesheet",
    summary: "Times are shown on your own clock and saved as UK time.",
    keywords: ["timezone", "time zone", "utc", "gmt", "bst", "uk time", "clock", "offset", "daylight", "hour off"],
    steps: [
      "Look at the times down the left of the grid and compare them with the clock where you work.",
      "If they look an hour or more out, tell an admin. Only an admin can change your time zone.",
    ],
    see: "Times that match your own clock.",
    callouts: [
      {
        kind: "note",
        text: "You always type and read your own local times. Behind the scenes everything is saved as UK time (switching between BST and GMT automatically), which is why the Schedule page counts hours by UK date.",
      },
      {
        kind: "note",
        text: "Example for an agent in Johannesburg (UTC+2 all year). In winter the UK is on GMT, so 09:00 in the UK is 11:00 for you. In summer the UK is on BST (one hour ahead of GMT), so the same 09:00 in the UK is 10:00 for you. You do not need to do any sums: log the times on your own clock and the timesheet converts them.",
      },
    ],
  },
  {
    ...blank,
    id: "view-window",
    title: "Choose which hours of the day you see",
    where: "My Timesheet > View window",
    summary: "Show only the hours you work instead of all 24.",
    keywords: ["view window", "hours shown", "hide", "columns", "earlier", "later", "24 hours", "working hours", "show"],
    steps: [
      "Open **My Timesheet** and click the **View window** button in the top-left corner of the grid, under **Day** (it shows your current window, for example **09:00-17:00**).",
      "In **Edit hours shown**, choose **Show from** and **Show until**.",
      "Click **Save**. Or click **Show full 24 hours** to see the whole day.",
    ],
    see: "The grid now only has columns for the hours you picked.",
    mistakes: [
      "Choosing an end time that is not after the start time. You will see **End time must be after start time.**",
    ],
    callouts: [
      { kind: "note", text: "This only changes what you see. Hours you logged outside the window are not deleted." },
    ],
  },
  {
    ...blank,
    id: "my-projects",
    title: "See which campaigns you can log time on",
    where: "My Timesheet > projects button",
    summary: "The projects button lists every campaign assigned to you.",
    keywords: ["projects", "campaigns", "assigned", "list", "which campaign", "my campaigns"],
    steps: [
      "Open **My Timesheet**.",
      "Click the button that says how many you have, for example **3 projects**.",
      "A list shows each campaign.",
    ],
    see: "Each campaign you are on, one per line. Slots you fill in the grid carry the campaign name.",
    callouts: [
      { kind: "note", text: "Everyone sees the same pages. What differs from person to person is which campaigns they are on, so your list may be longer or shorter than a colleague's." },
      { kind: "tip", text: "A campaign missing from the list means you are not assigned to it, or it has been archived. See \"A campaign is missing\"." },
    ],
  },
  {
    ...blank,
    id: "log-hours",
    title: "Log your hours",
    where: "My Timesheet > grid > Assign project",
    summary: "Select half-hour slots and give them a campaign.",
    keywords: ["log", "enter", "fill in", "add hours", "record", "assign project", "book", "timesheet", "cell", "slot", "start"],
    intro: ["Each box in the grid is a half-hour. In Month and Week view the days run down the side and the times run across the top; in Day view the times run down."],
    steps: [
      "Open **My Timesheet** and choose **Month**, **Week** or **Day**.",
      "Click a slot to select it, or click and drag across several. Selected slots turn blue.",
      "A bar appears at the bottom of the screen saying how many slots are selected.",
      "Click **Assign project** and pick the campaign from the list.",
      "The slots fill with the campaign's colour and name. The screen dims for a moment while it saves.",
    ],
    see: "Coloured slots in the grid, the title updating your total hours, and the hours-left cards moving.",
    mistakes: [
      "Picking the wrong campaign. Select the same slots again and assign the right one: it replaces what was there.",
      "Expecting a save button. There is none: the hours save the moment you choose a campaign.",
    ],
    callouts: [{ kind: "tip", text: "Assigning a campaign replaces whatever was in the selected slots." }],
  },
  {
    ...blank,
    id: "select-slots",
    title: "Select lots of slots quickly",
    where: "My Timesheet > grid",
    summary: "Click and drag across slots, click again to deselect.",
    keywords: ["select", "drag", "multiple", "many", "range", "deselect", "unselect", "cancel", "whole day"],
    steps: [
      "Click one slot to select it. Click it again to deselect it.",
      "To select a run of slots, press on the first one, hold the mouse button and drag across the rest.",
      "If you start dragging on a slot that is already selected, the drag deselects instead.",
      "In the blue bar at the bottom, click **Cancel** to clear the whole selection.",
    ],
    see: "Selected slots show in blue, and the bar at the bottom counts them.",
    callouts: [
      { kind: "note", text: "Changing the month, week, day or view clears your selection, so assign your campaign before you navigate away." },
    ],
  },
  {
    ...blank,
    id: "fix-hours",
    title: "Change or clear hours you logged by mistake",
    where: "My Timesheet > grid > Clear / Assign project",
    summary: "Select the slots, then clear them or give them the right campaign.",
    keywords: ["fix", "change", "edit", "undo", "correct", "wrong", "mistake", "remove", "delete", "clear", "erase", "wrong campaign"],
    steps: [
      "Open **My Timesheet** and go to the day you need.",
      "Select the slots that are wrong.",
      "In the blue bar, click **Clear** to empty them, or **Assign project** and choose the right campaign.",
    ],
    see: "The slots empty (or change colour) and your totals update.",
    mistakes: [
      "Trying to change striped slots. Those are on a campaign you are no longer assigned to (or that was archived), and only an admin can change them.",
    ],
    callouts: [
      {
        kind: "warning",
        text: "Every change is recorded in an audit trail that admins can see. Correcting a genuine mistake is fine, but please do not rewrite hours you did not work.",
      },
    ],
  },
  {
    ...blank,
    id: "past-and-future",
    title: "Fill in hours for earlier days, or ahead of time",
    where: "My Timesheet > Month / Week / Day",
    summary: "You can log past days and plan ahead, within your scheduled hours.",
    keywords: ["backfill", "back fill", "past", "yesterday", "ahead", "prefill", "pre-fill", "future", "forgot", "catch up", "earlier"],
    steps: [
      "Use the arrows (or the date button in Day view) to reach the day you want.",
      "Select the slots and click **Assign project**, exactly as you would for today.",
    ],
    see: "The slots fill in as normal.",
    callouts: [
      { kind: "note", text: "Filling in earlier days is normal and allowed. Filling in ahead of time is fine too, as long as you stay within the hours scheduled for that week." },
      { kind: "note", text: "Changes to earlier days are recorded in the audit trail, with who made them and when." },
      { kind: "tip", text: "Try to keep your timesheet current day by day. It keeps your hours-left cards honest and keeps admins from chasing you." },
    ],
  },
  {
    ...blank,
    id: "weekly-limit",
    title: "Understand \"Weekly limit reached\"",
    where: "My Timesheet (red banner above the grid)",
    summary: "Why you cannot log more than your scheduled hours on some campaigns.",
    keywords: ["limit", "weekly limit", "cannot log", "blocked", "restricted", "restriction", "stay within schedule", "too many hours", "error", "red banner"],
    steps: [
      "Select your slots and click **Assign project** as usual.",
      "If you are over your scheduled hours for that week, a red banner appears: **Weekly limit reached for** the campaign and dates, followed by how many hours you are scheduled for and what this would make it.",
      "Your selection stays in place so nothing is lost. Click **Dismiss** to close the banner.",
      "Remove some hours from that week, or ask an admin for more hours.",
    ],
    see: "The hours are not saved and the red banner explains why.",
    callouts: [
      { kind: "note", text: "This limit is only switched on for some agents on some campaigns. Where it is off, going over just turns your hours-left card red." },
      { kind: "note", text: "The limit counts hours per scheduled week. Days outside any scheduled week, and weeks where you have no hours assigned, are not limited." },
    ],
  },
  {
    ...blank,
    id: "project-summary",
    title: "See a quick summary of your hours by campaign",
    where: "My Timesheet > Project Summary",
    summary: "A pop-up with half-hours, hours and days per campaign for the month or week.",
    keywords: ["project summary", "totals", "by campaign", "by project", "half hours", "days", "summary", "total hours"],
    steps: [
      "Open **My Timesheet** and click **Project Summary**.",
      "Use the arrows (and **Today** or **This week**) to move between months, or between weeks if you had Week view open.",
      "Read the table: **Project**, **1/2 hrs** (the number of half-hour slots), **Hours** and **Days** (hours divided by the day length shown in the column heading).",
      "Click **Close** when you are done.",
    ],
    see: "A table with a **Total** row at the bottom.",
    callouts: [{ kind: "tip", text: "For a full month and week breakdown, use **My Summary** instead (see See your hours by month and week)." }],
  },
  {
    ...blank,
    id: "log-leads",
    title: "Log a lead",
    where: "My Timesheet > Leads",
    summary: "Add, change or remove the leads you got on a campaign this month.",
    keywords: ["lead", "leads", "add lead", "lead type", "bonus", "log lead", "record lead", "sale", "prospect", "remove lead"],
    intro: ["Leads are counted per calendar month. In Week view the leads shown belong to the month the visible week starts in."],
    steps: [
      "Open **My Timesheet** and click **Leads**.",
      "At the top, use the drop-down to choose the campaign.",
      "Under **Name**, type the lead's name. Choose the **Type** and the **Date** (today, unless you change it).",
      "Click **Add**. The lead appears in the list.",
      "To change a lead, edit its name, date or type right in the list. To remove one, click **Remove**.",
    ],
    see: "The lead in the list for that campaign, and later in your bonuses on **Schedule and Lead Summary** if it earns one.",
    mistakes: [
      "Picking a date outside the month you are viewing. A lead's date must fall inside that month.",
    ],
    callouts: [
      { kind: "warning", text: "Only use **Remove** for a lead you added by mistake. Leads that are accurate should stay, because bonuses are calculated from them." },
    ],
  },
];

const summary: GuideItem[] = [
  {
    ...blank,
    id: "my-summary-month",
    title: "See your hours by month and week",
    where: "My Summary",
    summary: "Your total hours per campaign for a month, and week by week.",
    keywords: ["summary", "my summary", "monthly", "hours worked", "total", "report", "by project", "week by week", "month total"],
    steps: [
      "Click **My Summary** in the sidebar.",
      "The month you are looking at is in the middle of the top bar, and your **Month total** hours are at the right.",
      "Read **By project** for your total hours on each campaign.",
      "Read **Week by week** for each week of the month, one column per campaign, with a **Total** column and a **Month** row at the bottom.",
    ],
    see: "Grey cells where you logged nothing. Weeks run Monday to Sunday, and the first and last weeks are cut at the edges of the month so the rows add up to the month total.",
    callouts: [{ kind: "note", text: "My Summary uses your own time zone, unlike the Schedule page, which counts by UK date." }],
  },
  {
    ...blank,
    id: "my-summary-change-month",
    title: "Look at a different month",
    where: "My Summary > month controls",
    summary: "Move between months or jump to a specific one.",
    keywords: ["previous month", "last month", "next month", "month picker", "go to month", "this month", "history"],
    steps: [
      "On **My Summary**, use the arrows to go one month back or forward.",
      "Or click the month name in the middle and pick a month from the calendar.",
      "When you are not on the current month, a **This month** button appears. Click it to come back to now.",
    ],
    see: "A new month and its totals. If you logged nothing you will see **No hours logged in** that month.",
  },
];

const schedule: GuideItem[] = [
  {
    ...blank,
    id: "schedule-view",
    title: "See the hours you are scheduled for",
    where: "Schedule and Lead Summary",
    summary: "Your assigned hours for each campaign, week by week, next to what you have logged.",
    keywords: ["schedule", "assigned hours", "scheduled", "hours assigned", "weeks", "allocation", "how many hours", "logged", "campaign total"],
    steps: [
      "Click **Schedule and Lead Summary** in the sidebar.",
      "Use the month selector under the heading to pick a month (arrows to move, or click the month name). The page opens on the current month.",
      "Find your campaign. Each one has its own box with a column for every scheduled week that touches that month.",
      "Under each week you will see your assigned hours, with **logged** (what you have actually logged that week) just below.",
      "The **Total** column adds up the weeks shown for that month.",
    ],
    see: "The current week highlighted in blue. A dash means no hours are assigned for that week.",
    callouts: [
      { kind: "warning", text: "These numbers are subject to change, so please review them daily to stay up to date." },
      { kind: "note", text: "Hours are counted by UK date, so your **logged** figure can look different from your own-time-zone totals on My Summary." },
    ],
  },
  {
    ...blank,
    id: "lead-bonuses",
    title: "See your lead bonuses",
    where: "Schedule and Lead Summary > Lead bonuses",
    summary: "The bonuses you earned from leads, month by month.",
    keywords: ["bonus", "lead bonus", "lead bonuses", "earnings", "payout", "money", "commission", "rate", "total bonus"],
    steps: [
      "Open **Schedule and Lead Summary** and scroll to **Lead bonuses**.",
      "Use the month selector under the heading to move between months.",
      "Read the table: **Campaign**, **Lead type**, **Name** and **Bonus**, with a **Total bonus** line at the bottom.",
    ],
    see: "One row for every lead that earned a bonus in that month.",
    callouts: [
      { kind: "note", text: "This section only appears when you have at least one bonus in the month you are looking at." },
    ],
  },
];

const thisGuide: GuideItem[] = [
  {
    ...blank,
    id: "download-guide",
    title: "Download this guide as a PDF",
    where: "Help > Download PDF",
    summary: "Get a printable copy of this whole guide.",
    keywords: ["pdf", "download", "export", "print", "save", "offline", "copy", "guide"],
    steps: ["Click **Help** in the sidebar.", "Click **Download PDF**."],
    see: "A PDF named **GSA Timesheet Agent Guide** with the month and year. It has a cover, contents and page numbers, and every question and answer is included.",
  },
  {
    ...blank,
    id: "who-to-contact",
    title: "Find out who to contact",
    where: "Help > Who to contact",
    summary: "Who to ask about admin, scheduling and technical problems.",
    keywords: ["contact", "help", "support", "email", "admin", "who", "ask", "problem", "report"],
    steps: ["Open **Help** and scroll to **Who to contact**.", "Choose the right person for your problem and email them."],
    see: "The names and email addresses of the current head admin and head technical contacts.",
  },
];

const trouble = {
  timesheet: [
    {
      ...blank,
      id: "tr-cannot-click",
      title: "I cannot change some slots",
      where: "My Timesheet",
      summary: "Striped slots are read-only because you are no longer on that campaign.",
      keywords: ["striped", "hatched", "locked", "read only", "cannot edit", "cannot click", "stuck", "disabled"],
      steps: [
        "Look at the slot. If it has diagonal stripes, its campaign is shown with **(unassigned)** or **(inactive)** in the legend.",
        "That means you were taken off the campaign, or it was archived. The hours stay on your record but you cannot edit them.",
        "If they are wrong, ask an admin to correct them.",
      ],
    },
    {
      ...blank,
      id: "tr-missing-campaign",
      title: "A campaign is missing from my list",
      where: "My Timesheet > Assign project",
      summary: "You can only log time on campaigns that are assigned to you and still active.",
      keywords: ["missing campaign", "missing project", "not in list", "cannot find campaign", "no projects", "no projects assigned"],
      steps: [
        "Click the **projects** button on **My Timesheet** to see your list.",
        "If the campaign is not there, you have not been assigned to it yet, or it has been archived.",
        "Ask an admin to assign you. You will see **No projects assigned to this agent yet** if you have none at all.",
      ],
    },
    {
      ...blank,
      id: "tr-limit",
      title: "I see \"Weekly limit reached\"",
      where: "My Timesheet",
      summary: "You are about to go over your scheduled hours for that week.",
      keywords: ["weekly limit reached", "limit", "cannot save hours", "over schedule"],
      steps: [
        "Read the red banner: it names the campaign, the week and your scheduled hours.",
        "Either log fewer hours that week, or ask an admin to increase your hours.",
        "See Understand \"Weekly limit reached\" for the full explanation.",
      ],
    },
    {
      ...blank,
      id: "tr-hour-off",
      title: "My times look an hour or more out",
      where: "My Timesheet",
      summary: "Your time zone is set by an admin.",
      keywords: ["wrong time", "time off", "an hour out", "time zone wrong", "bst", "gmt", "daylight saving", "clock"],
      steps: [
        "Compare the times down the left of the grid with your own clock.",
        "If they are out, ask an admin to correct your time zone.",
        "Remember the clocks changing (BST and GMT) can shift UK times by an hour at certain times of year; the timesheet handles this for you.",
      ],
    },
    {
      ...blank,
      id: "tr-no-hours-visible",
      title: "I cannot see the early or late hours",
      where: "My Timesheet > View window",
      summary: "Your view window may be hiding them.",
      keywords: ["missing hours", "cannot see 6am", "cannot see night", "hidden hours", "columns missing"],
      steps: [
        "Click **View window**.",
        "Click **Show full 24 hours**, then **Save**.",
      ],
    },
    {
      ...blank,
      id: "tr-saving",
      title: "The screen went dim and nothing is happening",
      where: "My Timesheet and every other page",
      summary: "A dim screen with a spinner means a save is in progress.",
      keywords: ["spinner", "loading", "frozen", "stuck", "dim", "slow", "saving", "not responding"],
      steps: [
        "Wait a few seconds. The screen dims on purpose while something saves so you cannot start a second action by accident.",
        "If it is still dim after about a minute, refresh the page and check whether your change was saved.",
        "If it keeps happening, contact the head technical (see Who to contact).",
      ],
    },
  ],
  summary: [
    {
      ...blank,
      id: "tr-totals-differ",
      title: "My totals do not match between pages",
      where: "My Summary, Schedule and Lead Summary",
      summary: "My Summary uses your time zone; the Schedule page counts by UK date.",
      keywords: ["totals different", "mismatch", "not matching", "does not add up", "wrong total", "different numbers"],
      steps: [
        "**My Summary** and **My Timesheet** use your own time zone.",
        "**Schedule and Lead Summary** counts logged hours by UK date, in the weeks your admin set up.",
        "Hours near midnight can therefore fall on different days. If the gap is bigger than that, tell an admin.",
      ],
    },
  ],
  schedule: [
    {
      ...blank,
      id: "tr-no-campaigns",
      title: "It says I have no assigned campaigns, or no weeks",
      where: "Schedule and Lead Summary",
      summary: "You have not been assigned yet, or no weeks have been set up.",
      keywords: ["no campaigns", "no weeks", "empty", "nothing here", "not assigned"],
      steps: [
        "**You have no assigned campaigns yet** means an admin has not added you to a campaign.",
        "**No weeks have been set up for this campaign yet** means the campaign has no schedule yet.",
        "Ask an admin to sort either out.",
      ],
    },
    {
      ...blank,
      id: "tr-no-bonus",
      title: "I do not see Lead bonuses",
      where: "Schedule and Lead Summary",
      summary: "The section only shows when you have a bonus that month.",
      keywords: ["no bonus", "bonus missing", "where is my bonus", "lead bonus not showing"],
      steps: [
        "Use the month selector under the heading to check other months.",
        "If you expected a bonus, check that your leads are logged on **My Timesheet > Leads** with dates inside the month.",
        "If they are, ask an admin whether a bonus rate has been set for that week.",
      ],
    },
  ],
  signIn: [
    {
      ...blank,
      id: "tr-sign-in",
      title: "I cannot sign in",
      where: "Sign-in page",
      summary: "Double-check your details and try again; if it fails again, contact an admin.",
      keywords: ["cannot login", "cannot sign in", "access denied", "not authorised", "wrong account", "google error", "locked out"],
      steps: [
        "Double-check all your sign-in details: the right work Google account, and the right email and password.",
        "Try again.",
        "If it fails a second time, contact an admin (see Who to contact).",
      ],
    },
  ],
};

const rules: GuideItem[] = [
  {
    ...blank,
    id: "rule-audit",
    title: "Timesheet entries are subject to audit",
    where: "Good to know",
    summary: "Every change to a timesheet is recorded and can be reviewed.",
    keywords: ["audit", "trail", "recorded", "reviewed", "checked", "history", "logged changes", "tracking"],
    steps: [
      "Every time hours are added, changed or cleared, the app records who did it and when.",
      "Admins can review this record at any time, so please log your hours accurately and honestly.",
    ],
  },
  {
    ...blank,
    id: "rule-not-binding",
    title: "Assigned hours are not binding and may change",
    where: "Good to know",
    summary: "Your scheduled hours can change, so check them regularly.",
    keywords: ["not binding", "subject to change", "assigned hours", "schedule change", "guarantee", "hours can change"],
    steps: [
      "The hours assigned to you on **Schedule and Lead Summary** are a plan, not a promise.",
      "They can be changed by an admin at any time. A blue **Hours changed** banner appears on **My Timesheet** when they do.",
      "Review your schedule daily to stay up to date.",
    ],
  },
  {
    ...blank,
    id: "rule-admin-view",
    title: "What admins can see about you",
    where: "Good to know",
    summary: "Admins can see the hours and leads you log, and the record of changes.",
    keywords: ["privacy", "admins see", "who can see", "visible", "monitor", "tracking"],
    steps: [
      "Admins can see the hours and leads you log, and the schedule assigned to you.",
      "They can also see the audit trail: who added, changed or cleared entries on your timesheet, and when.",
    ],
  },
];

export function buildAgentGuide(): Guide {
  return numberGuide(
    {
      id: "agent",
      title: "GSA Timesheet: Agent Guide",
      version: "Version 1.3 · December 2026",
      updated: "2026-12-17",
      intro: [
        "This guide shows you how to use the GSA Timesheet as an agent: how to log your hours and leads, check your scheduled hours, and see what you have worked.",
        "It is written to be read in any order. Use the search box to jump straight to what you need, or browse the task list below. Everything has the same layout: what the task is, where to do it, the steps, what you should see, and the mistakes people commonly make.",
        "You only use three pages: **My Timesheet**, **My Summary** and **Schedule and Lead Summary**. If something is not covered here, see Who to contact.",
      ],
      sections: [
        { id: "getting-started", title: "Getting started", kind: "task", defaultOpen: false, items: gettingStarted },
        { id: "my-timesheet", title: "My Timesheet", kind: "task", defaultOpen: false, items: timesheet },
        { id: "my-summary", title: "My Summary", kind: "task", defaultOpen: false, items: summary },
        { id: "schedule", title: "Schedule and Lead Summary", kind: "task", defaultOpen: false, items: schedule },
        { id: "this-guide", title: "This guide", kind: "task", defaultOpen: false, items: thisGuide },
        {
          id: "troubleshooting",
          title: "Troubleshooting",
          kind: "trouble",
          intro: "Something not working? Find your page below.",
          defaultOpen: false,
          groups: [
            { id: "tr-ts", title: "My Timesheet", items: trouble.timesheet },
            { id: "tr-sum", title: "My Summary", items: trouble.summary },
            { id: "tr-sched", title: "Schedule and Lead Summary", items: trouble.schedule },
            { id: "tr-in", title: "Signing in", items: trouble.signIn },
          ],
        },
        { id: "good-to-know", title: "Good to know", kind: "rules", defaultOpen: false, items: rules },
        {
          id: "glossary",
          title: "Glossary",
          kind: "glossary",
          defaultOpen: false,
          terms: [
            { term: "Campaign", def: "The work you log time against. The app also calls it a project; they mean the same thing." },
            { term: "Slot (half-hour)", def: "One box in the timesheet grid, equal to 30 minutes. Two slots make an hour." },
            { term: "1/2 hrs", def: "A count of half-hour slots, as shown in Project Summary. 8 half-hours is 4 hours." },
            { term: "Assigned hours", def: "The hours an admin has scheduled for you on a campaign for a given week. A plan that can change." },
            { term: "Hours left / over", def: "Assigned hours minus logged hours for the week. Over means you have logged more than assigned." },
            { term: "Week", def: "A week always runs Monday to Sunday." },
            { term: "UK time", def: "The clock every hour is saved on, switching between BST and GMT. You always see your own local time on the timesheet." },
            { term: "View window", def: "The hours of the day you choose to see in the grid. It changes what you see, not what is saved." },
            { term: "Weekly limit", def: "An optional rule an admin can switch on for you on a campaign, stopping you logging more hours in a week than you are scheduled for." },
            { term: "Striped slot", def: "A slot on a campaign you are no longer assigned to, or that was archived. You can see it but not change it." },
            { term: "Lead", def: "A prospect or sale you log on My Timesheet > Leads, counted per calendar month." },
            { term: "Lead type", def: "The category of a lead, chosen when you add it." },
            { term: "Lead bonus", def: "Money earned on a lead, shown on Schedule and Lead Summary once a rate is set." },
            { term: "Audit trail", def: "The automatic record of every change made to a timesheet." },
          ],
        },
        { id: "contacts", title: "Who to contact", kind: "contacts", defaultOpen: false },
        { id: "whats-new", title: "What's new", kind: "news", defaultOpen: false },
      ],
      news: [
        { date: "2026-12-17", text: "Schedule and Lead Summary now has a month selector, so you can look at previous months.", itemId: "schedule-view" },
        { date: "2026-12-17", text: "Polish: loading placeholders, a clear error page, short confirmation messages when something is saved, a slide-out menu on phones, and a warning before you leave a page with unsaved changes.", itemId: "download-guide" },
        { date: "2026-12-17", text: "Help: About this guide is now a collapsible section, and every section starts collapsed.", itemId: "download-guide" },
        { date: "2026-12-17", text: "A small spinner now replaces the icon in the left menu while a page is loading, so you know your click registered.", itemId: "view-window" },
        { date: "2026-12-17", text: "The View window button moved to the top-left corner of the timesheet grid.", itemId: "view-window" },
        { date: "2026-12-17", text: "The time zone line above the timesheet grid was removed. If your times look out, ask an admin.", itemId: "time-zone" },
        { date: "2026-12-16", text: "You can now change the language of the app from the top bar.", itemId: "language" },
        { date: "2026-12-15", text: "Added a UK-time example, a note for new agents with an empty timesheet, and what admins can see about you.", itemId: "rule-admin-view" },
        { date: "2026-12-09", text: "The Help guide was added to the timesheet, with search and a PDF download.", itemId: "download-guide" },
      ],
    },
    "G"
  );
}
