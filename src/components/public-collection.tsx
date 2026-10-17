"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Search,
} from "lucide-react";
import type { PublicRecord } from "@/lib/content";
import { dateZA } from "@/lib/catalog";
import { AssetPreview } from "./asset-preview";
export function PublicCollection({
  records,
  slug,
  state,
}: {
  records: PublicRecord[];
  slug: string;
  state: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [view, setView] = useState("list");
  const [month, setMonth] = useState(
    () =>
      new Date(
        new Intl.DateTimeFormat("en-CA", {
          timeZone: "Africa/Johannesburg",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date()) + "T12:00:00+02:00",
      ),
  );
  const categories = Array.from(
    new Set(records.map((r) => r.category).filter(Boolean)),
  ) as string[];
  const filtered = records.filter(
    (r) =>
      (!category || r.category === category) &&
      `${r.title} ${r.body || ""}`.toLowerCase().includes(query.toLowerCase()),
  );
  const year = month.getFullYear(),
    m = month.getMonth();
  const days = new Date(year, m + 1, 0).getDate();
  const offset = (new Date(year, m, 1).getDay() + 6) % 7;
  return (
    <>
      <div className="collection-toolbar">
        <label className="search-input">
          <Search size={17} />
          <span className="sr-only">Search {slug}</span>
          <input
            placeholder={`Search ${slug}…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {categories.length > 0 && (
          <label>
            <span className="sr-only">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        )}
        {slug === "events" && (
          <div className="segmented">
            <button
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
            >
              List
            </button>
            <button
              aria-pressed={view === "calendar"}
              onClick={() => setView("calendar")}
            >
              Month
            </button>
          </div>
        )}
      </div>
      {slug === "events" && view === "calendar" ? (
        <div className="calendar">
          <div className="calendar-heading">
            <button
              className="icon-button"
              aria-label="Previous month"
              onClick={() => setMonth(new Date(year, m - 1, 1))}
            >
              <ChevronLeft />
            </button>
            <h2>
              {month.toLocaleDateString("en-ZA", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              className="icon-button"
              aria-label="Next month"
              onClick={() => setMonth(new Date(year, m + 1, 1))}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="calendar-grid">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <strong className="weekday" key={d}>
                {d}
              </strong>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <div className="calendar-day blank" key={`blank-${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const day = `${year}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
              return (
                <div className="calendar-day" key={i}>
                  <span>{i + 1}</span>
                  {filtered
                    .filter(
                      (e) =>
                        new Intl.DateTimeFormat("en-CA", {
                          timeZone: "Africa/Johannesburg",
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                        }).format(new Date(e.starts_at!)) === day,
                    )
                    .map((e) => (
                      <Link href={`/events/${e.id}`} key={e.id}>
                        {e.title}
                      </Link>
                    ))}
                </div>
              );
            })}
          </div>
          <p className="caption">
            All event times use South African Standard Time (UTC+02:00).
          </p>
        </div>
      ) : filtered.length ? (
        <div className="collection-grid">
          {filtered.map((r) => (
            <article key={r.id} className="content-card">
              {r.media_id && (
                <AssetPreview
                  id={r.media_id}
                  title={r.title}
                  mime={r.media_mime_type}
                />
              )}
              <div className="content-card-body">
                <span className="tag">
                  {r.category || r.position || r.development_status || slug}
                </span>
                <h2>{r.title}</h2>
                <p>{r.body?.slice(0, 170)}</p>
                {r.starts_at && (
                  <p className="caption">
                    <CalendarDays size={15} />
                    {dateZA(r.starts_at, true)}
                    <br />
                    {r.location}
                  </p>
                )}
                {r.subjects && <p>{r.subjects}</p>}
                {r.official_email && (
                  <a className="text-link" href={`mailto:${r.official_email}`}>
                    {r.official_email}
                  </a>
                )}
                {["resources", "policies"].includes(slug) ? (
                  <a
                    className="text-link"
                    href={`/api/media/${r.media_id}?download=1`}
                  >
                    Download document <ArrowRight size={16} />
                  </a>
                ) : (
                  <Link className="text-link" href={`/${slug}/${r.id}`}>
                    Read more <ArrowRight size={16} />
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
            {query || category
              ? "No matching results"
              : "More from our school, soon."}
          </h2>
          <p>
            {state === "error"
              ? "This content is temporarily unavailable. Please try again later."
              : query || category
                ? "Try a different search or category."
                : "Approved information will appear here when it is published by the school."}
          </p>
        </div>
      )}
    </>
  );
}
