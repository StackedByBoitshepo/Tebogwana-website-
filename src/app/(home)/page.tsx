import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { dateZA } from "@/lib/catalog";
import {
  browsePublic,
  getPublic,
  latestNotice,
  settings,
  upcomingEvents,
} from "@/lib/content";
import { deadline } from "@/lib/opportunities";
import { NoticeIcon } from "@/components/notice-icon";
import { OpportunityCard } from "@/components/opportunity-board";
import { CommunityPaths } from "@/components/community-paths";
import { EngineeringStudy } from "@/components/engineering-study";
import { EducatorShowcase } from "@/components/educator-showcase";
import { SchoolPhotoGallery } from "@/components/school-photo-gallery";
import { MatricResults, ResearchStories } from "@/components/school-research";
import { schoolTerms2027 } from "@/lib/school-research";
import { SchoolPurpose } from "@/components/school-purpose";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [home, news, events, educators, notice, chances] = await Promise.all([
    settings("homepage"),
    getPublic("announcements", 3),
    upcomingEvents(3),
    getPublic("educators", 4),
    latestNotice(),
    browsePublic("opportunities", {
      q: "",
      category: "",
      page: 1,
      view: "list",
    }),
  ]);
  const open = chances.records
    .filter((record) => deadline(record).state !== "closed")
    .slice(0, 3);
  const upcoming = events.records
    .filter(
      (event) =>
        Date.parse(event.ends_at || event.starts_at || "") >= Date.now(),
    )
    .slice(0, 3);
  return (
    <main id="main-content" className="school-home">
      {notice?.fresh && (
        <Link className="notice-strip" href={`/news/${notice.id}`}>
          <span className="container">
            <NoticeIcon />
            <span>
              <small>Announcement</small>
              <strong>{notice.title}</strong>
            </span>
            <ArrowRight size={20} aria-hidden="true" />
          </span>
        </Link>
      )}
      <section className="institution-front" aria-labelledby="school-title">
        <div className="container">
          <div className="front-context">
            <span>
              TEBOGWANA ENGINEERING SCHOOL
              <br />
              OF SPECIALISATION
            </span>
            <span>
              HIGH SCHOOL
              <br />
              SOUTH AFRICA
            </span>
          </div>
          <h1 id="school-title">
            {typeof home.heading === "string" ? (
              home.heading
            ) : (
              <>
                Embracing
                <br />
                <i>
                  our tomorrow<span>.</span>
                </i>
              </>
            )}
          </h1>
          <div className="front-bottom">
            <p>
              {typeof home.introduction === "string"
                ? home.introduction
                : "Welcome to Tebogwana. A South African high school with engineering at the heart of its identity."}
            </p>
            <Link className="front-link" href="/about">
              Discover our school <ArrowRight size={24} strokeWidth={1.5} />
            </Link>
            <a className="front-down" href="#engineering">
              <ArrowDown size={22} strokeWidth={1.2} />
              <span>
                EXPLORE
                <br />
                THE THINKING
              </span>
            </a>
          </div>
        </div>
      </section>
      <CommunityPaths />
      <div className="container">
        <SchoolPhotoGallery home />
      </div>
      <div className="container">
        <MatricResults compact />
      </div>
      <SchoolPurpose compact />
      {typeof home.principal_message === "string" && home.principal_message && (
        <section
          className="container welcome-principal"
          aria-labelledby="principal-welcome"
        >
          <p className="section-kicker">FROM THE PRINCIPAL</p>
          <h2 id="principal-welcome">Welcome to Tebogwana.</h2>
          <blockquote>{home.principal_message}</blockquote>
          {typeof home.principal_name === "string" && (
            <p>{home.principal_name} · Principal</p>
          )}
        </section>
      )}
      <section
        className="container engineering-editorial"
        id="engineering"
        aria-labelledby="engineering-title"
      >
        <div className="engineering-intro">
          <p className="section-kicker">THE ENGINEERING PERSPECTIVE</p>
          <h2 id="engineering-title">
            A way of
            <br />
            <i>thinking.</i>
          </h2>
          <p>
            Look closely. Ask a question. Understand how one part changes
            another.
          </p>
          <p>
            The book and gears in our crest bring learning and engineering
            together. Explore the specialisation behind our school’s name.
          </p>
          <Link className="editorial-link" href="/engineering">
            Engineering at Tebogwana <ArrowRight size={20} />
          </Link>
          <div className="engineering-index">
            <Link href="/departments">Subjects & learning</Link>
            <Link href="/curriculum">Our curriculum</Link>
            <Link href="/projects">Engineering projects</Link>
          </div>
        </div>
        <EngineeringStudy />
      </section>
      <section className="home-chances" aria-labelledby="chances-title">
        <div className="container">
          <p className="section-kicker">AFTER MATRIC</p>
          <h2 id="chances-title">Bursaries and applications.</h2>
          <p>
            NSFAS, bursaries, university applications, learnerships and
            internships, with links to the official websites.
          </p>
          {open.length > 0 && (
            <div className="opportunity-grid">
              {open.map((record) => (
                <OpportunityCard record={record} key={record.id} />
              ))}
            </div>
          )}
          <Link className="button button-navy" href="/opportunities">
            See them all <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <EducatorShowcase
        records={educators.records}
        state={educators.state}
        variant="homepage"
      />
      <section className="school-dispatch" aria-labelledby="dispatch-title">
        <div className="container dispatch-grid">
          <div className="dispatch-main">
            <p className="section-kicker">THE NOTICEBOARD</p>
            <h2 id="dispatch-title">
              From
              <br />
              <i>Tebogwana.</i>
            </h2>
            {news.records.length ? (
              <div className="dispatch-stories">
                {news.records.map((item) => (
                  <article key={item.id}>
                    <p className="dispatch-meta notice-meta">
                      <NoticeIcon size={15} />
                      {item.category || "Announcement"} <span>/</span>{" "}
                      {dateZA(item.publication_date || item.created_at!)}
                    </p>
                    <h3>
                      <Link href={`/news/${item.id}`}>{item.title}</Link>
                    </h3>
                    {item.body && (
                      <p>
                        {item.body.slice(0, 180)}
                        {item.body.length > 180 ? "…" : ""}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            ) : news.state !== "error" ? (
              <ResearchStories compact />
            ) : (
              <p className="dispatch-empty">
                {news.state === "error"
                  ? "School news is temporarily unavailable. Please try again later."
                  : "There are no school announcements to display yet."}
              </p>
            )}
            <Link className="editorial-link" href="/news">
              All school news <ArrowRight size={20} />
            </Link>
          </div>
          <aside className="dispatch-dates" aria-labelledby="dates-title">
            <div className="dates-heading">
              <h3 id="dates-title">Dates to know.</h3>
              <span aria-hidden="true">↗</span>
            </div>
            {upcoming.length ? (
              upcoming.map((event) => (
                <Link
                  key={event.id}
                  className="dispatch-date"
                  href={`/events/${event.id}`}
                >
                  <time dateTime={event.starts_at!}>
                    <strong>
                      {new Intl.DateTimeFormat("en-ZA", {
                        day: "2-digit",
                        timeZone: "Africa/Johannesburg",
                      }).format(new Date(event.starts_at!))}
                    </strong>
                    <span>
                      {new Intl.DateTimeFormat("en-ZA", {
                        month: "short",
                        timeZone: "Africa/Johannesburg",
                      }).format(new Date(event.starts_at!))}
                    </span>
                  </time>
                  <span>
                    {event.title}
                    {event.location && <small>{event.location}</small>}
                  </span>
                </Link>
              ))
            ) : events.state === "error" ? (
              <p className="dispatch-empty">
                The calendar is temporarily unavailable.
              </p>
            ) : (
              schoolTerms2027
                .filter(
                  (term) =>
                    Date.parse(term.start + "T00:00:00+02:00") > Date.now(),
                )
                .slice(0, 3)
                .map((term) => (
                  <Link
                    key={term.term}
                    className="dispatch-date"
                    href="/events"
                  >
                    <time dateTime={term.start}>
                      <strong>
                        {new Intl.DateTimeFormat("en-ZA", {
                          day: "numeric",
                          timeZone: "Africa/Johannesburg",
                        }).format(new Date(term.start + "T12:00:00+02:00"))}
                      </strong>
                      <span>
                        {new Intl.DateTimeFormat("en-ZA", {
                          month: "short",
                          timeZone: "Africa/Johannesburg",
                        }).format(new Date(term.start + "T12:00:00+02:00"))}
                      </span>
                    </time>
                    <span>
                      2027 · Term {term.term} begins
                      <small>DBE public-school calendar</small>
                    </span>
                  </Link>
                ))
            )}
            <Link className="editorial-link" href="/events">
              School calendar <ArrowRight size={19} />
            </Link>
            <div className="dates-resources">
              <p>Looking for a document?</p>
              <Link href="/resources">
                Resources & downloads <ArrowRight size={17} />
              </Link>
            </div>
          </aside>
        </div>
      </section>
      <section className="admissions-invitation">
        <div className="container invitation-grid">
          <div>
            <p className="section-kicker">BECOME PART OF TEBOGWANA</p>
            <h2>
              Your next
              <br />
              <i>step.</i>
            </h2>
          </div>
          <div>
            <p>
              Get to know the school and find the information you need to begin
              an admissions enquiry.
            </p>
            <Link className="button button-navy" href="/admissions">
              Explore admissions <ArrowRight size={20} />
            </Link>
            <Link className="invitation-contact" href="/contact">
              Or contact the school
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
