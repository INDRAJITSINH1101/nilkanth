import Image from "next/image";
import type { PublicClientDTO } from "@/lib/dto";

export function ClientLogos({ clients }: { clients: PublicClientDTO[] }) {
  if (!clients || clients.length === 0) return null;

  return (
    <section className="section-padding-sm bg-white" style={{ borderTop: "1px solid var(--border-light)", borderBottom: "1px solid var(--border-light)" }}>
      <div className="container">
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <span className="section-tag">Trusted Institutional &amp; Commercial Partners</span>
          <h2 className="section-title" style={{ fontSize: "2rem" }}>Our Esteemed Clients</h2>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "1.5rem",
            alignItems: "center",
          }}
        >
          {clients.map((c) => {
            const card = (
              <div
                style={{
                  background: "var(--bg-canvas)",
                  border: "1px solid var(--border-light)",
                  borderRadius: "12px",
                  padding: "1.25rem",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.65rem",
                  minHeight: "124px",
                }}
              >
                <Image
                  src={c.logo_url}
                  alt={c.name}
                  width={140}
                  height={56}
                  style={{ maxHeight: "56px", maxWidth: "140px", width: "auto", height: "auto", objectFit: "contain" }}
                />
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", textAlign: "center" }}>
                  {c.name}
                </span>
              </div>
            );

            return c.website_url ? (
              <a
                key={c.id}
                href={c.website_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={c.name}
              >
                {card}
              </a>
            ) : (
              <div key={c.id}>{card}</div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
