import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { pages } from "@/lib/catalog";
import { getPublic, settings, browsePublic } from "@/lib/content";
import { publicBrowseParams } from "@/lib/browse";
import { PublicCollection } from "@/components/public-collection";
import { OpportunityBoard } from "@/components/opportunity-board";
import { ContactForm } from "@/components/contact-form";
import { SchoolMap } from "@/components/school-map";
import { LegalPage, legalSlugs } from "@/components/legal-page";
import { SchoolInformation } from "@/components/school-information";
import { SchoolPurpose } from "@/components/school-purpose";
import { SubjectStreams } from "@/components/subject-streams";
import { currentContact, schoolContactDetails } from "@/lib/school-contact";
import {
  SchoolResearch,
  researchedPageSlugs,
} from "@/components/school-research";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = pages.find((p) => p.slug === slug);
  return { title: page?.title || "Page not found", description: page?.intro };
}
export default async function SchoolPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const page = pages.find((p) => p.slug === slug);
  if (!page) notFound();
  let filters;
  try {
    filters = publicBrowseParams(await searchParams);
  } catch {
    redirect(`/${slug}`);
  }
  if (slug === "policies") filters.category = "Policy";
  const [content, collection, contact, documents] = await Promise.all([
    getPublic("content_pages", 1, slug),
    "collection" in page
      ? browsePublic(page.collection, filters)
      : Promise.resolve(null),
    slug === "contact" || legalSlugs.includes(slug)
      ? settings("contact")
      : Promise.resolve({} as Record<string, unknown>),
    ["admissions", "fees-and-uniform"].includes(slug)
      ? getPublic("documents")
      : Promise.resolve({ records: [] }),
  ]);
  const details = currentContact(contact);
  const pageContent = content.records.find((r) => r.slug === slug);
  return (
    <main id="main-content">
      <div className="page-banner">
        <div className="container">
          <nav aria-label="Breadcrumb" className="breadcrumbs">
            <Link href="/">Home</Link>
            <ChevronRight size={12} />
            <span>{page.group}</span>
            <ChevronRight size={12} />
            <span>{page.title}</span>
          </nav>
          <div className="eyebrow">{page.group}</div>
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
        </div>
      </div>
      <div className="container page-layout">
        <aside className="page-sidebar" aria-label="Explore Tebogwana">
          <span className="eyebrow dark">EXPLORE TEBOGWANA</span>
          {pages
            .filter(
              (p) =>
                p.group === page.group ||
                ["contact", "resources"].includes(p.slug),
            )
            // This part of the site first, then the two everybody needs.
            .sort(
              (a, b) =>
                Number(b.group === page.group) - Number(a.group === page.group),
            )
            .map((p) => (
              <Link
                className={p.slug === slug ? "selected" : ""}
                key={p.slug}
                href={`/${p.slug}`}
              >
                {p.title}
                <ChevronRight size={13} />
              </Link>
            ))}
        </aside>
        <div className="page-content">
          {slug === "vision-and-mission" ? (
            <SchoolPurpose />
          ) : pageContent ? (
            <div className="prose">
              <h2>{pageContent.title}</h2>
              {pageContent.body?.split(/\n\s*\n/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          ) : !collection &&
            !researchedPageSlugs.includes(slug) &&
            ![
              "contact",
              ...legalSlugs,
              "admissions",
              "careers-in-engineering",
              "fees-and-uniform",
              "lost-property",
            ].includes(slug) ? (
            <div className="prose">
              <h2>
                {slug === "about"
                  ? "Embracing our tomorrow."
                  : "School information"}
              </h2>
              {slug === "about" && (
                <p>
                  Tebogwana Engineering School of Specialisation brings together
                  the identity of a school and the possibilities of engineering.
                  The official crest pairs an open book with engineering gears,
                  under the motto “Embracing our tomorrow”.
                </p>
              )}
              <p className="information-note">
                {content.state === "error"
                  ? "This page is temporarily unavailable."
                  : "More information for this page is not available yet. Please contact the school with any enquiries."}
              </p>
              <Link className="text-link" href="/contact">
                Contact the school for guidance <ArrowUpRight size={16} />
              </Link>
            </div>
          ) : null}
          {legalSlugs.includes(slug) && (
            <LegalPage slug={slug} contact={details} />
          )}
          {slug === "contact" && (
            <div className="contact-layout">
              <div className="prose">
                <h2>How can we help?</h2>
                <p>
                  The school office can help with admissions, records and
                  general questions.
                </p>
                <div className="contact-detail">
                  <span>Visit us</span>
                  <p>{details.address}</p>
                </div>
                <div className="contact-detail">
                  <span>Call the school</span>
                  <p>
                    <a href={`tel:${details.telephoneLink}`}>
                      {details.telephone}
                    </a>
                  </p>
                </div>
                <div className="contact-detail">
                  <span>Email</span>
                  <p>
                    <a href={`mailto:${details.email}`}>{details.email}</a>
                  </p>
                </div>
                {typeof contact.office_hours === "string" &&
                  contact.office_hours && (
                    <div className="contact-detail">
                      <span>Opening hours</span>
                      <p>{contact.office_hours}</p>
                    </div>
                  )}
                <h3>For forms and letters</h3>
                <dl className="school-details">
                  {schoolContactDetails.map((detail) => (
                    <div key={detail.label}>
                      <dt>{detail.label}</dt>
                      <dd>{detail.value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="caption">
                  Details as printed on the school&apos;s official letterhead.
                </p>
                {typeof contact.map_url === "string" &&
                  contact.map_url.startsWith("https://") && (
                    <>
                      <SchoolMap url={contact.map_url} />
                      <p className="caption">
                        Opening hours are as listed on Google Maps. Call ahead
                        during school holidays.
                      </p>
                    </>
                  )}
              </div>
              <ContactForm contact={details} />
            </div>
          )}
          {collection && slug === "opportunities" && (
            <OpportunityBoard result={collection} filters={filters} />
          )}
          {collection &&
            slug !== "opportunities" &&
            (collection.total > 0 ||
              collection.state === "error" ||
              (slug === "events" && filters.view === "calendar") ||
              !["news", "projects", "gallery", "resources", "events"].includes(
                slug,
              )) && (
              <PublicCollection
                result={collection}
                filters={filters}
                slug={slug}
              />
            )}
          {["curriculum", "departments", "engineering"].includes(slug) && (
            <SubjectStreams />
          )}
          <SchoolResearch slug={slug} query={filters.q} />
          <SchoolInformation slug={slug} documents={documents.records} />
        </div>
      </div>
    </main>
  );
}
