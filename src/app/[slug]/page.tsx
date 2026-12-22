import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { pages } from "@/lib/catalog";
import { getPublic, settings, browsePublic } from "@/lib/content";
import { publicBrowseParams } from "@/lib/browse";
import { PublicCollection } from "@/components/public-collection";
import { ContactForm } from "@/components/contact-form";
import { SchoolMap } from "@/components/school-map";
import { SchoolInformation } from "@/components/school-information";
import { SchoolPurpose } from "@/components/school-purpose";
import { SubjectStreams } from "@/components/subject-streams";
import { schoolContact, schoolContactDetails } from "@/lib/school-contact";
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
    slug === "contact"
      ? settings("contact")
      : Promise.resolve({} as Record<string, unknown>),
    ["admissions", "fees-and-uniform"].includes(slug)
      ? getPublic("documents")
      : Promise.resolve({ records: [] }),
  ]);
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
        <aside className="page-sidebar">
          <span className="eyebrow dark">EXPLORE TEBOGWANA</span>
          {pages
            .filter(
              (p) =>
                p.group === page.group ||
                ["contact", "resources"].includes(p.slug),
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
              "privacy",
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
          {slug === "privacy" && !pageContent && (
            <div className="prose">
              <h2>Your information, handled with care.</h2>
              <h3>Speak Up and school accounts</h3>
              <p>
                Speak Up does not ask for a reporter name or email. Reports are
                not associated with an account or application IP record. A
                secret reference code retrieves only status and the
                school&apos;s reply. Reports, descriptions and images can still
                contain identifying information. Access is restricted to
                designated safety responders with MFA; image metadata is
                removed.
              </p>
              <p>
                School account requests store an invitation email and assigned
                role/grade, subject to school approval. The private learning
                library is restricted by role and grade. The school must approve
                its lawful basis for processing children&apos;s information,
                retention and deletion arrangements, Information Officer details
                and operator agreements. This implementation is not a legal
                compliance certification.
              </p>
              <p>
                Hosting and network providers can process connection logs. The
                school must review provider logging and retention before
                enabling reports. Do not assume that a quick exit clears browser
                history.
              </p>
              <p>
                This platform is designed to collect only the details needed to
                respond to contact enquiries: your name, email address, subject
                and message. Please do not submit identity numbers, health
                information, learner records or other sensitive personal
                information.
              </p>
              <p>
                Contact enquiries are restricted to authorised school
                administrators. The application uses Supabase for database,
                authentication and file storage, and is prepared for hosting on
                Vercel. When configured, Cloudflare Turnstile checks contact
                submissions for abuse. An authorised notification provider
                receives only an enquiry reference and a link to the private
                staff portal.
              </p>
              <p>
                You may use the contact form to request access to, correction
                of, or deletion of your personal information, subject to the
                school’s applicable retention obligations.
              </p>
              <h3>Information still to be confirmed before launch</h3>
              <p>
                The school must approve its Information Officer contact details,
                purposes and lawful basis, retention periods, hosting region,
                operator agreements and any international transfer arrangements
                before collecting real enquiries. This is an implementation
                notice awaiting that approval.
              </p>
              <p>
                Signing in to the school portal uses a code sent to your email.
                OmnitechWorks sends it for the school through the email provider
                Resend, which processes your address to deliver it. The portal
                uses essential session cookies only. This application does not
                install advertising or analytics cookies.
              </p>
            </div>
          )}
          {slug === "contact" && (
            <div className="contact-layout">
              <div className="prose">
                <h2>How can we help?</h2>
                <p>
                  The school office can help with admissions, records and
                  general questions.
                </p>
                {["address", "telephone", "email", "office_hours"].map((key) =>
                  typeof contact[key] === "string" && contact[key] ? (
                    <div className="contact-detail" key={key}>
                      <span>
                        {
                          {
                            address: "Visit us",
                            telephone: "Call the school",
                            email: "Email",
                            office_hours: "Listed opening hours",
                          }[key]
                        }
                      </span>
                      <p>
                        {key === "email" ? (
                          <a href={`mailto:${contact[key]}`}>
                            {String(contact[key])}
                          </a>
                        ) : key === "telephone" ? (
                          <a
                            href={`tel:${String(contact[key]).replace(/[^+0-9]/g, "")}`}
                          >
                            {String(contact[key])}
                          </a>
                        ) : (
                          String(contact[key])
                        )}
                      </p>
                    </div>
                  ) : null,
                )}
                <h3>Official school details</h3>
                <dl className="school-details">
                  {schoolContactDetails.map((detail) => (
                    <div key={detail.label}>
                      <dt>{detail.label}</dt>
                      <dd>
                        {"tel" in detail && detail.tel ? (
                          <a href={`tel:${schoolContact.telephoneLink}`}>
                            {detail.value}
                          </a>
                        ) : "mail" in detail && detail.mail ? (
                          <a href={`mailto:${detail.value}`}>{detail.value}</a>
                        ) : (
                          detail.value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="caption">
                  Details as printed on the school&apos;s official letterhead.
                </p>
                {typeof contact.map_url === "string" &&
                  contact.map_url.startsWith("https://") && (
                    <>
                      <SchoolMap
                        address={
                          typeof contact.address === "string"
                            ? contact.address
                            : "Tebogwana Engineering School of Specialisation, Ga-Rankuwa"
                        }
                        url={contact.map_url}
                      />
                      <p className="caption">
                        Location, telephone and opening hours are listed on
                        Google Maps. Call ahead during school holidays.
                      </p>
                    </>
                  )}
              </div>
              <ContactForm />
            </div>
          )}
          {collection &&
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
