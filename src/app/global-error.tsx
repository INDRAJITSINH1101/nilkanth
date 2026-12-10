"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "3rem 1.5rem", textAlign: "center", background: "#FAF6EE", color: "#0F294A" }}>
        <h1>Unable to Load Application</h1>
        <p style={{ maxWidth: 480, margin: "1rem auto 1.5rem", color: "#5A6A80" }}>
          Please refresh the page or try again shortly.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{ padding: "0.75rem 1.5rem", borderRadius: 8, background: "#C2362B", color: "#fff", border: "none", fontWeight: 700, cursor: "pointer" }}
        >
          Reload Page
        </button>
      </body>
    </html>
  );
}
