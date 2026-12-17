// Assign Hours: shared types and small helpers (no server code).

export interface HourWeek {
  id: string;
  project_id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;
}

export interface HourCell {
  week_id: string;
  agent_id: string;
  hours: number;
}

export interface HourLogged {
  week_id: string;
  agent_id: string;
  half_hours: number;
}

export const halfToHours = (half: number) => half / 2;

// Lead bonus: bonus per lead for one agent in one week (positive amounts only;
// no row = no bonus), and the number of leads counted in that week.
export interface LeadRate {
  week_id: string;
  agent_id: string;
  amount: number;
}
export interface LeadCount {
  week_id: string;
  agent_id: string;
  leads: number;
}

export const cellKey = (weekId: string, agentId: string) => `${weekId}|${agentId}`;

export function fmtHrs(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

// --- date strings (YYYY-MM-DD), UTC arithmetic so the server's zone never matters ---
const p2 = (n: number) => String(n).padStart(2, "0");
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fmt = (d: Date) => `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
export const addDaysStr = (s: string, n: number) => {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
};
// First Monday strictly after the given date.
export function nextMonday(s: string): string {
  const dow = parse(s).getUTCDay(); // 0 Sun .. 6 Sat
  return addDaysStr(s, ((8 - dow) % 7) || 7);
}
export const isDateStr = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && fmt(parse(s)) === s;

export function fmtDay(s: string): string {
  return parse(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
export function fmtRange(a: string, b: string): string {
  return `${fmtDay(a)} – ${fmtDay(b)}`;
}
