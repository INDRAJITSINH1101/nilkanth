"use client";

import dynamic from "next/dynamic";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { PublicProjectDTO } from "@/lib/dto";
import { ProjectCard } from "@/components/shared/ProjectCard";
import { EmptyState } from "@/components/ui/Primitives";

const LightboxModal = dynamic(
  () => import("@/components/shared/LightboxModal").then((m) => m.LightboxModal),
  { ssr: false }
);
const VideoModal = dynamic(
  () => import("@/components/shared/VideoModal").then((m) => m.VideoModal),
  { ssr: false }
);

const CATEGORIES = [
  { key: "all", label: "All Projects" },
  { key: "architecture", label: "Architecture" },
  { key: "construction", label: "Turnkey Construction" },
  { key: "interior", label: "Luxury Interiors" },
  { key: "commercial", label: "Commercial" },
  { key: "consultancy", label: "Advisory & PMC" },
];

export function PortfolioCatalog({
  initialProjects,
  initialCategory = "all",
  initialSearch = "",
}: {
  initialProjects: PublicProjectDTO[];
  initialCategory?: string;
  initialSearch?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [category, setCategory] = useState(() => searchParams.get("category") || initialCategory);
  const [searchInput, setSearchInput] = useState(() => searchParams.get("search") || initialSearch);
  const [activeSearch, setActiveSearch] = useState(() => searchParams.get("search") || initialSearch);
  const [lightboxSlides, setLightboxSlides] = useState<{ src: string; title: string; subtitle?: string }[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [videoProject, setVideoProject] = useState<PublicProjectDTO | null>(null);

  const { data, isFetching } = useQuery({
    queryKey: ["public-projects", category, activeSearch],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (category && category !== "all") qs.set("category", category);
      if (activeSearch.trim()) qs.set("search", activeSearch.trim());
      const res = await fetch(`/api/projects?${qs.toString()}`);
      if (!res.ok) throw new Error("Failed to load projects");
      const json = (await res.json()) as { projects: PublicProjectDTO[] };
      return json.projects;
    },
    initialData:
      category === initialCategory && activeSearch === initialSearch
        ? initialProjects
        : undefined,
    placeholderData: keepPreviousData,
  });

  const projects = data || [];

  function syncUrl(nextCat: string, nextSearch: string) {
    const sp = new URLSearchParams(searchParams.toString());
    if (nextCat && nextCat !== "all") sp.set("category", nextCat);
    else sp.delete("category");
    if (nextSearch.trim()) sp.set("search", nextSearch.trim());
    else sp.delete("search");
    const q = sp.toString();
    router.replace(q ? `/portfolio?${q}` : "/portfolio", { scroll: false });
  }

  return (
    <div>
      <form
        className="portfolio-search-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          setActiveSearch(searchInput);
          syncUrl(category, searchInput);
        }}
      >
        <label htmlFor="portfolio-search-input" className="sr-only">Search portfolio projects</label>
        <input
          id="portfolio-search-input"
          type="search"
          className="form-control"
          placeholder="Search by project title, location, or category..."
          value={searchInput}
          onChange={(e) => {
            const val = e.target.value;
            setSearchInput(val);
            if (!val.trim()) {
              setActiveSearch("");
              syncUrl(category, "");
            }
          }}
        />
        <button type="submit" className="btn btn-blue" style={{ color: "#fff", padding: "0.75rem 1.35rem" }}>
          Search
        </button>
      </form>

      <div className="portfolio-filters" role="tablist" aria-label="Portfolio categories">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={category === c.key}
            className={`filter-btn ${category === c.key ? "active" : ""}`}
            onClick={() => {
              setCategory(c.key);
              syncUrl(c.key, activeSearch);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isFetching ? (
        <p style={{ textAlign: "center", fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
          Updating portfolio...
        </p>
      ) : null}

      {projects.length === 0 ? (
        <EmptyState
          title="No matching landmarks found"
          description="Try clearing your search term or selecting another architectural discipline."
        />
      ) : (
        <div className="gallery-grid">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onQuickInspect={(item) => {
                const imgs = item.gallery_images.length ? item.gallery_images : [item.image_url];
                setLightboxSlides(
                  imgs.map((src) => ({
                    src,
                    title: item.title,
                    subtitle: `${item.category_name} • ${item.location} (${item.year})`,
                  }))
                );
                setLightboxOpen(true);
              }}
              onPlayVideo={(item) => setVideoProject(item)}
            />
          ))}
        </div>
      )}

      {lightboxOpen ? (
        <LightboxModal
          open={lightboxOpen}
          slides={lightboxSlides}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}

      {videoProject ? (
        <VideoModal
          open={Boolean(videoProject)}
          title={videoProject.title}
          videoUrl={videoProject.video_url}
          onClose={() => setVideoProject(null)}
        />
      ) : null}
    </div>
  );
}
