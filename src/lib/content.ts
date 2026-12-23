import "server-only";
import { cache } from "react";
import { publicClient } from "./supabase/server";
import { publicCollections, type BrowseFilters } from "./browse";
import { currentMonth } from "./calendar";
export type PublicRecord = {
  id: string;
  title: string;
  body?: string;
  slug?: string;
  category?: string;
  starts_at?: string;
  ends_at?: string;
  location?: string;
  publication_date?: string;
  created_at?: string;
  position?: string;
  subjects?: string;
  official_email?: string;
  media_id?: string;
  media_mime_type?: string;
  development_status?: string;
  video_url?: string;
  consent_confirmed?: boolean;
  provider?: string;
  audience?: string;
  link_url?: string | null;
  opens_on?: string | null;
  closes_on?: string | null;
};
export type BrowseResult = {
  records: PublicRecord[];
  total: number;
  page: number;
  pageSize: number;
  categories: string[];
  state: "ready" | "setup" | "error";
};
export async function browsePublic(
  collection: string,
  filters: BrowseFilters,
): Promise<BrowseResult> {
  const empty: BrowseResult = {
    records: [],
    total: 0,
    page: 1,
    pageSize: filters.view === "calendar" ? 100 : 12,
    categories: [],
    state: "setup",
  };
  if (
    !publicCollections.includes(
      collection as (typeof publicCollections)[number],
    )
  )
    return { ...empty, state: "error" };
  const db = publicClient();
  if (!db) return empty;
  const { data, error } = await db.rpc("browse_content", {
    p_collection: collection,
    p_query: filters.q,
    p_category: filters.category,
    p_page: filters.page,
    p_month:
      collection === "events" && filters.view === "calendar"
        ? filters.month || currentMonth()
        : null,
  });
  if (error) {
    console.error("Public browsing unavailable:", collection, error.code);
    return { ...empty, state: "error" };
  }
  return { ...data, state: "ready" };
}
export async function getPublic(
  collection: string,
  limit = 100,
  slug?: string,
): Promise<{ records: PublicRecord[]; state: "ready" | "setup" | "error" }> {
  const db = publicClient();
  if (!db) return { records: [], state: "setup" };
  const allowed = [
    "content_pages",
    "announcements",
    "events",
    "educators",
    "departments",
    "school_projects",
    "gallery_items",
    "documents",
    "opportunities",
  ];
  if (!allowed.includes(collection)) return { records: [], state: "error" };
  let query = db.from(`public_${collection}`).select("*");
  if (slug) query = query.eq("slug", slug);
  const { data, error } = await query
    .order(collection === "events" ? "starts_at" : "created_at", {
      ascending: collection === "events",
    })
    .limit(limit);
  if (error) {
    console.error("Public content unavailable:", collection, error.code);
    return { records: [], state: "error" };
  }
  return { records: (data || []) as PublicRecord[], state: "ready" };
}
// The footer and the page often want the same setting. Ask once per request.
export const settings = cache(async function settings(
  key: string,
): Promise<Record<string, unknown>> {
  const db = publicClient();
  if (!db) return {};
  const { data } = await db
    .from("public_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  return data?.value && typeof data.value === "object" ? data.value : {};
});
// The newest announcement, for the blue icon at the top of every page.
export const latestNotice = cache(async function latestNotice() {
  const { records } = await getPublic("announcements", 1);
  const [notice] = records;
  if (!notice) return null;
  const at = Date.parse(notice.publication_date || notice.created_at || "");
  return {
    id: notice.id,
    title: notice.title,
    fresh: Date.now() - at < 14 * 864e5,
  };
});
export async function upcomingEvents(
  limit = 3,
): Promise<{ records: PublicRecord[]; state: "ready" | "setup" | "error" }> {
  const db = publicClient();
  if (!db) return { records: [], state: "setup" };
  const now = new Date().toISOString();
  const { data, error } = await db
    .from("public_events")
    .select("*")
    .or(`starts_at.gte.${now},ends_at.gte.${now}`)
    .order("starts_at", { ascending: true })
    .limit(limit);
  return { records: data || [], state: error ? "error" : "ready" };
}
export async function projectAttachments(
  id: string,
): Promise<
  { id: string; title: string; media_id: string; media_mime_type: string }[]
> {
  const db = publicClient();
  if (!db) return [];
  const { data } = await db
    .from("public_project_media")
    .select("id,title,media_id,media_mime_type")
    .eq("project_id", id);
  return data || [];
}
export async function publicRecord(
  collection: string,
  id: string,
): Promise<PublicRecord | null> {
  const allowed = [
    "announcements",
    "events",
    "educators",
    "departments",
    "school_projects",
    "gallery_items",
    "documents",
    "opportunities",
  ];
  if (!allowed.includes(collection) || !/^[0-9a-f-]{36}$/i.test(id))
    return null;
  const db = publicClient();
  if (!db) return null;
  const { data, error } = await db
    .from(`public_${collection}`)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return error ? null : data;
}
