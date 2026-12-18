import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { Staffroom, type Post } from "@/components/staffroom";

// Development only. `next build` sets NODE_ENV to production, so this route
// cannot render on Vercel: it 404s there exactly as if the file did not exist.
// It carries no real data and reaches no database, which is the point: it is
// for judging the layout without a session, not for testing behaviour.
export const metadata = {
  title: "Workspace preview (development)",
  robots: { index: false, follow: false },
};

const cards = [
  { key: "announcements", label: "Published announcements", count: 12 },
  { key: "events", label: "Upcoming school events", count: 4 },
  { key: "educators", label: "Active educator accounts", count: 23 },
  { key: "school_projects", label: "Published projects", count: 7 },
  { key: "contact_enquiries", label: "Pending enquiries", count: 2 },
];

const activity = [
  ["UPDATE", "announcements", "18 December 2026, 09:14"],
  ["INSERT", "events", "18 December 2026, 08:51"],
  ["UPDATE", "website settings", "17 December 2026, 16:30"],
  ["INSERT", "gallery items", "17 December 2026, 14:02"],
  ["DELETE", "documents", "17 December 2026, 11:47"],
];

const hour = 3600_000;
const posts: Post[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    body: "Reminder: Term 1 starts 13 January. Please have your subject outlines in by the Friday before so we can print the learner packs over the weekend.",
    pinned: true,
    created_at: new Date(Date.now() - 2 * hour).toISOString(),
    author_id: "a",
    author: "Pretty Modise",
    replies: [
      {
        id: "r1",
        body: "Mine is done. Where should I drop the file?",
        created_at: new Date(Date.now() - 1.5 * hour).toISOString(),
        author_id: "b",
        author: "Desmond Nchabeleng",
      },
      {
        id: "r2",
        body: "Upload it under Documents, category Curriculum. I will collate on Friday.",
        created_at: new Date(Date.now() - hour).toISOString(),
        author_id: "a",
        author: "Pretty Modise",
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    body: "Staff meeting moved to Thursday 14:30 in the EGD room. Agenda: matric results review, workshop safety audit, Grade 9 subject choice evening.",
    pinned: false,
    created_at: new Date(Date.now() - 26 * hour).toISOString(),
    author_id: "b",
    author: "Desmond Nchabeleng",
    replies: [],
  },
];

export default function DevPortalPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <PortalShell role="super_admin" email="preview@tebogwana.school">
      <p className="dev-banner">
        Development preview. Sample data, no database, no session. Posting and
        the sidebar links will not work here.
      </p>

      <div className="eyebrow dark">YOUR SCHOOL AT A GLANCE</div>
      <h2>Welcome to your workspace.</h2>
      <p className="admin-hint">
        Live information from the school database. Use the navigation to update
        and publish school content.
      </p>
      <div className="stats-grid">
        {cards.map((card) => (
          <span className="stat" key={card.key}>
            <span>{card.label}</span>
            <strong>{card.count}</strong>
            <span>Open module →</span>
          </span>
        ))}
      </div>

      <h3>Recent administrative activity</h3>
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
            {activity.map(([action, module, time]) => (
              <tr key={time}>
                <td>{action}</td>
                <td>{module}</td>
                <td>{time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="dev-divider">Staffroom</h3>
      <Staffroom posts={posts} me="a" canPin />
    </PortalShell>
  );
}
