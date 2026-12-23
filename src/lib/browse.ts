import { z } from "zod";
import { schoolBucket } from "./supabase/school";
export const publicCollections = [
  "announcements",
  "events",
  "educators",
  "departments",
  "school_projects",
  "gallery_items",
  "documents",
  "opportunities",
] as const;
export const publicBrowseSchema = z.object({
  q: z.string().trim().max(200).default(""),
  category: z.string().trim().max(100).default(""),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  view: z.enum(["list", "calendar"]).default("list"),
  month: z
    .string()
    .regex(/^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/)
    .optional(),
});
export type BrowseFilters = z.infer<typeof publicBrowseSchema>;
export function publicBrowseParams(
  input: Record<string, string | string[] | undefined>,
) {
  return publicBrowseSchema.parse(
    Object.fromEntries(
      Object.entries(input).filter(
        ([, v]) => typeof v === "string" && v !== "",
      ),
    ),
  );
}
export function browseHref(
  slug: string,
  filters: BrowseFilters,
  patch: Partial<BrowseFilters> = {},
) {
  const next = { ...filters, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.page > 1) params.set("page", String(next.page));
  if (slug === "events" && next.view === "calendar") {
    params.set("view", "calendar");
    if (next.month) params.set("month", next.month);
  }
  return `/${slug}${params.size ? "?" + params.toString() : ""}`;
}
export const adminBrowseSchema = z.object({
  page: z.coerce.number().int().min(0).max(10000).default(0),
  q: z.string().trim().max(200).default(""),
  status: z.string().max(30).default(""),
});
export function adminBrowseConfig(module: string, publish = false) {
  const searchFields: Record<string, string> = {
    profiles: "display_name",
    user_roles: "user_id",
    website_settings: "key",
    contact_enquiries: "subject",
    audit_logs: "table_name",
    notification_outbox: "enquiry_id",
  };
  const statuses: Record<string, string[]> = {
    contact_enquiries: ["pending", "resolved"],
    profiles: ["active", "inactive"],
    educator_email_accounts: ["planned", "active", "suspended", "deactivated"],
    notification_outbox: ["pending", "delivered"],
    user_roles: ["super_admin", "school_admin", "educator"],
    media_assets: [
      schoolBucket("public-media"),
      schoolBucket("restricted-media"),
    ],
  };
  return {
    searchField: searchFields[module] || "title",
    statuses: publish ? ["draft", "published"] : statuses[module] || [],
  };
}
