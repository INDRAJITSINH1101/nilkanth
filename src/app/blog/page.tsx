import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EmptyState } from "@/components/ui/Primitives";
import { listBlogs } from "@/server/services/catalog.service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Architectural Insights & GDCR Guides",
  description:
    "Expert guides on Gujarat GDCR regulations, AUDA/AMC approvals, Vastu luxury architecture, and turnkey construction delivery.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndexPage() {
  let blogs: Awaited<ReturnType<typeof listBlogs>> = [];
  try {
    blogs = await listBlogs(false);
  } catch {
    // DB-less CI build fallback
  }

  return (
    <>
      <section className="section-padding-sm bg-dark" style={{ textAlign: "center" }}>
        <div className="container">
          <span className="section-tag">Studio Journal</span>
          <h1 className="section-title" style={{ color: "#fff" }}>
            Architectural Insights &amp; Industry Guides
          </h1>
          <p className="section-subtitle" style={{ margin: "0 auto" }}>
            Practical knowledge from our Ahmedabad architectural &amp; engineering studio.
          </p>
        </div>
      </section>

      <section className="section-padding bg-canvas">
        <div className="container">
          {blogs.length === 0 ? (
            <EmptyState
              title="No published articles yet"
              description="Check back soon for architectural & GDCR guides from our team."
            />
          ) : (
            <div className="gallery-grid">
              {blogs.map((b) => (
                <article className="gallery-card" key={b.id}>
                  <Link prefetch={false} href={`/blog/${b.slug}`}>
                    <div className="gallery-thumb-wrap">
                      <Image
                        src={b.cover_image}
                        alt={b.title}
                        className="gallery-thumb"
                        width={640}
                        height={420}
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    </div>
                  </Link>
                  <div className="gallery-info">
                    <div className="gallery-meta">
                      <span>{b.category}</span>
                      <span>{b.read_time}</span>
                    </div>
                    <h2 className="gallery-title">
                      <Link prefetch={false} href={`/blog/${b.slug}`}>{b.title}</Link>
                    </h2>
                    <p className="gallery-desc" style={{ marginBottom: "1rem" }}>{b.excerpt}</p>
                    <Link prefetch={false} href={`/blog/${b.slug}`} style={{ fontWeight: 700, color: "var(--color-red)", fontSize: "0.86rem" }}>
                      Read Article →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
