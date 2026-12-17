import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// App icon (browser tab, bookmarks, Home Screen): white "G" on the brand blue.
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2570c8",
          color: "#ffffff",
          fontSize: 330,
          fontWeight: 700,
          fontFamily: "sans-serif",
          letterSpacing: -10,
        }}
      >
        G
      </div>
    ),
    size
  );
}
