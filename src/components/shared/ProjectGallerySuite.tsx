"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";

const LightboxModal = dynamic(
  () => import("@/components/shared/LightboxModal").then((m) => m.LightboxModal),
  { ssr: false }
);

export function ProjectGallerySuite({
  title,
  coverImage,
  galleryImages,
}: {
  title: string;
  coverImage: string;
  galleryImages: string[];
}) {
  const allImages = galleryImages.length > 0 ? galleryImages : [coverImage];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const activeSrc = allImages[selectedIdx] || coverImage;

  return (
    <div>
      <div
        onClick={() => setLightboxOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setLightboxOpen(true);
          }
        }}
        aria-label={`Open full screen gallery for ${title}`}
        style={{
          position: "relative",
          borderRadius: "16px",
          overflow: "hidden",
          background: "#0b0f19",
          aspectRatio: "16 / 10",
          cursor: "zoom-in",
          border: "1.5px solid var(--color-wood-border)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        <Image
          src={activeSrc}
          alt={`${title} view ${selectedIdx + 1}`}
          fill
          sizes="(max-width: 900px) 100vw, 900px"
          style={{ objectFit: "contain", display: "block" }}
        />
        <span
          style={{
            position: "absolute",
            bottom: "1rem",
            right: "1rem",
            background: "rgba(11, 15, 25, 0.85)",
            color: "#fff",
            padding: "0.4rem 0.85rem",
            borderRadius: "999px",
            fontSize: "0.78rem",
            fontWeight: 700,
          }}
        >
          ⊕ Fullscreen ({selectedIdx + 1} / {allImages.length})
        </span>
      </div>

      {allImages.length > 1 ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))",
            gap: "0.65rem",
            marginTop: "1rem",
          }}
        >
          {allImages.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setSelectedIdx(i)}
              aria-label={`View photo ${i + 1}`}
              style={{
                padding: 0,
                borderRadius: "8px",
                overflow: "hidden",
                aspectRatio: "4 / 3",
                border:
                  i === selectedIdx
                    ? "2.5px solid var(--color-orange)"
                    : "1px solid var(--border-light)",
                cursor: "pointer",
                background: "#0b0f19",
              }}
            >
              <Image
                src={src}
                alt={`${title} thumbnail ${i + 1}`}
                width={180}
                height={135}
                sizes="120px"
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </button>
          ))}
        </div>
      ) : null}

      {lightboxOpen ? (
        <LightboxModal
          open={lightboxOpen}
          initialIndex={selectedIdx}
          slides={allImages.map((src, i) => ({
            src,
            title,
            subtitle: `Photo ${i + 1} of ${allImages.length}`,
          }))}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}
    </div>
  );
}
