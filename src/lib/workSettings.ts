// Two independent admin settings:
//  - hours_per_day: {hours}: the length of a working day, used for day counts
//    (My Summary, Project Summary). Falls back to the length of the old
//    "standard work day" window so nothing changes until an admin saves it.
//  - default_view_window: {startSlot,endSlot}: the timesheet window new agents
//    (and agents who never changed theirs) start with.
export const WORK_SETTING_KEYS = ["standard_work_day", "hours_per_day", "default_view_window"];

export type ViewWindow = { startSlot: number; endSlot: number };

export function parseWorkSettings(rows: { key: string; value: unknown }[] | null | undefined) {
  const get = (k: string) => rows?.find((r) => r.key === k)?.value as Record<string, number> | undefined;
  const legacy = get("standard_work_day");
  const hpd = get("hours_per_day");
  const legacyHours = legacy ? (legacy.endSlot - legacy.startSlot) * 0.5 : 9;
  const hours = Math.max(0.5, typeof hpd?.hours === "number" ? hpd.hours : legacyHours);
  const dv = get("default_view_window");
  const defaultView: ViewWindow =
    dv && typeof dv.startSlot === "number" && typeof dv.endSlot === "number"
      ? { startSlot: dv.startSlot, endSlot: dv.endSlot }
      : { startSlot: 0, endSlot: 48 };
  return { hoursPerDay: hours, defaultView };
}
