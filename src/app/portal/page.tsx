import Link from "next/link";
import { portalAccess } from "@/lib/access";
import { MaterialUpload } from "@/components/material-upload";
export default async function Library({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { db, role } = await portalAccess();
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
    .select("id,title,description,grade,subject,term,kind,created_at")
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
      <h1>Learning library.</h1>
      <p>
        Notes, past papers, assignments, homework and timetables. Approved
        learners and parents can read materials for their assigned grade.
      </p>
      <form className="portal-toolbar">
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
        <button className="button button-navy">Filter materials</button>
      </form>
      {error ? (
        <p role="alert">
          The library could not be loaded. Ask the school to check its database
          setup.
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
              <a href={`/api/portal/materials/${item.id}`}>Download PDF</a>
            </article>
          ))}
        </div>
      ) : (
        <p role="status">No published materials match these filters yet.</p>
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
      {!["learner", "parent"].includes(role) && <MaterialUpload />}
      <p className="community-note">
        Public policies, admissions forms and general documents remain available
        in <Link href="/resources">Resources & downloads</Link>.
      </p>
    </>
  );
}
