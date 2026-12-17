"use client";

// Last-resort screen if the root layout itself fails. Needs its own html/body.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f9f9f7", color: "#0b0b0b", margin: 0 }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ maxWidth: 360, textAlign: "center" }}>
            <h1 style={{ fontSize: 20, margin: "0 0 6px" }}>Something went wrong</h1>
            <p style={{ fontSize: 14, color: "#52514e", margin: "0 0 18px" }}>
              The app could not start. Try again, and if it keeps happening, tell your admin.
            </p>
            <button
              onClick={reset}
              style={{ background: "#2570c8", color: "#fff", border: 0, borderRadius: 8, padding: "9px 16px", fontSize: 14, cursor: "pointer" }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
