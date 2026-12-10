"use client";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
      <h2>Admin Studio Error</h2>
      <p style={{ color: "var(--text-muted)", margin: "0.75rem 0 1.5rem" }}>
        Unable to load this admin panel view cleanly.
      </p>
      <button type="button" className="btn btn-blue" style={{ color: "#fff" }} onClick={() => reset()}>
        Retry View
      </button>
    </div>
  );
}
