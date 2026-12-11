import Image from "next/image";
import Link from "next/link";
import type { PublicServiceDTO } from "@/lib/dto";

export function ServiceCard({
  service,
  index,
}: {
  service: PublicServiceDTO;
  index?: number;
}) {
  const numLabel = String((index ?? service.sort_order - 1) + 1).padStart(2, "0");
  return (
    <article className="service-ref-card">
      <div className="service-ref-top">
        <div className="service-ref-photo-box">
          <Image
            src={service.hero_image || "/images/gallery/654628309.jpg"}
            alt={service.name}
            width={160}
            height={160}
            sizes="160px"
          />
          <span className="service-ref-badge-num">{numLabel}</span>
        </div>
        <div className="service-ref-info">
          <span className="service-pillar-pill">
            {service.icon} {service.division_label}
          </span>
          <h3 className="service-card-title">{service.name}</h3>
        </div>
      </div>
      <p className="service-card-desc">
        {service.standards || service.tagline}
      </p>
      <Link prefetch={false} href={`/services/${service.slug}`} className="btn-service-explore">
        Explore Discipline <span>→</span>
      </Link>
    </article>
  );
}
