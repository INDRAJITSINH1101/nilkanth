import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container section-padding" style={{ textAlign: "center", maxWidth: "660px" }}>
      <span className="section-tag">404 • Page Not Found</span>
      <h1 className="section-title" style={{ fontSize: "2.6rem" }}>Architectural Blueprint Not Found</h1>
      <p className="section-subtitle" style={{ margin: "0 auto 2.25rem" }}>
        The page or landmark you requested may have moved. Explore our complete portfolio, 30 specialized services, or reach our Ahmedabad studio directly.
      </p>
      <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
        <Link prefetch={false} href="/" className="btn btn-primary" style={{ color: "#fff" }}>
          Back to Home
        </Link>
        <Link prefetch={false} href="/portfolio" className="btn btn-outline-dark">
          Explore Portfolio
        </Link>
        <Link prefetch={false} href="/contact" className="btn btn-outline-wood">
          Contact Studio
        </Link>
      </div>
    </section>
  );
}
