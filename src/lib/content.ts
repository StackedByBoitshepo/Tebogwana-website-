import "server-only";
import { publicClient } from "./supabase/server";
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
};
export async function getPublic(
  collection: string,
  limit = 100,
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
  ];
  if (!allowed.includes(collection)) return { records: [], state: "error" };
  const { data, error } = await db
    .from(`public_${collection}`)
    .select("*")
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
export async function settings(key: string): Promise<Record<string, unknown>> {
  const db = publicClient();
  if (!db) return {};
  const { data } = await db
    .from("public_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  return data?.value && typeof data.value === "object" ? data.value : {};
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
