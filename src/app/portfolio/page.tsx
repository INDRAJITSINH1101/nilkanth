import type { Metadata } from "next";
import { Suspense } from "react";
import { PortfolioCatalog } from "@/components/shared/PortfolioCatalog";
import { listProjects } from "@/server/services/catalog.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfolio Showcase — 33+ Architectural & Turnkey Landmarks",
  description:
    "Browse completed luxury bungalows, commercial plazas, healthcare hospitals, hospitality interiors, and industrial PEB structures across Gujarat.",
  alternates: { canonical: "/portfolio" },
};

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string }>;
}) {
  const sp = await searchParams;
  const category = sp.category || "all";
  const search = sp.search || "";
  const { projects } = await listProjects({ category, search });

  return (
    <>
      <section className="section-padding-sm bg-dark">
        <div className="container" style={{ textAlign: "center" }}>
          <span className="section-tag">Curated Portfolio</span>
          <h1 className="section-title" style={{ color: "#fff" }}>
            Architectural, Interior &amp; Turnkey Landmarks
          </h1>
          <p className="section-subtitle" style={{ margin: "0 auto" }}>
            Filter by discipline or search by landmark title and Gujarat location.
          </p>
        </div>
      </section>

      <section className="section-padding bg-canvas">
        <div className="container">
          <Suspense fallback={<div className="ui-skeleton" style={{ height: 320 }} />}>
            <PortfolioCatalog
              initialProjects={projects}
              initialCategory={category}
              initialSearch={search}
            />
          </Suspense>
        </div>
      </section>
    </>
  );
}
