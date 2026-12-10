"use client";

import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="container section-padding" style={{ textAlign: "center", maxWidth: "620px" }}>
      <span className="section-tag">Temporary Disruption</span>
      <h1 className="section-title" style={{ fontSize: "2.1rem" }}>We Encountered a Brief Issue</h1>
      <p className="section-subtitle" style={{ margin: "0 auto 2rem" }}>
        Something unexpected prevented this view from loading cleanly. Please try again or return to our studio homepage.
      </p>
      <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
        <button type="button" className="btn btn-primary" style={{ color: "#fff" }} onClick={() => reset()}>
          Try Again
        </button>
        <Link prefetch={false} href="/" className="btn btn-outline-dark">
          Return Home
        </Link>
      </div>
    </section>
  );
}
