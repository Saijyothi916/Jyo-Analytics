"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0 }}>
        <div style={{ textAlign: "center", maxWidth: 420, padding: 24 }}>
          <h1>Jyo Analytics hit a problem</h1>
          <p>Your data is safe. Please try again in a moment.</p>
          <button onClick={reset} style={{ padding: "10px 18px", borderRadius: 12, border: 0, background: "#5b3e96", color: "#fff", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
