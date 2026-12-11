"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ServiceHubDTO } from "@/lib/dto";

const TONE_MAP = ["wood", "red", "blue"] as const;

export function DivisionsShowcase({ hubs }: { hubs: ServiceHubDTO[] }) {
  const primaryHubs = hubs.slice(0, 3);
  const [activeIdx, setActiveIdx] = useState(0);
  const current = primaryHubs[activeIdx] || primaryHubs[0];
  const currentTone = TONE_MAP[activeIdx % TONE_MAP.length];

  if (!current) return null;

  return (
    <div className="division-showcase-wrap">
      <div className="division-tabs-bar" role="tablist" aria-label="Core Divisions">
        {primaryHubs.map((hub, i) => {
          const tone = TONE_MAP[i % TONE_MAP.length];
          const isActive = i === activeIdx;
          return (
            <button
              key={hub.slug}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveIdx(i)}
              className={`division-tab-btn ${tone} ${isActive ? "active" : ""}`}
            >
              <div className="tab-btn-header">
                <span className="tab-btn-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="tab-btn-badge">{hub.slug}</span>
              </div>
              <div className="tab-btn-title">{hub.title}</div>
              <div className="tab-btn-subtitle">{hub.subtitle}</div>
            </button>
          );
        })}
      </div>

      <div className={`division-spotlight-card ${currentTone}`} role="tabpanel">
        <div className="spotlight-grid">
          <div className="spotlight-media-col">
            <div className="spotlight-media-frame">
              <Image
                src={current.hero_image}
                alt={current.title}
                className="spotlight-img"
                width={800}
                height={600}
                sizes="(max-width: 900px) 100vw, 50vw"
              />
              <div className="spotlight-badge-overlay">
                <span className="badge-corp">{current.badge}</span>
                <div className="badge-title">{current.title}</div>
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "0.85rem",
                marginTop: "1.25rem",
              }}
            >
              {current.metrics.map((m) => (
                <div
                  key={m.label}
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.14)",
                    borderRadius: "10px",
                    padding: "0.75rem",
                    textAlign: "center",
                    color: "#fff",
                  }}
                >
                  <strong style={{ display: "block", fontSize: "1.15rem", color: "#fbbf24" }}>{m.value}</strong>
                  <span style={{ fontSize: "0.72rem", color: "#cbd5e1" }}>{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding: "2.5rem", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1.5rem" }}>
            <div>
              <span className="section-tag">{current.badge}</span>
              <h3 style={{ fontSize: "1.75rem", marginBottom: "0.85rem", color: "var(--color-blue)" }}>
                {current.title}
              </h3>
              <p style={{ color: "var(--text-body)", lineHeight: 1.75, marginBottom: "1.5rem" }}>
                {current.description}
              </p>
              <ul style={{ listStyle: "none", display: "grid", gap: "0.65rem" }}>
                {current.highlights.map((item) => (
                  <li key={item} style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 600, color: "var(--color-blue)" }}>
                    <span style={{ color: "var(--color-orange)" }}>✦</span> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              <Link prefetch={false} href={`/services/${current.slug}`} className="btn btn-blue" style={{ color: "#fff" }}>
                Explore {current.slug} Division →
              </Link>
              <Link prefetch={false} href={`/contact?service=${encodeURIComponent(current.title)}`} className="btn btn-outline-dark">
                Request Consultation
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
