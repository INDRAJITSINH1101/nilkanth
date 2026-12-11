import Image from "next/image";
import Link from "next/link";
import { DEFAULT_CONTACT } from "@/lib/site-config";

export function Footer({
  phone = DEFAULT_CONTACT.phone,
  phoneRaw = DEFAULT_CONTACT.phoneRaw,
  email = DEFAULT_CONTACT.email,
  address = "421, 4th Floor (Lift no 6), Ridham Plaza complex, near Amar Jawan Circle, Nikol, Ahmedabad, Gujarat 382350",
  whatsappUrl = "https://wa.me/917984221915",
}: {
  phone?: string;
  phoneRaw?: string;
  email?: string;
  address?: string;
  whatsappUrl?: string;
}) {
  const safeWhatsapp = whatsappUrl.replace(/^http:\/\//i, "https://");

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "1.25rem" }}>
              <Image
                src="/images/logo-official.png"
                alt="Nilkanth Architects"
                width={120}
                height={48}
                style={{ height: "48px", width: "auto", background: "#fff", padding: "4px", borderRadius: "6px" }}
              />
              <div>
                <strong style={{ fontSize: "1.15rem", display: "block" }}>Nilkanth Architects</strong>
                <span style={{ fontSize: "0.75rem", color: "#cbd5e1", letterSpacing: "0.08em" }}>
                  SINCE 1972 • AHMEDABAD
                </span>
              </div>
            </div>
            <p style={{ color: "#cbd5e1", fontSize: "0.92rem", lineHeight: 1.75, marginBottom: "1.25rem" }}>
              Multidisciplinary architectural design, luxury interior architecture, turnkey civil construction, and AUDA/AMC regulatory consultancy across Gujarat.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <a href={safeWhatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-accent" style={{ padding: "0.55rem 1rem", fontSize: "0.78rem", color: "#fff" }}>
                WhatsApp Studio
              </a>
              <a href={`tel:${phoneRaw}`} className="btn btn-outline-light" style={{ padding: "0.55rem 1rem", fontSize: "0.78rem" }}>
                Call Studio
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Divisions</h4>
            <ul className="footer-links">
              <li><Link prefetch={false} href="/services/architecture">Architecture Division</Link></li>
              <li><Link prefetch={false} href="/services/construction">Turnkey Construction</Link></li>
              <li><Link prefetch={false} href="/services/consultancy">Consultancy &amp; PMC</Link></li>
              <li><Link prefetch={false} href="/services/interior">Luxury Interiors</Link></li>
              <li><Link prefetch={false} href="/services">All 30 Disciplines</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              <li><Link prefetch={false} href="/">Home</Link></li>
              <li><Link prefetch={false} href="/about">About Firm (Est. 1972)</Link></li>
              <li><Link prefetch={false} href="/portfolio">Portfolio Showcase</Link></li>
              <li><Link prefetch={false} href="/blog">Architectural Insights</Link></li>
              <li><Link prefetch={false} href="/contact">Book Consultation</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Headquarters</h4>
            <p style={{ color: "#cbd5e1", fontSize: "0.9rem", lineHeight: 1.65, marginBottom: "0.9rem" }}>
              {address}
            </p>
            <ul className="footer-links">
              <li><a href={`tel:${phoneRaw}`}>{phone}</a></li>
              <li><a href={`mailto:${email}`}>{email}</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Nilkanth Architects &amp; Construction And Consultancy. All Rights Reserved.
          </span>
          <div style={{ display: "flex", gap: "1.25rem" }}>
            <Link prefetch={false} href="/sitemap.xml">Sitemap</Link>
            <Link prefetch={false} href="/admin/login">Studio Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
