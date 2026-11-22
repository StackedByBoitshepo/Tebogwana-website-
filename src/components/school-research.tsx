import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import {
  admissionWindows,
  dateWindowStatus,
  learningResources,
  matricResults,
  researchedStories,
  researchSources,
  schoolStories,
  schoolTerms2027,
} from "@/lib/school-research";

export function SourceLinks({
  sources,
}: {
  sources: readonly { title: string; url: string }[];
}) {
  return (
    <div className="research-sources">
      <span>Source</span>
      {sources.map((source) => (
        <a
          key={source.url}
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {source.title} ↗
        </a>
      ))}
    </div>
  );
}
export function MatricResults({ compact = false }: { compact?: boolean }) {
  return (
    <section
      className={`matric-results ${compact ? "matric-compact" : ""}`}
      aria-labelledby="matric-results-title"
    >
      <div>
        <p className="section-kicker">2025 NATIONAL SENIOR CERTIFICATE</p>
        <h2 id="matric-results-title">
          <span>
            99.1<small>%</small>
          </span>
          <br />A result to build on.
        </h2>
        <p>233 of 235 candidates achieved in the 2025 NSC examinations.</p>
      </div>
      <div>
        {compact ? (
          <Link className="editorial-link" href="/achievements">
            View the published results <ArrowUpRight size={19} />
          </Link>
        ) : (
          <div className="research-table-wrap">
            <table className="research-table">
              <caption>DBE results · Tebogwana, EMIS 700912064</caption>
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  <th scope="col">Wrote</th>
                  <th scope="col">Achieved</th>
                  <th scope="col">Rate</th>
                </tr>
              </thead>
              <tbody>
                {matricResults.map((row) => (
                  <tr key={row.year}>
                    <th scope="row">{row.year}</th>
                    <td>{row.wrote}</td>
                    <td>{row.achieved}</td>
                    <td>{row.percentage.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <SourceLinks sources={[researchSources.results]} />
        {!compact && (
          <p className="caption">
            Figures are reproduced as published. Each year represents a
            different cohort.
          </p>
        )}
      </div>
    </section>
  );
}
export function ResearchStories({
  slug = "news",
  query = "",
  compact = false,
}: {
  slug?: string;
  query?: string;
  compact?: boolean;
}) {
  const stories = researchedStories(slug, query);
  return (
    <section
      className={`research-stories ${compact ? "research-stories-compact" : ""}`}
      aria-label="Publicly documented school updates"
    >
      {!compact && (
        <>
          <p className="section-kicker">PUBLIC REPORTS & SCHOOL SHOWCASES</p>
          <h2>
            {slug === "projects"
              ? "Engineering in practice."
              : "Worth knowing."}
          </h2>
          <form className="research-search" action={`/${slug}`} role="search">
            <label>
              Search these reports
              <input
                name="q"
                type="search"
                defaultValue={query}
                maxLength={200}
              />
            </label>
            <button className="button button-outline">Search</button>
          </form>
        </>
      )}
      <div className="research-story-list">
        {stories.map((story) => (
          <article key={story.id}>
            <p className="dispatch-meta">
              {story.category} / {story.dateLabel}
            </p>
            <h3>
              <Link href={`/${slug}/${story.id}`}>{story.title}</Link>
            </h3>
            <p>{story.summary}</p>
            <Link className="editorial-link" href={`/${slug}/${story.id}`}>
              Read the report <ArrowUpRight size={17} />
            </Link>
          </article>
        ))}
      </div>
      {!stories.length && (
        <p>No public reports match this search. Try a different keyword.</p>
      )}
    </section>
  );
}
export function ResearchArticle({
  story,
}: {
  story: (typeof schoolStories)[number];
}) {
  return (
    <>
      <p className="eyebrow dark">
        {story.category} / {story.dateLabel}
      </p>
      <h1>{story.title}</h1>
      {story.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {story.id === "2025-nsc-results" && <MatricResults />}
      <SourceLinks sources={story.sources} />
    </>
  );
}
export function PublishedAdmissions() {
  return (
    <section className="researched-section">
      <p className="section-kicker">2027 ADMISSIONS / PUBLISHED GUIDANCE</p>
      <h2>Know the dates. Follow your application.</h2>
      <p>
        Gauteng’s main application window has passed. Use the official portal to
        check placement and the arrangements below. Availability and
        specialisation assessments must be confirmed with the school.
      </p>
      <div className="admission-date-list">
        {admissionWindows.map((window) => (
          <article key={window.title}>
            <h3>{window.title}</h3>
            <p>{window.label}</p>
            <span className="tag">
              {dateWindowStatus(window.start, window.end)}
            </span>
          </article>
        ))}
      </div>
      <p>
        <a
          className="button button-navy"
          href="https://www.gdeadmissions.gov.za/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open GDE admissions <ArrowUpRight size={18} />
        </a>
      </p>
      <p>
        GDE lists <a href="mailto:plmodise@gmail.com">plmodise@gmail.com</a> and{" "}
        <a href="tel:+27128820851">012 882 0851</a> for Tebogwana’s
        specialisation admissions enquiries. Check the next assessment dates
        directly; the published 2026 assessment dates are past.
      </p>
      <SourceLinks
        sources={[researchSources.admissions, researchSources.sos]}
      />
    </section>
  );
}
export function PublishedTermDates() {
  return (
    <section className="researched-section">
      <p className="section-kicker">PUBLIC-SCHOOL CALENDAR</p>
      <h2>Plan ahead for 2027.</h2>
      <div className="term-grid">
        {schoolTerms2027.map((term) => (
          <article key={term.term}>
            <span>TERM 0{term.term}</span>
            <h3>{term.label}</h3>
            <p>2027 · learner term dates</p>
          </article>
        ))}
      </div>
      <p className="caption">
        National public-school dates. School activities, assessment timetables
        and staff administration days are confirmed separately.
      </p>
      <p>
        <Link href="/events?view=calendar">
          Open the school event calendar ↗
        </Link>
      </p>
      <SourceLinks
        sources={[researchSources.calendar2027, researchSources.calendar2026]}
      />
    </section>
  );
}
export function OfficialLearningResources() {
  return (
    <section className="researched-section">
      <p className="section-kicker">OPEN LEARNING RESOURCES</p>
      <h2>Put good resources within reach.</h2>
      <p>
        Public materials from official providers. Teaching notes and homework
        issued by Tebogwana stay in the{" "}
        <Link href="/portal">private learning library</Link>.
      </p>
      <div className="official-resource-list">
        {learningResources.map((resource) => (
          <article key={resource.title}>
            <FileText size={22} aria-hidden="true" />
            <div>
              <p className="section-kicker">{resource.kind}</p>
              <h3>
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {resource.title} ↗
                </a>
              </h3>
              <p>{resource.description}</p>
              <small>
                {new URL(resource.url).hostname.replace(/^www\./, "")}
              </small>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
export const researchedPageSlugs = [
  "about",
  "history",
  "achievements",
  "engineering",
  "innovation",
  "curriculum",
  "departments",
  "resources",
  "events",
  "admissions",
  "contact",
  "news",
  "projects",
  "gallery",
];
export function SchoolResearch({
  slug,
  query = "",
}: {
  slug: string;
  query?: string;
}) {
  if (slug === "news" || slug === "projects")
    return <ResearchStories slug={slug} query={query} />;
  if (slug === "achievements") return <MatricResults />;
  if (slug === "admissions") return <PublishedAdmissions />;
  if (slug === "events") return <PublishedTermDates />;
  if (slug === "resources") return <OfficialLearningResources />;
  if (slug === "about")
    return (
      <section className="researched-section prose">
        <p className="section-kicker">GA-RANKUWA / TSHWANE WEST</p>
        <h2>Engineering with an automotive focus.</h2>
        <p>
          Tebogwana Engineering School of Specialisation is based in Ga-Rankuwa
          Unit 7 and is listed in Gauteng’s Schools of Specialisation programme.
          Its automotive focus gives the school a distinctive engineering
          identity.
        </p>
        <p>
          The DBE records the school in Tshwane West under EMIS number
          700912064. Explore its published examination results and engineering
          showcase.
        </p>
        <div className="portal-toolbar">
          <Link href="/achievements">Matric results ↗</Link>
          <Link href="/projects">Engineering projects ↗</Link>
        </div>
        <SourceLinks sources={[researchSources.sos, researchSources.results]} />
      </section>
    );
  if (slug === "history")
    return (
      <section className="researched-section prose">
        <p className="section-kicker">A DOCUMENTED RECORD</p>
        <h2>Milestones from public records.</h2>
        <ol className="school-timeline">
          <li>
            <strong>2018 · Tebogwana Secondary School</strong>
            <p>
              The school appears in Gauteng’s feeder-zone gazette under Tshwane
              West. The document records its name and education district at that
              time.
            </p>
            <SourceLinks sources={[researchSources.history]} />
          </li>
          <li>
            <strong>2024 · Engineering on show</strong>
            <p>
              GDE featured Tebogwana’s solar-powered smart ambulance at
              SOSFest2024.
            </p>
            <SourceLinks sources={[researchSources.ambulance]} />
          </li>
          <li>
            <strong>2025 · NSC achievement</strong>
            <p>
              The official school performance report records an achievement rate
              of 99.1%.
            </p>
            <SourceLinks sources={[researchSources.results]} />
          </li>
        </ol>
      </section>
    );
  if (slug === "engineering" || slug === "innovation")
    return <ResearchStories slug="projects" />;
  if (slug === "curriculum" || slug === "departments")
    return (
      <section className="researched-section prose">
        <p className="section-kicker">NATIONAL CURRICULUM RESOURCES</p>
        <h2>From a drawing to a working idea.</h2>
        <p>
          Explore the DBE’s curriculum documents for Mathematics, Physical
          Sciences, Engineering Graphics and Design, and technical subjects.
          Confirm Tebogwana’s current subject combinations and grade
          requirements with the school.
        </p>
        <p>
          <a
            href={learningResources[5].url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Browse FET subject documents ↗
          </a>
        </p>
        <Link href="/resources">Find study guides and past papers ↗</Link>
      </section>
    );
  if (slug === "contact")
    return (
      <section className="researched-section">
        <h2>Specialisation admissions enquiries</h2>
        <p>
          The GDE admissions directory lists{" "}
          <a href="mailto:plmodise@gmail.com">plmodise@gmail.com</a> and{" "}
          <a href="tel:+27128820851">012 882 0851</a> for Tebogwana. The map
          listing above provides the general listed number and location.
        </p>
        <SourceLinks sources={[researchSources.sos]} />
      </section>
    );
  return null;
}
