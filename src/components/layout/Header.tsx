"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { NavServiceDTO } from "@/lib/dto";
import { DEFAULT_CONTACT } from "@/lib/site-config";

export function Header({
  services,
  phone = DEFAULT_CONTACT.phone,
  phoneRaw = DEFAULT_CONTACT.phoneRaw,
  email = DEFAULT_CONTACT.email,
}: {
  services: NavServiceDTO[];
  phone?: string;
  phoneRaw?: string;
  email?: string;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [servicesExpanded, setServicesExpanded] = useState(true);
  const [activeDiv, setActiveDiv] = useState<string>("architecture");

  const archServices = services.filter((s) => s.division === "architecture");
  const constServices = services.filter((s) => s.division === "construction");
  const consultServices = services.filter((s) => s.division === "consultancy");

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const navItems = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/portfolio", label: "Portfolio" },
    { href: "/blog", label: "Insights" },
    { href: "/contact", label: "Contact" },
  ];

  const divisions = [
    { key: "architecture", title: "01. Architectural Services", items: archServices },
    { key: "construction", title: "02. Construction Services", items: constServices },
    { key: "consultancy", title: "03. Consultancy Services", items: consultServices },
  ];

  return (
    <>
      <div className="top-bar">
        <div className="container top-bar-content">
          <div className="top-bar-items">
            <span className="badge-estd">ESTD 1972 • AHMEDABAD</span>
            <span className="top-bar-item">
              <a href={`tel:${phoneRaw}`}>📞 {phone}</a>
            </span>
            <span className="top-bar-item">
              <a href={`mailto:${email}`}>✉️ {email}</a>
            </span>
          </div>
          <div className="top-bar-items">
            <span className="top-bar-item">Mon – Sat: 9:30 AM – 7:30 PM</span>
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="container site-navbar">
          <Link prefetch={false} href="/" className="brand-logo-wrap" aria-label="Nilkanth Architects Home">
            <Image src="/images/logo-official.png" alt="Nilkanth Architects Logo" className="brand-logo-img" width={140} height={44} priority />
            <div>
              <div className="brand-title" style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.18rem", color: "var(--color-blue)", lineHeight: 1.1 }}>
                NILKANTH
              </div>
              <div className="brand-subtitle" style={{ fontSize: "0.62rem", letterSpacing: "0.14em", fontWeight: 700, color: "var(--color-wood)", textTransform: "uppercase" }}>
                Architects • Construction • Consultancy
              </div>
            </div>
          </Link>

          <nav aria-label="Primary navigation">
            <ul className="nav-menu desktop-nav-menu">
              <li>
                <Link prefetch={false} href="/" className={`nav-link ${pathname === "/" ? "active" : ""}`}>
                  Home
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/about" className={`nav-link ${pathname === "/about" ? "active" : ""}`}>
                  About
                </Link>
              </li>
              <li className="nav-dropdown nav-dropdown-mega">
                <Link prefetch={false}
                  href="/services"
                  className={`nav-link ${pathname.startsWith("/services") ? "active" : ""}`}
                  aria-haspopup="true"
                >
                  Services ▾
                </Link>
                <div className="mega-menu-wrapper">
                  <div className="mega-menu-grid">
                    <div className="mega-col">
                      <div className="mega-col-header">
                        <span className="mega-col-title">01. Architectural</span>
                        <Link prefetch={false} href="/services/architecture" className="mega-col-viewall">Hub →</Link>
                      </div>
                      <ul className="mega-menu-list">
                        {archServices.map((s) => (
                          <li key={s.slug}>
                            <Link prefetch={false} href={`/services/${s.slug}`} className="mega-menu-link">
                              <span className="item-bullet">▸</span>
                              <span className="mega-link-text">{s.name}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mega-col">
                      <div className="mega-col-header">
                        <span className="mega-col-title">02. Construction</span>
                        <Link prefetch={false} href="/services/construction" className="mega-col-viewall">Hub →</Link>
                      </div>
                      <ul className="mega-menu-list">
                        {constServices.map((s) => (
                          <li key={s.slug}>
                            <Link prefetch={false} href={`/services/${s.slug}`} className="mega-menu-link">
                              <span className="item-bullet">▸</span>
                              <span className="mega-link-text">{s.name}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mega-col">
                      <div className="mega-col-header">
                        <span className="mega-col-title">03. Consultancy &amp; PMC</span>
                        <Link prefetch={false} href="/services/consultancy" className="mega-col-viewall">Hub →</Link>
                      </div>
                      <ul className="mega-menu-list mega-menu-list-split">
                        {consultServices.map((s) => (
                          <li key={s.slug}>
                            <Link prefetch={false} href={`/services/${s.slug}`} className="mega-menu-link">
                              <span className="item-bullet">▸</span>
                              <span className="mega-link-text">{s.name}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="mega-menu-footer-bar">
                    <span>4 Core Divisions • {services.length} Specialized In-House Disciplines</span>
                    <div style={{ display: "flex", gap: "1.25rem" }}>
                      <Link prefetch={false} href="/services/interior" className="mega-menu-footer-link">Luxury Interior Studio →</Link>
                      <Link prefetch={false} href="/services" className="mega-menu-footer-link">All Services →</Link>
                    </div>
                  </div>
                </div>
              </li>
              <li>
                <Link prefetch={false} href="/portfolio" className={`nav-link ${pathname.startsWith("/portfolio") ? "active" : ""}`}>
                  Portfolio
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/blog" className={`nav-link ${pathname.startsWith("/blog") ? "active" : ""}`}>
                  Insights
                </Link>
              </li>
              <li>
                <Link prefetch={false} href="/contact" className="btn btn-primary" style={{ padding: "0.62rem 1.2rem", fontSize: "0.8rem", color: "#fff" }}>
                  Consult Now
                </Link>
              </li>
            </ul>
          </nav>

          <button
            type="button"
            className="mobile-toggle"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            ☰
          </button>
        </div>
      </header>

      {drawerOpen ? (
        <div className="mobile-drawer-overlay" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      ) : null}

      <aside className={`mobile-drawer ${drawerOpen ? "open" : ""}`} aria-label="Mobile navigation">
        <div className="mobile-drawer-header">
          <strong style={{ color: "var(--color-blue)" }}>Nilkanth Architects</strong>
          <button
            type="button"
            className="mobile-drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>
        <div className="mobile-drawer-body">
          <div className="mobile-nav-links">
            {navItems.map((item) => (
              <Link prefetch={false}
                key={item.href}
                href={item.href}
                className={`mobile-nav-item ${pathname === item.href ? "active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mobile-services-section">
            <button
              type="button"
              className={`mobile-services-toggle ${servicesExpanded ? "expanded" : ""}`}
              onClick={() => setServicesExpanded((v) => !v)}
              aria-expanded={servicesExpanded}
            >
              <span>Explore All {services.length} Services</span>
              <span className="toggle-indicator">{servicesExpanded ? "▲" : "▼"}</span>
            </button>
            {servicesExpanded ? (
              <div className="mobile-divisions-list">
                {divisions.map((d) => (
                  <div className="mobile-division-card" key={d.key}>
                    <button
                      type="button"
                      className={`mobile-division-btn ${activeDiv === d.key ? "active" : ""}`}
                      onClick={() => setActiveDiv(activeDiv === d.key ? "" : d.key)}
                    >
                      <span>{d.title}</span>
                      <span>{activeDiv === d.key ? "−" : "+"}</span>
                    </button>
                    {activeDiv === d.key ? (
                      <div className="mobile-sublinks-box">
                        <Link prefetch={false} href={`/services/${d.key}`} className="mobile-div-overview-link">
                          View Division Hub →
                        </Link>
                        {d.items.map((s, idx) => (
                          <Link prefetch={false} key={s.slug} href={`/services/${s.slug}`} className="mobile-sublink-item">
                            <span className="mobile-sublink-num">{String(idx + 1).padStart(2, "0")}</span>
                            <span className="mobile-sublink-title">{s.name}</span>
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
                <Link prefetch={false} href="/services/interior" className="mobile-master-services-btn">
                  Luxury Interior Studio
                </Link>
              </div>
            ) : null}
          </div>

          <div className="mobile-drawer-cta">
            <Link prefetch={false} href="/contact" className="btn btn-primary" style={{ color: "#fff" }}>
              Schedule Consultation
            </Link>
            <a href={`tel:${phoneRaw}`} className="btn btn-outline-dark">
              Call {phone}
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
