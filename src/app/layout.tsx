import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GSA Timesheet", template: "%s · GSA Timesheet" },
  description: "Internal timesheet, leads and reporting tool.",
  applicationName: "GSA Timesheet",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#2570c8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full flex flex-col overflow-hidden bg-[#f9f9f7] text-[#0b0b0b] font-sans">
        {children}
      </body>
    </html>
  );
}
