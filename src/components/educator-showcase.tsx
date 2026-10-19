import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { BrowseResult, PublicRecord } from "@/lib/content";
import { AssetPreview } from "./asset-preview";

function PortraitPlaceholder({ label }: { label: string }) {
  return (
    <div
      className="educator-portrait-placeholder"
      role="img"
      aria-label={label}
    >
      <span className="educator-photo-label">PHOTO PLACEHOLDER</span>
      <svg viewBox="0 0 240 260" fill="none" aria-hidden="true">
        <path className="portrait-guide" d="M120 13v234M19 115h202" />
        <circle
          cx="120"
          cy="88"
          r="37"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M44 236v-37c0-37 34-64 76-64s76 27 76 64v37M76 148c10 12 26 19 44 19s34-7 44-19"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          className="portrait-guide"
          d="M24 33V19h14m164 0h14v14M24 228v14h14m164 0h14v-14"
        />
      </svg>
      <span className="educator-photo-caption">
        Approved photograph to follow
      </span>
    </div>
  );
}

function EducatorCard({ record }: { record?: PublicRecord }) {
  return (
    <article className={`educator-profile${record ? "" : " is-placeholder"}`}>
      <div className="educator-portrait">
        {record?.media_id ? (
          <AssetPreview
            id={record.media_id}
            title={record.title}
            mime={record.media_mime_type}
          />
        ) : (
          <PortraitPlaceholder
            label={
              record
                ? `Photograph placeholder for ${record.title}`
                : "Educator photograph placeholder"
            }
          />
        )}
      </div>
      <div className="educator-profile-copy">
        {record ? (
          <>
            {record.position && (
              <p className="educator-position">{record.position}</p>
            )}
            <h3>
              <Link href={`/educators/${record.id}`}>{record.title}</Link>
            </h3>
            {record.subjects && (
              <p className="educator-subjects">{record.subjects}</p>
            )}
            {record.body && <p className="educator-bio">{record.body}</p>}
            <Link
              className="educator-profile-link"
              href={`/educators/${record.id}`}
            >
              View profile <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            {record.official_email && (
              <a
                className="educator-email-link"
                href={`mailto:${record.official_email}`}
              >
                Email {record.title}
              </a>
            )}
          </>
        ) : (
          <>
            <span className="educator-placeholder-label">
              Profile placeholder
            </span>
            <h3>Educator name</h3>
            <p className="educator-subjects">Subject / department</p>
            <p className="educator-placeholder-note">
              A short introduction to this educator will appear here.
            </p>
          </>
        )}
      </div>
    </article>
  );
}

export function EducatorShowcase({
  records,
  state,
  variant,
}: {
  records: PublicRecord[];
  state: BrowseResult["state"];
  variant: "homepage" | "directory";
}) {
  const homepage = variant === "homepage";
  const headingId = `educators-${variant}-heading`;
  const placeholders = !records.length && state !== "error";
  return (
    <section
      className={`educator-showcase educator-showcase--${variant}`}
      aria-labelledby={headingId}
    >
      <div className={homepage ? "container" : undefined}>
        <header className="educator-section-header">
          <div>
            <p className="educator-section-kicker">TEBOGWANA / OUR PEOPLE</p>
            <h2 id={headingId}>
              {homepage ? (
                <>
                  Meet our <i>educators.</i>
                </>
              ) : (
                "Educator profiles."
              )}
            </h2>
          </div>
          <div className="educator-section-intro">
            <p>
              {placeholders
                ? "A place for the people who make learning possible. Approved educator photographs, subjects and introductions will appear here."
                : "Explore the people, subjects and experience behind learning at Tebogwana."}
            </p>
            {homepage && (
              <Link className="educator-directory-link" href="/educators">
                Educator directory <ArrowUpRight size={19} aria-hidden="true" />
              </Link>
            )}
          </div>
        </header>
        {state === "error" ? (
          <p className="educator-unavailable" role="status">
            Educator profiles are temporarily unavailable. Please try again
            later.
          </p>
        ) : (
          <>
            {placeholders && (
              <p className="educator-preview-note">
                <span aria-hidden="true" />
                Photo and profile placeholders · school details to be added
              </p>
            )}
            <div className="educator-profile-grid">
              {records.length
                ? records.map((record) => (
                    <EducatorCard key={record.id} record={record} />
                  ))
                : Array.from({ length: homepage ? 4 : 6 }, (_, index) => (
                    <EducatorCard key={index} />
                  ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
