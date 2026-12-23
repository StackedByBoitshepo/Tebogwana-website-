import Link from "next/link";
import { portalAccess } from "@/lib/access";
import { MaterialForm } from "@/components/material-form";
import { MaterialActions } from "@/components/material-actions";
import { fileLabel } from "@/lib/files";
import { linkHost } from "@/lib/links";
import { fileSize } from "@/lib/portal-words";
import { isStaff } from "@/lib/portal-home";
export default async function Library({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { db, role, user } = await portalAccess();
  const filters = await searchParams;
  const page = Math.min(
    100000,
    Math.max(0, Number.parseInt(filters.page || "0", 10) || 0),
  );
  function pageLink(next: number) {
    const values = new URLSearchParams();
    for (const key of ["grade", "subject", "term"])
      if (filters[key]) values.set(key, filters[key]!.slice(0, 120));
    values.set("page", String(next));
    return `/portal?${values}`;
  }
  let query = db
    .from("teaching_materials")
    .select(
      "id,title,description,grade,subject,term,kind,created_at,owner_id,link_url,path,mime_type,size_bytes",
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(page * 24, page * 24 + 23);
  if (/^(8|9|10|11|12)$/.test(filters.grade || ""))
    query = query.eq("grade", Number(filters.grade));
  if (filters.subject)
    query = query.ilike(
      "subject",
      `%${filters.subject.slice(0, 120).replace(/[\\%_]/g, "\\$&")}%`,
    );
  if (/^[1-4]$/.test(filters.term || ""))
    query = query.eq("term", Number(filters.term));
  const { data, error } = await query;
  return (
    <>
      <h1>Learning library</h1>
      <p className="admin-hint">
        {isStaff(role)
          ? "Notes, past papers, homework, timetables and useful links. Learners and parents see only their own grade."
          : "Notes, past papers, assignments, homework and timetables for your grade."}
      </p>
      {filters.removed && (
        <p className="form-status" role="status">
          Removed. Nobody can open it any more.
        </p>
      )}
      <form className="portal-toolbar library-filter">
        <label>
          Grade
          <select name="grade" defaultValue={filters.grade || ""}>
            <option value="">All permitted grades</option>
            {[8, 9, 10, 11, 12].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <input
            name="subject"
            maxLength={120}
            defaultValue={filters.subject}
          />
        </label>
        <label>
          Term
          <select name="term" defaultValue={filters.term || ""}>
            <option value="">All terms</option>
            {[1, 2, 3, 4].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <button className="button button-navy">Show</button>
      </form>
      {error ? (
        <p role="alert">
          The library did not load. Refresh the page to try again.
        </p>
      ) : data?.length ? (
        <div className="learning-list">
          {data.map((item) => (
            <article className="learning-record" key={item.id}>
              <p>
                Grade {item.grade} · {item.subject} · Term {item.term}
              </p>
              <h2>{item.title}</h2>
              <p>{item.kind}</p>
              <p className="preserve-lines">{item.description}</p>
              <div className="learning-actions">
                {item.path && (
                  <a
                    className="button button-navy"
                    href={`/api/portal/materials/${item.id}`}
                  >
                    Download {fileLabel(item.mime_type)}
                    <span className="sr-only">: {item.title}</span>
                    {item.size_bytes && (
                      <small>{fileSize(item.size_bytes)}</small>
                    )}
                  </a>
                )}
                {item.link_url && (
                  <a
                    className={
                      item.path ? "button button-outline" : "button button-navy"
                    }
                    href={item.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open {linkHost(item.link_url)}
                    <span className="sr-only">: {item.title}</span>
                  </a>
                )}
                {isStaff(role) &&
                  (role !== "educator" || item.owner_id === user.id) && (
                    <MaterialActions item={item} />
                  )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p role="status">Nothing here yet for that grade, subject and term.</p>
      )}
      {!error && (
        <nav className="portal-toolbar" aria-label="Library pages">
          {page > 0 && (
            <Link href={pageLink(page - 1)}>Previous materials</Link>
          )}
          {data?.length === 24 && (
            <Link href={pageLink(page + 1)}>More materials</Link>
          )}
        </nav>
      )}
      {isStaff(role) && (
        <section className="community-note" id="upload">
          <h2>Share learning material</h2>
          <p>
            Only learners and parents in the grade you choose can open it. Leave
            out anything private about a learner.
          </p>
          <MaterialForm />
        </section>
      )}
      <p className="community-note">
        Public policies, admissions forms and general documents remain available
        in <Link href="/resources">Resources & downloads</Link>.
      </p>
    </>
  );
}
