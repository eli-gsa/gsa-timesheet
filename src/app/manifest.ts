import type { MetadataRoute } from "next";

// Lets people add the app to their phone's Home Screen and open it like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GSA Timesheet",
    short_name: "Timesheet",
    description: "Internal timesheet, leads and reporting tool.",
    start_url: "/",
    display: "standalone",
    background_color: "#f9f9f7",
    theme_color: "#2570c8",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
  };
}
