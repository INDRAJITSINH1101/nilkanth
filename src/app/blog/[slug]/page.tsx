import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sanitizeBlogHtml } from "@/lib/sanitize";
import { getBlogBySlug, listBlogs } from "@/server/services/catalog.service";

export const revalidate = 300;

export async function generateStaticParams() {
  try {
    const blogs = await listBlogs(false);
    return blogs.map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const blog = await getBlogBySlug(slug, false);
    if (!blog) return { title: "Article Not Found" };
    return {
      title: blog.title,
      description: blog.excerpt,
      openGraph: {
        type: "article",
        title: blog.title,
        description: blog.excerpt,
        images: [{ url: blog.cover_image }],
      },
      alternates: { canonical: `/blog/${blog.slug}` },
    };
  } catch {
    return { title: "Article Not Found" };
  }
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let blog: Awaited<ReturnType<typeof getBlogBySlug>> = null;
  try {
    blog = await getBlogBySlug(slug, false);
  } catch {
    notFound();
  }
  if (!blog) notFound();

  const safeHtml = sanitizeBlogHtml(blog.content);

  return (
    <>
      <section className="section-padding-sm bg-canvas" style={{ borderBottom: "1px solid var(--border-light)" }}>
        <div className="container" style={{ maxWidth: "880px" }}>
          <div style={{ marginBottom: "1rem", fontSize: "0.86rem", color: "var(--text-muted)" }}>
            <Link prefetch={false} href="/blog">← Back to Insights</Link>
          </div>
          <span className="section-tag">{blog.category} • {blog.read_time}</span>
          <h1 className="section-title" style={{ fontSize: "clamp(1.85rem, 3.6vw, 2.75rem)" }}>
            {blog.title}
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
            By <strong>{blog.author}</strong> {blog.published_at ? `• ${blog.published_at}` : ""}
          </p>
        </div>
      </section>

      <article className="section-padding bg-white">
        <div className="container" style={{ maxWidth: "880px" }}>
          <Image
            src={blog.cover_image}
            alt={blog.title}
            width={1200}
            height={680}
            sizes="(max-width: 900px) 100vw, 880px"
            style={{
              width: "100%",
              height: "auto",
              maxHeight: "460px",
              objectFit: "cover",
              borderRadius: "16px",
              marginBottom: "2.25rem",
              boxShadow: "var(--shadow-md)",
            }}
          />

          <p style={{ fontSize: "1.14rem", fontWeight: 600, color: "var(--color-blue)", lineHeight: 1.7, marginBottom: "2rem" }}>
            {blog.excerpt}
          </p>

          <div
            className="blog-prose"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />

          <div
            style={{
              marginTop: "3rem",
              padding: "1.75rem",
              borderRadius: "14px",
              background: "var(--bg-canvas)",
              border: "1px solid var(--color-wood-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              flexWrap: "wrap",
            }}
          >
            <div>
              <strong style={{ color: "var(--color-blue)", display: "block" }}>
                Need Project Guidance in Gujarat?
              </strong>
              <span style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
                Consult our principal architects on GDCR, Vastu, or turnkey budgeting.
              </span>
            </div>
            <Link prefetch={false} href="/contact" className="btn btn-primary" style={{ color: "#fff" }}>
              Schedule Consultation →
            </Link>
          </div>
        </div>
      </article>
    </>
  );
}
