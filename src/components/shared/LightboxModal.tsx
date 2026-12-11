"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

export interface LightboxSlide {
  src: string;
  title: string;
  subtitle?: string;
}

export function LightboxModal({
  slides,
  initialIndex = 0,
  open,
  onClose,
}: {
  slides: LightboxSlide[];
  initialIndex?: number;
  open: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (open) {
      setIndex(initialIndex);
      setZoom(1);
    }
  }, [open, initialIndex]);

  const prev = useCallback(() => {
    setZoom(1);
    setIndex((i) => (i - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const next = useCallback(() => {
    setZoom(1);
    setIndex((i) => (i + 1) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose, prev, next]);

  if (!open || slides.length === 0) return null;
  const current = slides[index] || slides[0];

  return (
    <div
      className="lightbox-modal active"
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lightbox-content">
        <div className="lightbox-top-bar">
          <span className="lightbox-counter">
            {index + 1} / {slides.length}
          </span>
          <div className="lightbox-top-actions">
            <button
              type="button"
              className="lightbox-top-action-btn"
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              className="lightbox-top-action-btn"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
              aria-label="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              className="lightbox-close"
              onClick={onClose}
              aria-label="Close lightbox"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="lightbox-img-wrap">
          {slides.length > 1 && (
            <button type="button" className="lightbox-nav-btn prev" onClick={prev} aria-label="Previous image">
              ‹
            </button>
          )}
          <Image
            src={current.src}
            alt={current.title}
            className="lightbox-img"
            width={1600}
            height={1000}
            sizes="95vw"
            style={{
              width: "auto",
              height: "auto",
              transform: `scale(${zoom})`,
              transition: "transform 0.25s ease",
            }}
          />
          {slides.length > 1 && (
            <button type="button" className="lightbox-nav-btn next" onClick={next} aria-label="Next image">
              ›
            </button>
          )}
        </div>

        <div className="lightbox-details">
          <strong style={{ fontSize: "1.05rem", display: "block" }}>{current.title}</strong>
          {current.subtitle ? (
            <span style={{ color: "#cbd5e1", fontSize: "0.88rem" }}>{current.subtitle}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
