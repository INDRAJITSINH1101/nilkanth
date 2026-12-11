import type { Metadata } from "next";
import Link from "next/link";
import { DivisionsShowcase } from "@/components/shared/DivisionsShowcase";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { listServiceHubs, listServices } from "@/server/services/catalog.service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "30 Specialized Architecture, Construction & Consultancy Services",
  description:
    "Explore all 4 divisions and 30 in-house architectural, turnkey construction, interior, and advisory disciplines by Nilkanth Architects.",
  alternates: { canonical: "/services" },
};

export default async function ServicesIndexPage() {
  let services: Awaited<ReturnType<typeof listServices>> = [];
  let hubs: Awaited<ReturnType<typeof listServiceHubs>> = [];
  try {
    [services, hubs] = await Promise.all([listServices(), listServiceHubs()]);
  } catch {
    // DB-less CI build fallback
  }

  return (
    <>
      <section className="section-padding-sm bg-dark">
        <div className="container">
          <span className="section-tag">Full-Spectrum Capabilities</span>
          <h1 className="section-title" style={{ color: "#fff" }}>
            4 Core Divisions • {services.length} Specialized Disciplines
          </h1>
          <p className="section-subtitle">
            Integrated architectural planning, turnkey civil execution, luxury interiors, and AUDA/AMC/RERA consultancy under one roof.
          </p>
        </div>
      </section>

      <section className="section-padding bg-white">
        <div className="container">
          <DivisionsShowcase hubs={hubs} />
        </div>
      </section>

      <section className="section-padding bg-canvas">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Complete Matrix</span>
            <h2 className="section-title">All {services.length} In-House Services</h2>
          </div>
          <div className="service-ref-grid">
            {services.map((svc, idx) => (
              <ServiceCard key={svc.slug} service={svc} index={idx} />
            ))}
          </div>
          <div style={{ textAlign: "center", marginTop: "3rem" }}>
            <Link prefetch={false} href="/contact" className="btn btn-primary" style={{ color: "#fff" }}>
              Request Custom Scope Proposal →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
