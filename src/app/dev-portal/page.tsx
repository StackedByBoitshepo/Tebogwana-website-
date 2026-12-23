import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portal-shell";
import { AccessManagement } from "@/components/access-management";
import { HomeView } from "@/components/home-view";
import { SampleTable } from "./sample-table";
import { Staffroom, type Post } from "@/components/staffroom";

// Development only. `next build` sets NODE_ENV to production, so this route
// cannot render on Vercel: it 404s there exactly as if the file did not exist.
// It carries no real data and reaches no database, which is the point: it is
// for judging the layout without a session, not for testing behaviour.
export const metadata = {
  title: "Workspace preview (development)",
  robots: { index: false, follow: false },
};

const hour = 3600_000;
const posts: Post[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    body: "Reminder: Term 1 starts 13 January. Please have your subject outlines in by the Friday before so we can print the learner packs over the weekend.",
    pinned: true,
    file_name: null,
    file_type: null,
    file_size: null,
    seen: ["b"],
    likes: [],
    created_at: new Date(Date.now() - 2 * hour).toISOString(),
    author_id: "a",
    author: "Sample Principal",
    edited_at: null,
    replies: [
      {
        id: "r1",
        body: "Mine is done. Where should I drop the file?",
        created_at: new Date(Date.now() - 1.5 * hour).toISOString(),
        author_id: "b",
        author: "Sample Teacher",
        edited_at: null,
      },
      {
        id: "r2",
        body: "Upload it under Documents, category Curriculum. I will collate on Friday.",
        created_at: new Date(Date.now() - hour).toISOString(),
        author_id: "a",
        author: "Sample Principal",
        edited_at: null,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    body: "Staff meeting moved to Thursday 14:30 in the EGD room. Agenda: matric results review, workshop safety audit, Grade 9 subject choice evening.",
    pinned: false,
    file_name: null,
    file_type: null,
    file_size: null,
    seen: ["b"],
    likes: [],
    created_at: new Date(Date.now() - 26 * hour).toISOString(),
    author_id: "b",
    author: "Sample Teacher",
    edited_at: null,
    replies: [],
  },
];

const room = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "General",
  description: "Anything for all staff",
  unread: 0,
};
const ago = (hours: number) =>
  new Date(Date.now() - hours * hour).toISOString();

export default async function DevPortalPreview({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; role?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "home", role = "super_admin" } = await searchParams;
  return (
    <PortalShell role={role} email="preview@tebogwana.school" name="Preview">
      <p className="dev-banner">
        Development preview with sample data. Nothing here is saved.
      </p>
      {view === "staffroom" ? (
        <>
          <h1>Staffroom</h1>
          <Staffroom
            channels={[room]}
            channel={room}
            posts={posts}
            pinned={posts.filter((post) => post.pinned)}
            me="a"
            admin={role !== "educator"}
            older={null}
            past={false}
          />
        </>
      ) : view === "access" ? (
        <>
          <h1>Invite &amp; approve</h1>
          <AccessManagement
            requests={[
              {
                id: "q1",
                email: "parent@example.invalid",
                status: "Pending",
                requested_role: "parent",
                grade: 9,
              },
            ]}
            members={[{ user_id: "a" }]}
            profiles={[
              { id: "a", display_name: "Sample Teacher" },
              { id: "b", display_name: "Sample Principal" },
            ]}
            invitations={[
              {
                id: "i1",
                email: "teacher@example.invalid",
                display_name: "Sample Teacher",
                role: "educator",
                sent_at: ago(0.1),
                accepted_at: null,
              },
              {
                id: "i2",
                email: "principal@example.invalid",
                display_name: "Sample Principal",
                role: "school_admin",
                sent_at: ago(90),
                accepted_at: ago(89),
              },
            ]}
          />
        </>
      ) : view === "table" ? (
        <SampleTable role={role} />
      ) : (
        <HomeView
          role={role}
          name="Preview"
          drafts={2}
          enquiries={1}
          requests={0}
          live={12}
          events={4}
          failed={false}
          posts={posts.map((post) => ({ ...post }))}
          activity={[
            {
              id: 1,
              action: "UPDATE",
              table_name: "announcements",
              created_at: ago(3),
            },
            {
              id: 2,
              action: "INSERT",
              table_name: "events",
              created_at: ago(5),
            },
          ]}
        />
      )}
    </PortalShell>
  );
}
