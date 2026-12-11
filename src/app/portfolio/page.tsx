import type { Metadata } from "next";
import { Suspense } from "react";
import { PortfolioCatalog } from "@/components/shared/PortfolioCatalog";
import { listProjects } from "@/server/services/catalog.service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Portfolio Showcase — 33+ Architectural & Turnkey Landmarks",
  description:
    "Browse completed luxury bungalows, commercial plazas, healthcare hospitals, hospitality interiors, and industrial PEB structures across Gujarat.",
  alternates: { canonical: "/portfolio" },
};

export default async function PortfolioPage() {
  let projects: Awaited<ReturnType<typeof listProjects>>["projects"] = [];
  try {
    const res = await listProjects({});
    projects = res.projects;
  } catch {
    // DB-less CI build fallback
  }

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
            <PortfolioCatalog initialProjects={projects} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
