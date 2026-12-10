"use client";

import { useState } from "react";
import type { FaqDTO } from "@/lib/dto";

export function FAQAccordion({ faqs }: { faqs: FaqDTO[] }) {
  const [openId, setOpenId] = useState<number | null>(faqs[0]?.id ?? null);
  const [query, setQuery] = useState("");

  const filtered = faqs.filter(
    (f) =>
      !query.trim() ||
      f.question.toLowerCase().includes(query.toLowerCase()) ||
      f.answer.toLowerCase().includes(query.toLowerCase()) ||
      f.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div style={{ maxWidth: "520px", margin: "0 auto 2rem" }}>
        <label htmlFor="faq-search" className="sr-only">Search frequently asked questions</label>
        <input
          id="faq-search"
          type="search"
          className="form-control"
          placeholder="Search questions (e.g. GDCR, Vastu, Turnkey, AUDA)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="faq-grid">
        {filtered.map((faq, idx) => {
          const isOpen = openId === faq.id;
          return (
            <div className="faq-card" key={faq.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                style={{
                  width: "100%",
                  background: "transparent",
                  border: "none",
                  textAlign: "left",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  padding: 0,
                }}
              >
                <span className="faq-q" style={{ marginBottom: 0 }}>
                  <span className="faq-badge-num">{String(idx + 1).padStart(2, "0")}</span>
                  <span>{faq.question}</span>
                </span>
                <span style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--accent)", flexShrink: 0 }}>
                  {isOpen ? "−" : "+"}
                </span>
              </button>
              {isOpen ? (
                <div style={{ marginTop: "0.95rem", paddingTop: "0.85rem", borderTop: "1px solid var(--border-light)" }}>
                  <p className="faq-a">{faq.answer}</p>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
