// Screenshots that ship with the app (generated). Each is shown on one guide task, before any
// screenshots admins add themselves. The pictures live in ./data/<id>.ts and load only when asked for.
export type BuiltinShot = { id: string; guide: "agent" | "admin"; item: string; caption: string; w: number; h: number };

export const BUILTIN_SHOTS: BuiltinShot[] = [
 {
  "id": "b-lang-bar",
  "guide": "agent",
  "item": "language",
  "caption": "(1) The Language drop-down, next to Sign out.",
  "w": 470,
  "h": 56
 },
 {
  "id": "b-lang-list",
  "guide": "agent",
  "item": "language",
  "caption": "The language list. Pick one and the page reloads.",
  "w": 180,
  "h": 277
 },
 {
  "id": "b-views-bar",
  "guide": "agent",
  "item": "views",
  "caption": "(1) Month, Week or Day. (2) The arrows move back or forward; the middle button shows the period you are looking at.",
  "w": 583,
  "h": 165
 },
 {
  "id": "b-views-month",
  "guide": "agent",
  "item": "views",
  "caption": "Month view: every day of the month runs down the side. (1) Your total hours for the month.",
  "w": 1300,
  "h": 608
 },
 {
  "id": "b-views-week",
  "guide": "agent",
  "item": "views",
  "caption": "Week view: Monday to Sunday. (1) Your total hours for the week.",
  "w": 1300,
  "h": 468
 },
 {
  "id": "b-views-day",
  "guide": "agent",
  "item": "views",
  "caption": "Day view: one day, with the times running down the side.",
  "w": 645,
  "h": 775
 },
 {
  "id": "b-vw-btn",
  "guide": "agent",
  "item": "view-window",
  "caption": "(1) The View window button shows the hours currently displayed.",
  "w": 1000,
  "h": 180
 },
 {
  "id": "b-vw-dialog",
  "guide": "agent",
  "item": "view-window",
  "caption": "(1) Show from and Show until. (2) Show full 24 hours. (3) Save.",
  "w": 643,
  "h": 240
 },
 {
  "id": "b-projects-btn",
  "guide": "agent",
  "item": "my-projects",
  "caption": "(1) The projects button lists every campaign assigned to you.",
  "w": 583,
  "h": 165
 },
 {
  "id": "b-log-grid",
  "guide": "agent",
  "item": "log-hours",
  "caption": "(1) Each box is a half-hour. Coloured boxes are hours already logged against a campaign.",
  "w": 1300,
  "h": 381
 },
 {
  "id": "b-summary-btn",
  "guide": "agent",
  "item": "project-summary",
  "caption": "(1) Click Project Summary to see half-hours, hours and days per campaign.",
  "w": 583,
  "h": 165
 },
 {
  "id": "b-leads-btn",
  "guide": "agent",
  "item": "log-leads",
  "caption": "(1) Click Leads to add, change or remove leads.",
  "w": 583,
  "h": 165
 },
 {
  "id": "b-mysummary",
  "guide": "agent",
  "item": "my-summary-month",
  "caption": "(1) Month controls. (2) Your total hours for the month. (3) By project. (4) Week by week.",
  "w": 1255,
  "h": 721
 },
 {
  "id": "b-mysummary-nav",
  "guide": "agent",
  "item": "my-summary-change-month",
  "caption": "(1) Arrows move one month back or forward. Click the month name to pick a month from the calendar.",
  "w": 560,
  "h": 66
 },
 {
  "id": "b-schedule",
  "guide": "agent",
  "item": "schedule-view",
  "caption": "(1) Month selector. (2) One box per campaign, a column for every scheduled week. (3) Total for the month.",
  "w": 1300,
  "h": 606
 },
 {
  "id": "b-a-help",
  "guide": "admin",
  "item": "a-map",
  "caption": "(1) The ? button next to every page title opens help for that page.",
  "w": 347,
  "h": 132
 },
 {
  "id": "b-a-ov",
  "guide": "admin",
  "item": "a-overview",
  "caption": "(1) Month selector. (2) The cards. (3) Hours by Project. (4) Daily Hours: Last 30 Days.",
  "w": 1300,
  "h": 601
 },
 {
  "id": "b-a-ov-hours",
  "guide": "admin",
  "item": "a-overview",
  "caption": "Click Hours logged this month for hours per caller and per project.",
  "w": 621,
  "h": 882
 },
 {
  "id": "b-a-ov-active",
  "guide": "admin",
  "item": "a-overview",
  "caption": "Agents active this month, with a link to each agent.",
  "w": 633,
  "h": 511
 },
 {
  "id": "b-a-ov-pie",
  "guide": "admin",
  "item": "a-overview",
  "caption": "Switch the chart between Bar and Pie. Hover for a slice's hours; click to zoom in.",
  "w": 792,
  "h": 397
 },
 {
  "id": "b-a-ov-daily",
  "guide": "admin",
  "item": "a-overview",
  "caption": "Daily Hours: hover a point for that day's hours; click to zoom in.",
  "w": 797,
  "h": 388
 },
 {
  "id": "b-a-ag-find",
  "guide": "admin",
  "item": "a-view-agent",
  "caption": "(1) Search by name. (2) View assigned projects. (3) View timesheet. (4) Hours this month.",
  "w": 1300,
  "h": 602
 },
 {
  "id": "b-a-ag-tz",
  "guide": "admin",
  "item": "a-timezone",
  "caption": "(1) The Timezone column. Click a box and start typing a place; leave it blank for UK time.",
  "w": 1300,
  "h": 602
 },
 {
  "id": "b-a-ag-role",
  "guide": "admin",
  "item": "a-role",
  "caption": "(1) The Role drop-down: agent or admin.",
  "w": 1300,
  "h": 602
 },
 {
  "id": "b-a-ag-contact",
  "guide": "admin",
  "item": "a-contact-role",
  "caption": "(1) Guide contact: Head admin, Head technical or none.",
  "w": 1300,
  "h": 602
 },
 {
  "id": "b-a-ag-lang",
  "guide": "admin",
  "item": "a-language",
  "caption": "(1) The Language drop-down for each agent.",
  "w": 1300,
  "h": 602
 },
 {
  "id": "b-a-ag-archive",
  "guide": "admin",
  "item": "a-archive-agent",
  "caption": "(1) Archive. Archived agents move to the Archived tab.",
  "w": 1300,
  "h": 602
 },
 {
  "id": "b-a-ag-archived",
  "guide": "admin",
  "item": "a-archive-agent",
  "caption": "(1) Restore brings an archived agent back. (2) Switch between Active and Archived.",
  "w": 1300,
  "h": 346
 },
 {
  "id": "b-a-pr-add",
  "guide": "admin",
  "item": "a-add-project",
  "caption": "(1) + Add project.",
  "w": 1300,
  "h": 476
 },
 {
  "id": "b-a-pr-assign",
  "guide": "admin",
  "item": "a-assign-agents",
  "caption": "(1) Assigned agents for each project (none until you assign them).",
  "w": 1300,
  "h": 476
 },
 {
  "id": "b-a-pr-archive",
  "guide": "admin",
  "item": "a-archive-project",
  "caption": "(1) Archive. (2) Switch between Active and Archived projects.",
  "w": 1300,
  "h": 476
 },
 {
  "id": "b-a-pr-groups",
  "guide": "admin",
  "item": "a-groups",
  "caption": "(1) Campaign groups: click to open.",
  "w": 1300,
  "h": 186
 },
 {
  "id": "b-a-groups",
  "guide": "admin",
  "item": "a-groups",
  "caption": "(1) + New group. (2) Edit a group.",
  "w": 1300,
  "h": 146
 },
 {
  "id": "b-a-ah-list",
  "guide": "admin",
  "item": "a-assign-hours",
  "caption": "(1) The four tabs. (2) Search campaigns. (3) Click a campaign to open it. (4) Autofill campaign.",
  "w": 1300,
  "h": 563
 },
 {
  "id": "b-a-ah-hours",
  "guide": "admin",
  "item": "a-assign-hours",
  "caption": "(1) Fill sets one week for everyone. (2) Autofill campaign. (3) The number in brackets is what the agent has logged.",
  "w": 1300,
  "h": 391
 },
 {
  "id": "b-a-weeks",
  "guide": "admin",
  "item": "a-weeks",
  "caption": "(1) The weeks, one column each; click a week's dates to change them. (2) + Add week.",
  "w": 1300,
  "h": 391
 },
 {
  "id": "b-a-lb",
  "guide": "admin",
  "item": "a-lead-bonus",
  "caption": "(1) Currency. (2) Fill. (3) Total bonus for each week.",
  "w": 1300,
  "h": 400
 },
 {
  "id": "b-a-lb-n",
  "guide": "admin",
  "item": "a-lead-bonus",
  "caption": "Number of leads: counted automatically from agents' timesheets (read-only).",
  "w": 1300,
  "h": 342
 },
 {
  "id": "b-a-res",
  "guide": "admin",
  "item": "a-restrictions",
  "caption": "(1) Block all / Allow all. (2) Allowed or Blocked for each agent.",
  "w": 1300,
  "h": 338
 },
 {
  "id": "b-a-rep-filters",
  "guide": "admin",
  "item": "a-report",
  "caption": "(1) From and To dates. (2) Person. (3) Campaigns / groups. (4) Segmented or Combined. (5) Export.",
  "w": 1300,
  "h": 280
 },
 {
  "id": "b-a-rep-charts",
  "guide": "admin",
  "item": "a-report",
  "caption": "Hours by project and per-person hours.",
  "w": 1300,
  "h": 494
 },
 {
  "id": "b-a-rep-table",
  "guide": "admin",
  "item": "a-report",
  "caption": "Hours by person and project.",
  "w": 1300,
  "h": 510
 },
 {
  "id": "b-a-rep-time",
  "guide": "admin",
  "item": "a-report",
  "caption": "(1) Choose which campaigns appear in the trend chart.",
  "w": 1300,
  "h": 370
 },
 {
  "id": "b-a-rt-fill",
  "guide": "admin",
  "item": "a-rates",
  "caption": "(1) Type a rate in a project's fill box and press Enter to apply it to every agent in that column.",
  "w": 1300,
  "h": 543
 },
 {
  "id": "b-a-inv-top",
  "guide": "admin",
  "item": "a-invoice",
  "caption": "(1) Month. (2) Currency. (3) Hide all-zero rows/columns. (4) Export.",
  "w": 1300,
  "h": 124
 },
 {
  "id": "b-a-inv-hours",
  "guide": "admin",
  "item": "a-invoice",
  "caption": "Monthly hours for each agent and project.",
  "w": 1300,
  "h": 576
 },
 {
  "id": "b-a-inv-due",
  "guide": "admin",
  "item": "a-invoice",
  "caption": "Amount due = hours x rate. A project with hours but no rate shows no rate.",
  "w": 1300,
  "h": 647
 },
 {
  "id": "b-a-inv-export",
  "guide": "admin",
  "item": "a-invoice-grid",
  "caption": "(1) Export… downloads the month's grid.",
  "w": 1300,
  "h": 124
 },
 {
  "id": "b-a-audit",
  "guide": "admin",
  "item": "a-audit",
  "caption": "(1) Filter by agent or project. (2) Export a date range to Excel. (3) Each row is one change: when, who, to whom, what.",
  "w": 1300,
  "h": 624
 },
 {
  "id": "b-a-fb",
  "guide": "admin",
  "item": "a-feedback",
  "caption": "(1) Changes and Feedback tabs. (2) Not reviewed or All.",
  "w": 1300,
  "h": 317
 },
 {
  "id": "b-a-wd",
  "guide": "admin",
  "item": "a-workday",
  "caption": "(1) Hours per working day. (2) Save.",
  "w": 915,
  "h": 210
 },
 {
  "id": "b-a-dv",
  "guide": "admin",
  "item": "a-default-view",
  "caption": "(1) From. (2) To. (3) Save.",
  "w": 915,
  "h": 225
 },
 {
  "id": "b-a-lt",
  "guide": "admin",
  "item": "a-lead-types",
  "caption": "(1) The list of lead types. (2) Add a new type.",
  "w": 925,
  "h": 515
 },
 {
  "id": "b-a-dom",
  "guide": "admin",
  "item": "a-signin",
  "caption": "(1) The allowed domains. (2) Add a domain.",
  "w": 925,
  "h": 232
 },
 {
  "id": "b-a-adm",
  "guide": "admin",
  "item": "a-admins",
  "caption": "(1) Pre-approved emails. (2) Add an email.",
  "w": 927,
  "h": 363
 }
];
