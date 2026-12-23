import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Search,
} from "lucide-react";
import type { BrowseResult } from "@/lib/content";
import { dateZA } from "@/lib/catalog";
import { browseHref, type BrowseFilters } from "@/lib/browse";
import {
  currentMonth,
  shiftMonth,
  monthCells,
  eventTouchesDay,
} from "@/lib/calendar";
import { AssetPreview } from "./asset-preview";
import { NoticeIcon } from "./notice-icon";
import { EducatorShowcase } from "./educator-showcase";

export function PublicCollection({
  result,
  slug,
  filters,
}: {
  result: BrowseResult;
  slug: string;
  filters: BrowseFilters;
}) {
  const { records, total, page, pageSize, categories, state } = result;
  const collectionName = slug === "departments" ? "subjects" : slug;
  const month = filters.month || currentMonth();
  const calendar = slug === "events" && filters.view === "calendar";
  const effective = { ...filters, page, month };
  const { days, offset } = monthCells(month);
  const monthLabel = new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    month: "long",
    year: "numeric",
  }).format(new Date(month + "-01T12:00:00+02:00"));
  return (
    <>
      <form
        key={filters.q + filters.category + filters.view + month}
        className="collection-toolbar"
        action={`/${slug}`}
        role="search"
        aria-label={`Find ${collectionName}`}
      >
        <label className="search-input">
          <Search size={17} />
          <span className="sr-only">Search {collectionName}</span>
          <input
            name="q"
            placeholder={`Search ${collectionName}…`}
            defaultValue={filters.q}
            maxLength={200}
          />
        </label>
        {categories.length > 0 && slug !== "policies" ? (
          <label>
            <span className="sr-only">Category</span>
            <select name="category" defaultValue={filters.category}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        ) : filters.category ? (
          <input type="hidden" name="category" value={filters.category} />
        ) : null}
        {calendar && (
          <>
            <input type="hidden" name="view" value="calendar" />
            <input type="hidden" name="month" value={month} />
          </>
        )}
        <button className="button button-navy">Search</button>
        {(filters.q || (filters.category && slug !== "policies")) && (
          <Link
            className="text-link"
            href={browseHref(slug, effective, {
              q: "",
              category: slug === "policies" ? "Policy" : "",
              page: 1,
            })}
          >
            Clear filters
          </Link>
        )}
        {slug === "events" && (
          <nav className="segmented" aria-label="Calendar display">
            <Link
              aria-current={!calendar ? "page" : undefined}
              href={browseHref(slug, effective, { view: "list", page: 1 })}
            >
              List
            </Link>
            <Link
              aria-current={calendar ? "page" : undefined}
              href={browseHref(slug, effective, { view: "calendar", page: 1 })}
            >
              Month
            </Link>
          </nav>
        )}
      </form>
      {state === "error" && (
        <p role="alert" className="form-error">
          School information is temporarily unavailable. Please try again later.
        </p>
      )}
      {calendar ? (
        <div className="calendar">
          <div className="calendar-heading">
            {month > "1900-01" ? (
              <Link
                className="icon-button"
                aria-label="Previous month"
                href={browseHref(slug, effective, {
                  month: shiftMonth(month, -1),
                  page: 1,
                })}
              >
                <ChevronLeft />
              </Link>
            ) : (
              <span />
            )}
            <h2>{monthLabel}</h2>
            {month < "2199-12" ? (
              <Link
                className="icon-button"
                aria-label="Next month"
                href={browseHref(slug, effective, {
                  month: shiftMonth(month, 1),
                  page: 1,
                })}
              >
                <ChevronRight />
              </Link>
            ) : (
              <span />
            )}
          </div>
          <div className="calendar-grid">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <strong className="weekday" key={day}>
                {day}
              </strong>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <div className="calendar-day blank" key={`blank-${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const day = month + "-" + String(i + 1).padStart(2, "0");
              return (
                <div className="calendar-day" key={day}>
                  <time dateTime={day}>{i + 1}</time>
                  {records
                    .filter((event) => eventTouchesDay(event, day))
                    .map((event) => (
                      <Link href={`/events/${event.id}`} key={event.id}>
                        {event.title}
                      </Link>
                    ))}
                </div>
              );
            })}
            {Array.from(
              { length: (7 - ((offset + days) % 7)) % 7 },
              (_, index) => (
                <div
                  className="calendar-day blank"
                  key={`end-blank-${index}`}
                  aria-hidden="true"
                />
              ),
            )}
          </div>
          <p className="caption">
            All event times use South African Standard Time (UTC+02:00). Events
            spanning several days appear on each applicable day.
          </p>
          {!records.length && (
            <p className="caption">
              {state === "error"
                ? "Events could not be loaded."
                : "No published events match this month and these filters."}
            </p>
          )}
        </div>
      ) : slug === "educators" &&
        state !== "error" &&
        (records.length > 0 || (!filters.q && !filters.category)) ? (
        <EducatorShowcase records={records} state={state} variant="directory" />
      ) : records.length ? (
        <div className="collection-grid">
          {records.map((record) => (
            <article key={record.id} className="content-card">
              {record.media_id && (
                <AssetPreview
                  id={record.media_id}
                  title={record.title}
                  mime={record.media_mime_type}
                />
              )}
              <div className="content-card-body">
                <span className={slug === "news" ? "tag notice-tag" : "tag"}>
                  {slug === "news" && <NoticeIcon size={15} />}
                  {record.category ||
                    (slug === "news" && "Announcement") ||
                    record.position ||
                    record.development_status ||
                    collectionName}
                </span>
                <h2>
                  {["resources", "policies"].includes(slug) ? (
                    record.title
                  ) : (
                    <Link href={`/${slug}/${record.id}`}>{record.title}</Link>
                  )}
                </h2>
                <p>
                  {record.body?.slice(0, 170)}
                  {(record.body?.length ?? 0) > 170 && "…"}
                </p>
                {slug === "news" && (
                  <p className="caption">
                    {dateZA(record.publication_date || record.created_at!)}
                  </p>
                )}
                {record.starts_at && (
                  <p className="caption">
                    <CalendarDays size={15} />
                    {dateZA(record.starts_at, true)}
                    {record.ends_at && <> – {dateZA(record.ends_at, true)}</>}
                    <br />
                    {record.location}
                  </p>
                )}
                {record.subjects && <p>{record.subjects}</p>}
                {record.official_email && (
                  <a
                    className="text-link"
                    href={`mailto:${record.official_email}`}
                  >
                    {record.official_email}
                  </a>
                )}
                {["resources", "policies"].includes(slug) ? (
                  <a
                    className="text-link"
                    href={`/api/media/${record.media_id}?download=1`}
                  >
                    Download document
                    <span className="sr-only">: {record.title}</span>{" "}
                    <ArrowRight size={16} />
                  </a>
                ) : (
                  <Link className="text-link" href={`/${slug}/${record.id}`}>
                    Read more
                    <span className="sr-only">: {record.title}</span>{" "}
                    <ArrowRight size={16} />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <FileText size={30} strokeWidth={1.2} />
          <h2>
            {filters.q || (filters.category && slug !== "policies")
              ? "No matching results"
              : "More from our school, soon."}
          </h2>
          <p>
            {state === "error"
              ? "This content is temporarily unavailable. Please try again later."
              : filters.q || (filters.category && slug !== "policies")
                ? "Try different keywords or a category."
                : "Approved information will appear here when it is published by the school."}
          </p>
        </div>
      )}
      {state !== "error" && (
        <nav
          className="collection-pagination"
          aria-label={calendar ? "Month event pages" : "Content pages"}
        >
          <span>
            {total
              ? `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}${calendar ? " events" : ""}`
              : "0 published results"}
          </span>
          <div>
            {page > 1 && (
              <Link
                className="button button-outline"
                href={browseHref(slug, effective, { page: page - 1 })}
              >
                Previous
              </Link>
            )}
            {page * pageSize < total && (
              <Link
                className="button button-outline"
                href={browseHref(slug, effective, { page: page + 1 })}
              >
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
