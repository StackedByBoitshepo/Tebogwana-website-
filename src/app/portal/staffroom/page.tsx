import { pageAccess } from "@/lib/access";
import { configured } from "@/lib/supabase/server";
import { Staffroom, type Post } from "@/components/staffroom";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Staffroom",
  robots: { index: false, follow: false },
};

export default async function StaffroomPage() {
  if (!configured()) return null;
  // pageAccess already limits this to staff roles; the table policies limit it
  // again, so a learner or parent sees nothing even if they reach the route.
  const { db, user, role } = await pageAccess();

  const posts = await db
    .from("staff_posts")
    .select("id,body,pinned,created_at,author_id")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  // Only the threads on screen, newest first. Asking for the oldest few
  // hundred replies overall meant new ones stopped appearing once the room
  // had been busy for a while.
  const replies = posts.data?.length
    ? await db
        .from("staff_replies")
        .select("id,post_id,body,created_at,author_id")
        .in(
          "post_id",
          posts.data.map((post) => post.id),
        )
        .order("created_at", { ascending: false })
        .limit(1000)
    : { data: [], error: null };

  if (posts.error || replies.error)
    return (
      <>
        <h1>Staffroom</h1>
        <p role="alert" className="form-error">
          The staffroom did not load. Refresh the page to try again.
        </p>
      </>
    );

  // Names are resolved separately rather than through a view join, so a
  // deleted profile cannot blank out a whole thread.
  const ids = Array.from(
    new Set([
      ...(posts.data || []).map((p) => p.author_id),
      ...(replies.data || []).map((r) => r.author_id),
    ]),
  );
  const people = ids.length
    ? await db.from("profiles").select("id,display_name").in("id", ids)
    : { data: [], error: null };
  const nameOf = (id: string) =>
    people.data?.find((p) => p.id === id)?.display_name || "A staff member";

  const threads: Post[] = (posts.data || []).map((post) => ({
    ...post,
    author: nameOf(post.author_id),
    replies: (replies.data || [])
      .filter((reply) => reply.post_id === post.id)
      .reverse()
      .map((reply) => ({ ...reply, author: nameOf(reply.author_id) })),
  }));

  return (
    <>
      <h1>Staffroom</h1>
      <p className="admin-hint">
        Only staff can see this. Nothing here reaches the website, learners or
        parents.
      </p>
      <Staffroom
        posts={threads}
        me={user.id}
        canPin={["super_admin", "school_admin"].includes(role)}
      />
    </>
  );
}
