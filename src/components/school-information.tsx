import Link from "next/link";
import type { PublicRecord } from "@/lib/content";
import { SchoolPhotoGallery } from "./school-photo-gallery";
export function SchoolInformation({
  slug,
  documents,
}: {
  slug: string;
  documents: PublicRecord[];
}) {
  if (slug === "gallery") return <SchoolPhotoGallery />;
  if (slug === "admissions")
    return (
      <section className="community-note prose">
        <h2>Plan your application.</h2>
        <ol>
          <li>
            Confirm the school&apos;s current admissions process and application
            channel with the office.
          </li>
          <li>
            Check the published opening and closing dates before submitting.
          </li>
          <li>
            Use the official document checklist and forms supplied by the
            school.
          </li>
          <li>Ask the office how to follow up on your application.</li>
        </ol>
        <p>
          School-specific dates, eligibility rules and required documents must
          be confirmed by the school. Do not send identity documents through the
          general enquiry form.
        </p>
        <h3>Application forms & guidance</h3>
        {documents
          .filter((d) => d.category?.toLowerCase() === "admissions")
          .map((d) => (
            <p key={d.id}>
              <a href={`/api/media/${d.media_id}?download=1`}>
                {d.title} · download
              </a>
            </p>
          ))}
        {!documents.some((d) => d.category?.toLowerCase() === "admissions") && (
          <p>Approved admissions forms have not been published yet.</p>
        )}
        <Link className="button button-navy" href="/contact?subject=Admissions">
          Ask an admissions question
        </Link>
      </section>
    );
  if (slug === "policies")
    return (
      <section className="community-note prose">
        <h2>Guidance for a safer school.</h2>
        <p>
          Look for the school&apos;s approved code of conduct, anti-bullying
          policy and privacy notice in the published documents below. A missing
          policy has not yet been supplied for publication.
        </p>
        <p>
          <Link href="/speak-up">Report a safety concern through Speak Up</Link>{" "}
          · <Link href="/privacy">Platform privacy information</Link>
        </p>
      </section>
    );
  if (slug === "careers-in-engineering")
    return (
      <section className="community-note prose">
        <h2>Build a path from curiosity.</h2>
        <p>
          Explore the work of engineers, compare study programmes and check each
          institution&apos;s subject and admission requirements directly.
        </p>
        <ul>
          <li>
            <a
              href="https://www.ecsa.co.za/accreditation-training/"
              rel="noopener noreferrer"
            >
              ECSA · accredited engineering education
            </a>
          </li>
          <li>
            <a href="https://www.up.ac.za/" rel="noopener noreferrer">
              University of Pretoria · official programme information
            </a>
          </li>
          <li>
            <a href="https://www.wits.ac.za/" rel="noopener noreferrer">
              University of the Witwatersrand · official programme information
            </a>
          </li>
          <li>
            <a href="https://www.uj.ac.za/" rel="noopener noreferrer">
              University of Johannesburg · official programme information
            </a>
          </li>
          <li>
            <a
              href="https://www.gov.za/faq/education/where-can-i-get-bursaryfunds-further-my-studies"
              rel="noopener noreferrer"
            >
              Government guide · bursaries and funding
            </a>
          </li>
          <li>
            <a
              href="https://www.nsfas.org.za/content/how-to-apply.html"
              rel="noopener noreferrer"
            >
              NSFAS · official application guidance
            </a>
          </li>
        </ul>
        <p>
          Requirements, eligibility and deadlines change. Check the
          provider&apos;s current information before applying. These links do
          not imply a partnership with the school.
        </p>
      </section>
    );
  if (slug === "fees-and-uniform")
    return (
      <section className="community-note prose">
        <h2>Confirm costs before you pay.</h2>
        <p>
          Request the current approved fee schedule, any applicable exemption
          process, uniform list and authorised suppliers from the school office.
          Verify payment instructions directly with the school.
        </p>
        {documents
          .filter((d) =>
            ["fees", "uniform"].includes(d.category?.toLowerCase() || ""),
          )
          .map((d) => (
            <p key={d.id}>
              <a href={`/api/media/${d.media_id}?download=1`}>{d.title}</a>
            </p>
          ))}
        <Link href="/contact">Contact the school office</Link>
      </section>
    );
  if (slug === "lost-property")
    return (
      <section className="community-note prose">
        <h2>Looking for something?</h2>
        <p>
          Ask the school office about the collection point and opening times.
          Describe the item privately to establish ownership. Published notices
          should avoid learner names and other identifying details.
        </p>
        <Link href="/contact">Ask about a lost item</Link>
      </section>
    );
  return null;
}
