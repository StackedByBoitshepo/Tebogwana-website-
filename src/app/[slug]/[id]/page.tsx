import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { publicRecord, projectAttachments } from "@/lib/content";
import { AssetPreview } from "@/components/asset-preview";
import { NoticeIcon } from "@/components/notice-icon";
import { OpportunityFacts } from "@/components/opportunity-board";
import { pages, dateZA } from "@/lib/catalog";
import { researchedStories } from "@/lib/school-research";
import { ResearchArticle } from "@/components/school-research";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const page = pages.find((p) => p.slug === slug);
  const story = researchedStories(slug).find((s) => s.id === id);
  if (story) return { title: story.title, description: story.summary };
  if (!page || !("collection" in page)) return { title: "Page not found" };
  const record = await publicRecord(page.collection, id);
  return record
    ? { title: record.title, description: record.body?.slice(0, 160) }
    : { title: "Page not found", robots: { index: false } };
}
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const page = pages.find((p) => p.slug === slug);
  const story = researchedStories(slug).find((s) => s.id === id);
  if (story)
    return (
      <main
        id="main-content"
        className="container article prose researched-article"
      >
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> /{" "}
          <Link href={`/${slug}`}>
            {slug === "projects" ? "Engineering projects" : "News & reports"}
          </Link>
        </nav>
        <ResearchArticle story={story} />
        <p>
          <Link href={`/${slug}`}>← Back to {slug}</Link>
        </p>
      </main>
    );
  if (!page || !("collection" in page)) notFound();
  const r = await publicRecord(page.collection, id);
  if (!r) notFound();
  const attachments = slug === "projects" ? await projectAttachments(id) : [];
  return (
    <main id="main-content">
      <div className="page-banner">
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">Home</Link> /{" "}
            <Link href={`/${slug}`}>{page.title}</Link>
          </div>
          <div className="eyebrow">
            {slug === "news" && <NoticeIcon size={15} />}
            {r.category || (slug === "news" ? "Announcement" : page.group)}
          </div>
          <h1>{r.title}</h1>
          {r.starts_at && (
            <p>
              {dateZA(r.starts_at, true)} · {r.location}
            </p>
          )}
          {slug === "news" && (
            <p>{dateZA(r.publication_date || r.created_at!)}</p>
          )}
        </div>
      </div>
      <article className="container article prose">
        {slug === "opportunities" && <OpportunityFacts record={r} />}
        {r.media_id && (
          <AssetPreview
            id={r.media_id}
            title={r.title}
            mime={r.media_mime_type}
            detail
          />
        )}
        {r.body?.split(/\n\s*\n/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {r.development_status && (
          <p>Development status: {r.development_status}</p>
        )}
        {r.video_url && (
          <a
            className="text-link"
            href={r.video_url}
            target="_blank"
            rel="noreferrer"
          >
            View approved project video ↗
          </a>
        )}
        {attachments.map((a) => (
          <figure key={a.id}>
            <AssetPreview
              id={a.media_id}
              title={a.title}
              mime={a.media_mime_type}
              detail
            />
            <figcaption className="caption">{a.title}</figcaption>
          </figure>
        ))}
        {r.subjects && <p>Subjects: {r.subjects}</p>}
        {r.official_email && (
          <p>
            <a href={`mailto:${r.official_email}`}>{r.official_email}</a>
          </p>
        )}
        <Link className="text-link" href={`/${slug}`}>
          ← Back to {page.title.toLowerCase()}
        </Link>
      </article>
    </main>
  );
}
