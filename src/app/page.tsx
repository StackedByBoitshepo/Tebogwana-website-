import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { dateZA } from "@/lib/catalog";
import { getPublic, settings, upcomingEvents } from "@/lib/content";

export const dynamic = "force-dynamic";

const directory = [
  {
    number: "01",
    title: "Our school",
    description: "The people, purpose and identity of Tebogwana.",
    links: [
      ["About Tebogwana", "/about"],
      ["Leadership", "/leadership"],
      ["Our educators", "/educators"],
    ],
  },
  {
    number: "02",
    title: "Academics & engineering",
    description:
      "Find your way through our academic and specialist learning information.",
    links: [
      ["Departments", "/departments"],
      ["Curriculum", "/curriculum"],
      ["Engineering", "/engineering"],
    ],
  },
  {
    number: "03",
    title: "Ideas & school life",
    description:
      "Projects, achievements and moments from our school community.",
    links: [
      ["Project showcase", "/projects"],
      ["Achievements", "/achievements"],
      ["Gallery", "/gallery"],
    ],
  },
];

export default async function Home() {
  const [home, news, events] = await Promise.all([
    settings("homepage"),
    getPublic("announcements", 3),
    upcomingEvents(3),
  ]);
  const upcoming = events.records
    .filter(
      (event) =>
        Date.parse(event.ends_at || event.starts_at || "") >= Date.now(),
    )
    .slice(0, 3);

  return (
    <main id="main-content" className="school-home">
      <section className="school-masthead" aria-labelledby="school-title">
        <div className="container masthead-grid">
          <div className="masthead-copy">
            <p className="folio-label">
              <span /> WELCOME TO OUR SCHOOL
            </p>
            <h1 id="school-title">
              {typeof home.heading === "string" ? (
                home.heading
              ) : (
                <>
                  <span className="school-name">Tebogwana</span>
                  <span className="school-designation">
                    Engineering School
                    <br />
                    of Specialisation.
                  </span>
                </>
              )}
            </h1>
            <div className="motto-line">
              <span />
              Embracing our tomorrow.
            </div>
            <p className="masthead-intro">
              {typeof home.introduction === "string"
                ? home.introduction
                : "A place for learners, families and educators to connect with Tebogwana. Explore our school, our engineering focus and the information you need."}
            </p>
            <div className="masthead-actions">
              <Link className="button button-navy" href="/about">
                Discover Tebogwana <ArrowUpRight size={18} />
              </Link>
              <a className="masthead-scroll" href="#school-directory">
                Find your way <ArrowDown size={16} />
              </a>
            </div>
          </div>
          <figure className="identity-plate">
            <div className="plate-heading">
              <span>SCHOOL IDENTITY</span>
              <span>TESS</span>
            </div>
            <div className="crest-drawing">
              <div className="draft-circle" aria-hidden="true" />
              <span className="draft-axis horizontal" aria-hidden="true" />
              <span className="draft-axis vertical" aria-hidden="true" />
              <Image
                className="hero-crest"
                src="/school-crest.svg"
                alt="Tebogwana crest: TESS, an open book, five gears and the motto Embracing our tomorrow"
                width={664}
                height={755}
                priority
              />
              <span className="drawing-corner top-left" aria-hidden="true" />
              <span
                className="drawing-corner bottom-right"
                aria-hidden="true"
              />
            </div>
            <figcaption>
              <span>KNOWLEDGE & ENGINEERING</span>
              <span className="plate-square" aria-hidden="true" />
            </figcaption>
          </figure>
        </div>
        <div className="masthead-baseline container">
          <span>TEBOGWANA ENGINEERING SCHOOL OF SPECIALISATION</span>
          <span>EMBRACING OUR TOMORROW</span>
        </div>
      </section>

      <nav className="service-band" aria-label="School essentials">
        <div className="container service-grid">
          {[
            ["01", "Admissions", "Information for families", "/admissions"],
            ["02", "School calendar", "Dates & upcoming events", "/events"],
            ["03", "Resources", "Documents & downloads", "/resources"],
            ["04", "Staff portal", "Sign in to your workspace", "/login"],
          ].map(([number, label, detail, href]) => (
            <Link key={href} href={href}>
              <span className="service-number">{number}</span>
              <span>
                <strong>{label}</strong>
                <small>{detail}</small>
              </span>
              <ArrowUpRight size={19} strokeWidth={1.5} />
            </Link>
          ))}
        </div>
      </nav>

      <section
        className="container school-directory"
        id="school-directory"
        aria-labelledby="directory-title"
      >
        <div className="directory-intro">
          <p className="folio-label">01 / EXPLORE TEBOGWANA</p>
          <h2 id="directory-title">
            Know your <br />
            school.
          </h2>
          <p>Start with what matters to you.</p>
          <div className="directory-symbol" aria-hidden="true">
            <svg viewBox="0 0 180 150" fill="none">
              <path
                d="M10 133H170M24 133V70L90 27L156 70V133M39 133V78L90 45L141 78V133M65 133V92H115V133M90 10V145M10 70H170"
                stroke="currentColor"
                strokeWidth="1"
              />
              <path
                d="M65 133V92H115V133"
                stroke="currentColor"
                strokeWidth="3"
              />
              <circle
                cx="90"
                cy="27"
                r="5"
                fill="var(--accent)"
                stroke="currentColor"
              />
              <path d="M10 25V15H20M160 15H170V25" stroke="currentColor" />
            </svg>
            <span>A SCHOOL. A SHARED FUTURE.</span>
          </div>
        </div>
        <div className="directory-rows">
          {directory.map((item) => (
            <article className="directory-row" key={item.number}>
              <span className="directory-number">{item.number}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <div className="directory-links">
                  {item.links.map(([label, href]) => (
                    <Link key={href} href={href}>
                      {label}
                      <ArrowUpRight size={13} />
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        className="school-noticeboard"
        aria-labelledby="noticeboard-title"
      >
        <div className="container">
          <header className="noticeboard-heading">
            <div>
              <p className="folio-label">02 / KEEP IN TOUCH</p>
              <h2 id="noticeboard-title">The school noticeboard.</h2>
            </div>
            <span>NEWS. NOTICES. IMPORTANT DATES.</span>
          </header>
          <div className="noticeboard-grid">
            <div className="school-news">
              <div className="notice-column-heading">
                <h3>News & announcements</h3>
                <Link href="/news" aria-label="All school news">
                  <ArrowUpRight size={22} />
                </Link>
              </div>
              {news.records.length ? (
                news.records.map((item) => (
                  <Link
                    className="school-news-row"
                    key={item.id}
                    href={`/news/${item.id}`}
                  >
                    <span className="notice-meta">
                      {item.category || "SCHOOL UPDATE"} /{" "}
                      {dateZA(item.publication_date || item.created_at!)}
                    </span>
                    <h4>{item.title}</h4>
                    <ArrowRight size={18} />
                  </Link>
                ))
              ) : (
                <div className="notice-empty">
                  <span className="notice-rule" />
                  <h4>News from Tebogwana</h4>
                  <p>
                    {news.state === "error"
                      ? "School updates are temporarily unavailable. Please try again later."
                      : "School announcements will appear here when they are published."}
                  </p>
                </div>
              )}
              <Link className="notice-all" href="/news">
                Visit the noticeboard <ArrowRight size={17} />
              </Link>
            </div>
            <div className="school-dates">
              <div className="notice-column-heading">
                <h3>On the calendar</h3>
                <span className="calendar-mark" aria-hidden="true">
                  <span />
                  <span />
                </span>
              </div>
              {upcoming.length ? (
                upcoming.map((event) => (
                  <Link
                    key={event.id}
                    className="school-date-row"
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
                    <div>
                      <h4>{event.title}</h4>
                      {event.location && <p>{event.location}</p>}
                    </div>
                    <ArrowUpRight size={17} />
                  </Link>
                ))
              ) : (
                <div className="notice-empty">
                  <span className="notice-rule" />
                  <h4>School dates</h4>
                  <p>
                    {events.state === "error"
                      ? "The school calendar is temporarily unavailable. Please try again later."
                      : "Confirmed school events and important dates will be listed here."}
                  </p>
                </div>
              )}
              <Link className="notice-all" href="/events">
                Open the school calendar <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="admissions-desk">
        <div className="container admissions-desk-grid">
          <div>
            <p className="folio-label">YOUR NEXT STEP</p>
            <h2>Joining Tebogwana?</h2>
            <p>Find admissions information or get in touch with the school.</p>
          </div>
          <div className="admissions-desk-links">
            <Link href="/admissions">
              Admissions information <ArrowUpRight size={20} />
            </Link>
            <Link href="/contact">
              Contact our school <ArrowUpRight size={20} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
