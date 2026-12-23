import { redirect } from "next/navigation";
import { z } from "zod";
import { pageAccess } from "@/lib/access";
import { configured } from "@/lib/supabase/server";
import { Staffroom, type Channel, type Post } from "@/components/staffroom";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Staffroom",
  robots: { index: false, follow: false },
};
const pageSize = 40;

export default async function StaffroomPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string; before?: string }>;
}) {
  if (!configured()) return null;
  // pageAccess already limits this to staff roles; the table policies limit it
  // again, so a learner or parent sees nothing even if they reach the route.
  const { db, user, role } = await pageAccess();
  const asked = await searchParams;
  const before = z.iso
    .datetime({ offset: true })
    .safeParse(asked.before || "").data;

  const failed = (
    <>
      <h1>Staffroom</h1>
      <p role="alert" className="form-error">
        The staffroom did not load. Refresh the page to try again.
      </p>
    </>
  );
  const [rooms, unread] = await Promise.all([
    db
      .from("staff_channels")
      .select("id,name,description")
      .eq("archived", false)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(60),
    db.rpc("staff_unread"),
  ]);
  if (rooms.error || !rooms.data?.length) return failed;
  const waiting = (unread.data || {}) as Record<string, number>;
  const channels: Channel[] = rooms.data.map((room) => ({
    ...room,
    unread: waiting[room.id] || 0,
  }));
  const channel = asked.channel
    ? channels.find((room) => room.id === asked.channel)
    : channels[0];
  if (!channel) redirect("/portal/staffroom");

  let query = db
    .from("staff_posts")
    .select(
      "id,body,pinned,created_at,edited_at,author_id,file_name,file_type,file_size",
    )
    .eq("channel_id", channel.id);
  if (before) query = query.lt("created_at", before);
  const [posts, pins] = await Promise.all([
    query.order("created_at", { ascending: false }).limit(pageSize),
    db
      .from("staff_posts")
      .select("id,body,file_name,created_at,author_id")
      .eq("channel_id", channel.id)
      .eq("pinned", true)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  const ids = (posts.data || []).map((post) => post.id);
  // Only the threads on screen, newest first. Asking for the oldest few
  // hundred replies overall meant new ones stopped appearing once the room
  // had been busy for a while.
  const [replies, reactions] = ids.length
    ? await Promise.all([
        db
          .from("staff_replies")
          .select("id,post_id,body,created_at,edited_at,author_id")
          .in("post_id", ids)
          .order("created_at", { ascending: false })
          .limit(1000),
        db
          .from("staff_reactions")
          .select("post_id,user_id,kind")
          .in("post_id", ids)
          .limit(2000),
      ])
    : [
        { data: [], error: null },
        { data: [], error: null },
      ];
  if (posts.error || replies.error || reactions.error) return failed;

  // Names are resolved separately rather than through a view join, so a
  // deleted profile cannot blank out a whole thread.
  const authors = Array.from(
    new Set(
      [
        ...(posts.data || []),
        ...(replies.data || []),
        ...(pins.data || []),
      ].map((m) => m.author_id),
    ),
  );
  const people = authors.length
    ? await db.rpc("staff_names", { p_ids: authors })
    : { data: {} };
  const names = (people.data || {}) as Record<string, string>;
  const nameOf = (id: string) => names[id] || "A staff member";
  const whoFor = (id: string, kind: string) =>
    (reactions.data || [])
      .filter((r) => r.post_id === id && r.kind === kind)
      .map((r) => r.user_id as string);

  const threads: Post[] = (posts.data || [])
    .map((post) => ({
      ...post,
      author: nameOf(post.author_id),
      seen: whoFor(post.id, "seen"),
      likes: whoFor(post.id, "like"),
      replies: (replies.data || [])
        .filter((reply) => reply.post_id === post.id)
        .reverse()
        .map((reply) => ({ ...reply, author: nameOf(reply.author_id) })),
    }))
    .reverse();

  return (
    <>
      <h1>Staffroom</h1>
      <p className="admin-hint">
        Only staff can see this. Nothing here reaches the website, learners or
        parents.
      </p>
      <Staffroom
        channels={channels}
        channel={channel}
        posts={threads}
        pinned={(pins.data || []).map((pin) => ({
          ...pin,
          author: nameOf(pin.author_id),
        }))}
        past={Boolean(before)}
        me={user.id}
        admin={["super_admin", "school_admin"].includes(role)}
        older={threads.length === pageSize ? threads[0].created_at : null}
      />
    </>
  );
}
