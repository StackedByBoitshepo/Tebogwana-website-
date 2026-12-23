import { pageAccess } from "@/lib/access";
import { HomeView } from "@/components/home-view";
import { configured } from "@/lib/supabase/server";
import { todayZA } from "@/lib/opportunities";
import type { Task } from "@/lib/tasks";

export default async function Overview() {
  if (!configured()) return null;
  const { db, role, user } = await pageAccess();
  const admin = role !== "educator";
  const owner = role === "super_admin";
  const count = (table: string) =>
    db.from(table).select("id", { count: "exact", head: true });
  const none = Promise.resolve({ count: null, error: null });

  const [
    profile,
    posts,
    drafts,
    enquiries,
    requests,
    live,
    events,
    activity,
    owners,
    chances,
    papers,
    tasks,
    unread,
  ] = await Promise.all([
    db.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    db
      .from("staff_posts")
      .select("id,body,file_name,created_at,author_id")
      .order("created_at", { ascending: false })
      .limit(3),
    admin ? count("announcements").eq("status", "draft") : none,
    admin ? count("contact_enquiries").eq("status", "pending") : none,
    owner ? count("registration_requests").eq("status", "Pending") : none,
    admin ? count("announcements").eq("status", "published") : none,
    admin
      ? count("events")
          .eq("status", "published")
          .gte("starts_at", new Date().toISOString())
      : none,
    admin
      ? db
          .from("audit_logs")
          .select("id,action,table_name,created_at")
          .order("created_at", { ascending: false })
          .limit(6)
      : Promise.resolve({ data: [], error: null }),
    owner
      ? db
          .from("user_roles")
          .select("id", { count: "exact", head: true })
          .eq("role", "super_admin")
      : none,
    admin ? count("opportunities").eq("status", "draft") : none,
    admin ? count("documents").eq("status", "draft") : none,
    db
      .from("staff_tasks")
      .select("id,title,notes,status,priority,due_on,assignee_id,author_id")
      .eq("assignee_id", user.id)
      .neq("status", "done")
      .order("due_on", { ascending: true, nullsFirst: false })
      .limit(5),
    db.rpc("staff_unread"),
  ]);

  const authors = posts.data?.length
    ? await db.rpc("staff_names", {
        p_ids: posts.data.map((post) => post.author_id),
      })
    : { data: {} };
  const names = (authors.data || {}) as Record<string, string>;
  const author = (id: string) => names[id] || "A staff member";
  const failed = [
    drafts,
    enquiries,
    requests,
    live,
    events,
    chances,
    papers,
  ].some((result) => result.error);
  const waiting = Object.values((unread.data || {}) as Record<string, number>);
  return (
    <HomeView
      role={role}
      name={profile.data?.display_name?.trim() || ""}
      drafts={drafts.count}
      chances={chances.count}
      papers={papers.count}
      tasks={tasks.error ? null : (tasks.data as Task[])}
      today={todayZA()}
      unread={waiting.reduce((sum, n) => sum + n, 0)}
      enquiries={enquiries.count}
      requests={requests.count}
      live={live.count}
      events={events.count}
      failed={failed}
      onlyOwner={owners.count === 1}
      posts={
        posts.error
          ? null
          : (posts.data || []).map((post) => ({
              ...post,
              author: author(post.author_id),
            }))
      }
      activity={activity.data || []}
    />
  );
}
