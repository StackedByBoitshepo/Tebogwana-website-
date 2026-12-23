import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  ExternalLink,
  Search,
  ShieldAlert,
} from "lucide-react";
import type { BrowseResult, PublicRecord } from "@/lib/content";
import { browseHref, type BrowseFilters } from "@/lib/browse";
import { linkHost } from "@/lib/links";
import { deadline, officialLinks, opportunityKinds } from "@/lib/opportunities";

export function Deadline({ record }: { record: PublicRecord }) {
  const { state, text } = deadline(record);
  return (
    <p className={`deadline ${state}`}>
      <CalendarClock size={16} aria-hidden="true" />
      {text}
    </p>
  );
}

export function OpportunityCard({ record }: { record: PublicRecord }) {
  const closed = deadline(record).state === "closed";
  return (
    <article className={`opportunity${closed ? " closed" : ""}`}>
      <p className="opportunity-kind">{record.category}</p>
      <h3>
        <Link href={`/opportunities/${record.id}`}>{record.title}</Link>
      </h3>
      {record.provider && (
        <p className="opportunity-by">Offered by {record.provider}</p>
      )}
      <Deadline record={record} />
      {record.body && (
        <p>
          {record.body.slice(0, 150)}
          {record.body.length > 150 && "…"}
        </p>
      )}
      {record.audience && record.audience !== "Everyone" && (
        <p className="opportunity-for">For {record.audience.toLowerCase()}</p>
      )}
      <Link className="text-link" href={`/opportunities/${record.id}`}>
        {closed ? "See what it was" : "How to apply"}
        <span className="sr-only">: {record.title}</span>{" "}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}

// The facts and the way to apply, on the page for one opportunity.
export function OpportunityFacts({ record }: { record: PublicRecord }) {
  const closed = deadline(record).state === "closed";
  return (
    <div className="opportunity-facts">
      <Deadline record={record} />
      <dl>
        {record.provider && (
          <div>
            <dt>Offered by</dt>
            <dd>{record.provider}</dd>
          </div>
        )}
        <div>
          <dt>For</dt>
          <dd>{record.audience}</dd>
        </div>
      </dl>
      {record.link_url && !closed && (
        <a
          className="button button-navy"
          href={record.link_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Apply on {linkHost(record.link_url)}
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      )}
      <p className="caption">
        The school shares this to help. It does not choose who is accepted, so
        check the dates and rules on the official website.
      </p>
    </div>
  );
}

function StaySafe() {
  return (
    <aside className="stay-safe">
      <ShieldAlert size={22} aria-hidden="true" />
      <div>
        <h2>Watch out for scams</h2>
        <p>
          Applying to NSFAS is free. Nobody may ask you to pay for a bursary, a
          learnership or a job, or offer you a place for money. Never give
          anyone your password or the PIN sent to your phone. If something feels
          wrong, ask a teacher before you send anything.
        </p>
      </div>
    </aside>
  );
}

export function OpportunityBoard({
  result,
  filters,
}: {
  result: BrowseResult;
  filters: BrowseFilters;
}) {
  const { records, total, page, pageSize, categories, state } = result;
  const effective = { ...filters, page };
  const kinds = opportunityKinds.filter((kind) => categories.includes(kind));
  return (
    <div className="opportunities">
      {state === "error" && (
        <p role="alert" className="form-error">
          The list did not load. Refresh the page to try again.
        </p>
      )}
      {(total > 0 || filters.q || filters.category) && (
        <section aria-labelledby="open-now">
          <h2 id="open-now">Shared by our teachers</h2>
          <form
            key={filters.q + filters.category}
            className="collection-toolbar"
            action="/opportunities"
            role="search"
            aria-label="Find an opportunity"
          >
            <label className="search-input">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">Search bursaries and applications</span>
              <input
                name="q"
                placeholder="Search, for example engineering"
                defaultValue={filters.q}
                maxLength={200}
              />
            </label>
            {filters.category && (
              <input type="hidden" name="category" value={filters.category} />
            )}
            <button className="button button-navy">Search</button>
          </form>
          <nav className="chips" aria-label="Kinds of opportunity">
            <Link
              href={browseHref("opportunities", effective, {
                category: "",
                page: 1,
              })}
              aria-current={filters.category ? undefined : "page"}
            >
              All
            </Link>
            {kinds.map((kind) => (
              <Link
                key={kind}
                href={browseHref("opportunities", effective, {
                  category: kind,
                  page: 1,
                })}
                aria-current={filters.category === kind ? "page" : undefined}
              >
                {kind}
              </Link>
            ))}
          </nav>
          {records.length ? (
            <div className="opportunity-grid">
              {records.map((record) => (
                <OpportunityCard record={record} key={record.id} />
              ))}
            </div>
          ) : (
            <p role="status">
              Nothing matches that.{" "}
              <Link className="text-link" href="/opportunities">
                Show everything
              </Link>
            </p>
          )}
          {total > pageSize && (
            <nav className="collection-pagination" aria-label="More pages">
              <span>
                Page {page} of {Math.ceil(total / pageSize)}
              </span>
              <div>
                {page > 1 && (
                  <Link
                    className="button button-outline"
                    href={browseHref("opportunities", effective, {
                      page: page - 1,
                    })}
                  >
                    Previous
                  </Link>
                )}
                {page * pageSize < total && (
                  <Link
                    className="button button-outline"
                    href={browseHref("opportunities", effective, {
                      page: page + 1,
                    })}
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </section>
      )}
      <StaySafe />
      <section aria-labelledby="official">
        <h2 id="official">Official websites to start with</h2>
        <p>
          These links go straight to the real organisations. Closing dates
          change every year, so check them there.
        </p>
        <div className="official-grid">
          {officialLinks.map((group) => (
            <div className="official" key={group.title}>
              <h3>{group.title}</h3>
              <p>{group.note}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.label}
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
