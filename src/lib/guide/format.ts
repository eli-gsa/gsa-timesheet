import type { Guide } from "./types";

// "GSA Timesheet: Agent Guide" + "Version 1.1 · December 2026" -> "GSA Timesheet Agent Guide Version 1.1 December 2026.pdf"
// The Admin guide also carries its edition: "GSA Timesheet Admin Guide Simple Version 1.0 December 2026.pdf"
export function guidePdfName(g: Pick<Guide, "id" | "title" | "version" | "pdfVersion" | "edition">): string {
  // The file name stays in English whatever the reader's language, so it is the same everywhere.
  const title = g.id === "agent" ? "GSA Timesheet Agent Guide" : "GSA Timesheet Admin Guide";
  const version = g.pdfVersion ?? g.version;
  const name = g.edition ? `${title} ${g.edition} ${version}` : `${title} ${version}`;
  return `${name}.pdf`.replace(/[·,]/g, " ").replace(/[\\/"*?<>|]/g, "").replace(/\s+/g, " ");
}
