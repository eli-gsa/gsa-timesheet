import { buildZip } from "@/lib/zip";
import { downloadBytes } from "@/lib/download";
import { PDF_MIME, ZIP_MIME } from "@/lib/exportFormat";
import { XLSX_MIME } from "@/lib/xlsx";

// Hand one or more generated files to the browser: a single file as is, several
// bundled into one zip.
export function deliverFiles(files: { name: string; data: Uint8Array }[], zipName: string) {
  if (files.length === 0) return;
  if (files.length === 1) {
    const f = files[0];
    downloadBytes(f.data, f.name, f.name.endsWith(".xlsx") ? XLSX_MIME : PDF_MIME);
    return;
  }
  downloadBytes(buildZip(files), zipName, ZIP_MIME);
}
