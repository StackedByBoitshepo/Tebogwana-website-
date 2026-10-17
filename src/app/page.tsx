import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Cog,
  CircuitBoard,
  CalendarDays,
  Download,
  GraduationCap,
  Lightbulb,
  Compass,
  MoveUpRight,
} from "lucide-react";
import { dateZA } from "@/lib/catalog";
import { getPublic, settings, upcomingEvents } from "@/lib/content";
export const dynamic = "force-dynamic";
export default async function Home() {
  const [home, news, events] = await Promise.all([
    settings("homepage"),
    getPublic("announcements", 3),
    upcomingEvents(3),
  ]);
  const upcoming = events.records
    .filter((e) => Date.parse(e.ends_at || e.starts_at || "") >= Date.now())
    .slice(0, 3);
  return (
    <main id="main-content">
      <section className="hero">
        <div className="hero-grid container">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="small-line" />
              TEBOGWANA ENGINEERING SCHOOL OF SPECIALISATION
            </div>
            <h1>
              {typeof home.heading === "string" ? (
                home.heading
              ) : (
                <>
                  Engineering
                  <br />
                  tomorrow’s
                  <br />
                  <em>innovators.</em>
                </>
              )}
            </h1>
            <p>
              {typeof home.introduction === "string"
                ? home.introduction
                : "A place for curious minds and ambitious ideas. Discover a school with engineering at the heart of its identity."}
            </p>
            <div className="hero-actions">
              <Link className="button button-cyan" href="/about">
                Discover our school <ArrowUpRight size={18} />
              </Link>
              <Link className="text-link light" href="/engineering">
                Explore engineering <ArrowRight size={17} />
              </Link>
            </div>
            <div className="hero-footnote">
              <span className="status-dot" />
              KNOWLEDGE. CURIOSITY. POSSIBILITY.
            </div>
          </div>
          <div className="crest-stage">
            <div className="stage-top">
              <span>OUR IDENTITY</span>
              <span>01 / TESS</span>
            </div>
            <Image
              className="hero-crest"
              src="/school-crest.jpeg"
              alt="Official Tebogwana crest: an open book and engineering gears, with the motto Embracing our tomorrow"
              width={1386}
              height={1600}
              priority
              sizes="(max-width: 800px) 90vw, 42vw"
            />
            <div className="stage-caption">
              <span>
                Rooted in learning.
                <br />
                <strong>Looking to the future.</strong>
              </span>
              <MoveUpRight size={27} />
            </div>
          </div>
        </div>
      </section>
      <div className="quicklinks">
        <div className="container quicklink-grid">
          {[
            {
              label: "Admissions",
              sub: "Begin your journey",
              href: "/admissions",
              icon: GraduationCap,
            },
            {
              label: "School calendar",
              sub: "Plan ahead",
              href: "/events",
              icon: CalendarDays,
            },
            {
              label: "Resources",
              sub: "Find what you need",
              href: "/resources",
              icon: Download,
            },
            {
              label: "Staff portal",
              sub: "Your school workspace",
              href: "/login",
              icon: BookOpen,
            },
          ].map((item) => (
            <Link href={item.href} key={item.href}>
              <item.icon size={23} strokeWidth={1.5} />
              <span>
                <strong>{item.label}</strong>
                <small>{item.sub}</small>
              </span>
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </div>
      </div>
      <section className="section container welcome-grid">
        <div>
          <div className="eyebrow dark">WELCOME TO TEBOGWANA</div>
          <h2>
            A foundation in learning.
            <br />
            <span className="muted">A future in possibility.</span>
          </h2>
        </div>
        <div className="welcome-copy">
          <p>
            At Tebogwana Engineering School of Specialisation, our name reflects
            a connection between education and engineering. Our motto captures
            the spirit of that journey:{" "}
            <strong>“Embracing our tomorrow.”</strong>
          </p>
          <p>
            Explore our school, discover our engineering identity and stay
            connected with our community.
          </p>
          <Link className="text-link" href="/about">
            Get to know our school <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <section className="learning-section">
        <div className="container section">
          <div className="section-heading">
            <div>
              <div className="eyebrow dark">LEARNING WITH PURPOSE</div>
              <h2>
                Curiosity is just
                <br />
                the beginning.
              </h2>
            </div>
            <p>
              Explore the school’s academic information
              <br />
              and its engineering specialisation.
            </p>
          </div>
          <div className="learning-grid">
            {[
              {
                n: "01",
                title: "Academic learning",
                text: "Explore departments, curriculum information and resources for learning.",
                href: "/departments",
                icon: BookOpen,
              },
              {
                n: "02",
                title: "Engineering thinking",
                text: "Discover the specialisation at the centre of our school’s identity.",
                href: "/engineering",
                icon: Cog,
              },
              {
                n: "03",
                title: "Ideas & innovation",
                text: "Follow school-published projects, scientific ideas and creative exploration.",
                href: "/projects",
                icon: CircuitBoard,
              },
            ].map((item) => (
              <Link className="learning-card" href={item.href} key={item.n}>
                <div className="card-top">
                  <span>{item.n}</span>
                  <item.icon size={36} strokeWidth={1.2} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <span className="card-link">
                  Explore <ArrowUpRight size={19} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="innovation-band">
        <div className="container innovation-grid">
          <div className="engineering-drawing" aria-hidden="true">
            <Cog className="drawing-cog" strokeWidth={0.65} />
            <div className="drawing-axis axis-x" />
            <div className="drawing-axis axis-y" />
            <span className="drawing-label">THE NEXT IDEA STARTS HERE</span>
          </div>
          <div>
            <div className="eyebrow">ENGINEERING & INNOVATION</div>
            <h2>
              Think it.
              <br />
              Explore it.
              <br />
              <em>Make it possible.</em>
            </h2>
            <p>
              Discover the ideas taking shape in our school’s published
              engineering and innovation projects.
            </p>
            <Link className="button button-cyan" href="/projects">
              Explore the project showcase <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </section>
      <section className="section container updates-grid">
        <div>
          <div className="section-heading compact">
            <div>
              <div className="eyebrow dark">FROM OUR SCHOOL</div>
              <h2>News & notices</h2>
            </div>
            <Link href="/news" className="text-link">
              All updates <ArrowUpRight size={17} />
            </Link>
          </div>
          {news.records.length ? (
            news.records.map((n) => (
              <Link className="news-row" key={n.id} href={`/news/${n.id}`}>
                <span className="tag">{n.category || "School update"}</span>
                <h3>{n.title}</h3>
                <div className="flex justify-between">
                  <small>{dateZA(n.publication_date || n.created_at!)}</small>
                  <ArrowRight size={18} />
                </div>
              </Link>
            ))
          ) : (
            <div className="editorial-empty">
              <BookOpen size={26} strokeWidth={1.2} />
              <h3>A place for the latest updates.</h3>
              <p>
                {news.state === "error"
                  ? "School updates are temporarily unavailable. Please try again later."
                  : "School announcements will appear here once published."}
              </p>
              <Link className="text-link" href="/news">
                Visit the noticeboard <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>
        <div className="events-panel">
          <div className="section-heading compact">
            <div>
              <div className="eyebrow dark">WHAT’S AHEAD</div>
              <h2>School calendar</h2>
            </div>
            <CalendarDays size={25} strokeWidth={1.4} />
          </div>
          {upcoming.length ? (
            upcoming.map((e) => (
              <Link key={e.id} className="event-row" href={`/events/${e.id}`}>
                <div className="date-tile">
                  <strong>
                    {new Intl.DateTimeFormat("en-ZA", {
                      day: "2-digit",
                      timeZone: "Africa/Johannesburg",
                    }).format(new Date(e.starts_at!))}
                  </strong>
                  <span>
                    {new Intl.DateTimeFormat("en-ZA", {
                      month: "short",
                      timeZone: "Africa/Johannesburg",
                    }).format(new Date(e.starts_at!))}
                  </span>
                </div>
                <div>
                  <h3>{e.title}</h3>
                  <small>{e.location}</small>
                </div>
              </Link>
            ))
          ) : (
            <div className="calendar-empty">
              <CalendarDays size={30} strokeWidth={1.2} />
              <p>
                {events.state === "error"
                  ? "The calendar is temporarily unavailable."
                  : "New dates. New possibilities."}
              </p>
              <small>Confirmed events will be listed here.</small>
            </div>
          )}
          <Link className="text-link" href="/events">
            View the school calendar <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <section className="community-strip">
        <div className="container flex items-center justify-between gap-8">
          <div>
            <div className="eyebrow dark">THE NEXT CHAPTER</div>
            <h2>Get to know Tebogwana.</h2>
            <p>Find admissions information and connect with our school.</p>
          </div>
          <Link className="button button-navy" href="/admissions">
            Explore admissions <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <section className="container bottom-links">
        <Link href="/achievements">
          <Lightbulb size={23} />
          <span>School achievements</span>
          <ArrowUpRight size={18} />
        </Link>
        <Link href="/gallery">
          <Compass size={23} />
          <span>Life at Tebogwana</span>
          <ArrowUpRight size={18} />
        </Link>
        <Link href="/contact">
          <GraduationCap size={23} />
          <span>Connect with our school</span>
          <ArrowUpRight size={18} />
        </Link>
      </section>
    </main>
  );
}
