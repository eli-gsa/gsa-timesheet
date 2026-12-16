import type { Guide } from "./types";

// "GSA Timesheet: Agent Guide" + "Version 1.1 · December 2026" -> "GSA Timesheet Agent Guide Version 1.1 December 2026.pdf"
// The Admin guide also carries its edition: "GSA Timesheet Admin Guide Simple Version 1.0 December 2026.pdf"
export function guidePdfName(g: Pick<Guide, "title" | "version" | "edition">): string {
  const title = g.title.replace(/:/g, "");
  const name = g.edition ? `${title} ${g.edition} ${g.version}` : `${title} ${g.version}`;
  return `${name}.pdf`.replace(/[·,]/g, " ").replace(/[\\/"*?<>|]/g, "").replace(/\s+/g, " ");
}
