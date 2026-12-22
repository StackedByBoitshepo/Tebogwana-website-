import { pageAccess } from "@/lib/access";
import { HomeView } from "@/components/home-view";
import { configured } from "@/lib/supabase/server";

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
  ] = await Promise.all([
    db.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    db
      .from("staff_posts")
      .select("id,body,pinned,created_at,author_id")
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
  ]);

  const authors = posts.data?.length
    ? await db.rpc("staff_names", {
        p_ids: posts.data.map((post) => post.author_id),
      })
    : { data: {} };
  const names = (authors.data || {}) as Record<string, string>;
  const author = (id: string) => names[id] || "A staff member";
  const failed = [drafts, enquiries, requests, live, events].some(
    (result) => result.error,
  );
  return (
    <HomeView
      role={role}
      name={profile.data?.display_name?.trim() || ""}
      drafts={drafts.count}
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
