import Link from "next/link";
import { pageAccess } from "@/lib/access";
import { dateZA } from "@/lib/catalog";
import { configured } from "@/lib/supabase/server";
export default async function Overview() {
  if (!configured()) return null;
  const { db, role } = await pageAccess();
  const cards = [
    {
      table: "announcements",
      label: "Published announcements",
      filter: "published",
    },
    { table: "events", label: "Upcoming school events", filter: "future" },
    {
      table: "user_roles",
      label: "Active educator accounts",
      filter: "educator",
    },
    {
      table: "school_projects",
      label: "Published projects",
      filter: "published",
    },
    {
      table: "contact_enquiries",
      label: "Pending enquiries",
      filter: "pending",
    },
  ];
  if (role === "educator")
    return (
      <>
        <h2>Welcome to your workspace.</h2>
        <p className="admin-hint">
          Update your biography and subjects, submit announcements for review,
          and upload restricted teaching resources.
        </p>
        <div className="stats-grid">
          {["educators", "announcements", "documents"].map((m) => (
            <Link className="stat" href={`/admin/${m}`} key={m}>
              <span>Open module</span>
              <h3 className="mt-4">
                {m === "educators"
                  ? "My educator profile"
                  : m === "announcements"
                    ? "Announcement drafts"
                    : "Teaching resources"}
              </h3>
            </Link>
          ))}
        </div>
      </>
    );
  const stats = await Promise.all(
    cards.map(async (c) => {
      if (c.filter === "educator") {
        const { data, error } = await db.rpc("active_educator_count");
        return { ...c, count: data, error };
      }
      let q = db.from(c.table).select("id", { count: "exact", head: true });
      if (c.filter === "published") q = q.eq("status", "published");
      if (c.filter === "future")
        q = q
          .eq("status", "published")
          .gte("starts_at", new Date().toISOString());
      if (c.filter === "pending") q = q.eq("status", "pending");
      const { count, error } = await q;
      return { ...c, count, error };
    }),
  );
  const { data: activity, error: activityError } = await db
    .from("audit_logs")
    .select("id,action,table_name,created_at")
    .order("created_at", { ascending: false })
    .limit(8);
  return (
    <>
      <div className="eyebrow dark">YOUR SCHOOL AT A GLANCE</div>
      <h2>Welcome to your workspace.</h2>
      <p className="admin-hint">
        Live information from the school database. Use the navigation to update
        and publish school content.
      </p>
      <div className="stats-grid">
        {stats.map((c) => (
          <Link
            key={c.table}
            className="stat"
            href={`/admin/${c.table === "user_roles" && role !== "super_admin" ? "educators" : c.table}`}
          >
            <span>{c.label}</span>
            <strong>{c.error ? "Unavailable" : (c.count ?? 0)}</strong>
            <span>Open module →</span>
          </Link>
        ))}
      </div>
      <h3>Recent administrative activity</h3>
      {activityError ? (
        <p className="form-error">Activity could not be loaded.</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Module</th>
                <th>Time (SAST)</th>
              </tr>
            </thead>
            <tbody>
              {activity?.length ? (
                activity.map((a) => (
                  <tr key={a.id}>
                    <td>{a.action}</td>
                    <td>{a.table_name.replaceAll("_", " ")}</td>
                    <td>{dateZA(a.created_at, true)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3}>No activity has been recorded.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
