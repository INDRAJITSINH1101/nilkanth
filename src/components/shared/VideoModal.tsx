"use client";

import { useEffect } from "react";

export function VideoModal({
  open,
  title,
  videoUrl,
  onClose,
}: {
  open: boolean;
  title: string;
  videoUrl: string | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !videoUrl) return null;

  return (
    <div
      className="lightbox-modal active"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Walkthrough Video`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lightbox-content" style={{ maxWidth: "960px" }}>
        <div className="lightbox-top-bar">
          <span className="lightbox-counter">{title} — Walkthrough</span>
          <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close video">
            ✕
          </button>
        </div>
        <div style={{ background: "#000", padding: "0.5rem" }}>
          <video
            src={videoUrl}
            controls
            autoPlay
            playsInline
            preload="metadata"
            style={{ width: "100%", maxHeight: "75vh", display: "block" }}
          />
        </div>
      </div>
    </div>
  );
}
