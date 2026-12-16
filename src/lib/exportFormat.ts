// Which file format(s) an export produces.
export type ExportFormat = "xlsx" | "pdf" | "both";

export const FORMAT_LABELS: { key: ExportFormat; label: string }[] = [
  { key: "xlsx", label: "Excel" },
  { key: "pdf", label: "PDF" },
  { key: "both", label: "Both" },
];

export const parseFormat = (s: string | null | undefined): ExportFormat => (s === "pdf" || s === "both" ? s : "xlsx");
export const wantsXlsx = (f: ExportFormat) => f === "xlsx" || f === "both";
export const wantsPdf = (f: ExportFormat) => f === "pdf" || f === "both";

export const PDF_MIME = "application/pdf";
export const ZIP_MIME = "application/zip";
