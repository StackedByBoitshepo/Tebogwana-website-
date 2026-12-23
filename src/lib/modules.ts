import { z } from "zod";
import { themeChecks } from "./theme";
import { pages } from "./catalog";
import { webLink } from "./links";
import { audiences, opportunityKinds } from "./opportunities";
import { documentMimes } from "./files";
export type Field = {
  name: string;
  label: string;
  type?:
    | "text"
    | "textarea"
    | "email"
    | "url"
    | "date"
    | "day"
    | "link"
    | "checkbox"
    | "select"
    | "json";
  options?: readonly string[];
  // Which kinds of file this accepts, when it is not every kind.
  mimes?: string[];
  required?: boolean;
  help?: string;
};
export type Module = {
  label: string;
  singular: string;
  fields: Field[];
  readonly?: boolean;
  superOnly?: boolean;
  educator?: boolean;
  publish?: boolean;
};
const text = (name: string, label: string, required = false): Field => ({
  name,
  label,
  required,
});
const title = text("title", "Title", true);
const body: Field = {
  name: "body",
  label: "Content",
  type: "textarea",
  help: "Plain text. Use blank lines to separate paragraphs.",
};
const common = [title, body];
const category = text("category", "Category");
const media = text("media_id", "Photo or file");
const photos = ["image/jpeg", "image/png", "image/webp"];
export const modules: Record<string, Module> = {
  content_pages: {
    label: "Website pages",
    singular: "page",
    publish: true,
    fields: [
      ...common,
      {
        name: "slug",
        label: "Website page",
        type: "select",
        options: pages.map((page) => page.slug),
        required: true,
      },
    ],
  },
  announcements: {
    label: "Announcements",
    singular: "announcement",
    publish: true,
    educator: true,
    fields: [
      ...common,
      category,
      media,
      { name: "publication_date", label: "Publication date", type: "date" },
    ],
  },
  opportunities: {
    label: "Bursaries & applications",
    singular: "opportunity",
    publish: true,
    educator: true,
    fields: [
      { ...title, label: "What is it called?" },
      {
        name: "category",
        label: "What kind is it?",
        type: "select",
        options: opportunityKinds,
        required: true,
      },
      text("provider", "Who offers it?"),
      {
        name: "audience",
        label: "Who is it for?",
        type: "select",
        options: audiences,
        required: true,
      },
      {
        name: "link_url",
        label: "Link to apply",
        type: "link",
        help: "Copy it from the official website.",
      },
      { name: "opens_on", label: "Opens on", type: "day" },
      {
        name: "closes_on",
        label: "Closes on",
        type: "day",
        help: "Leave it empty if you are not sure.",
      },
      {
        ...body,
        label: "Details",
        help: "Who can apply, what they need and how. Leave a blank line between paragraphs.",
      },
      { ...media, label: "Form or poster", mimes: documentMimes },
    ],
  },
  events: {
    label: "Events",
    singular: "event",
    publish: true,
    fields: [
      ...common,
      category,
      {
        name: "starts_at",
        label: "Starts (South Africa)",
        type: "date",
        required: true,
      },
      { name: "ends_at", label: "Ends (South Africa)", type: "date" },
      text("location", "Location", true),
    ],
  },
  educators: {
    label: "Educators",
    singular: "educator",
    publish: true,
    educator: true,
    fields: [
      { ...title, label: "Full name" },
      body,
      text("user_id", "Portal account (optional)"),
      text("department_id", "Learning area (optional)"),
      text("position", "Position"),
      text("subjects", "Subjects taught"),
      {
        name: "official_email",
        label: "Approved public school email",
        type: "email",
      },
      { ...media, label: "Photo", mimes: photos },
      { name: "active", label: "Active profile", type: "checkbox" },
    ],
  },
  departments: {
    label: "Learning areas",
    singular: "learning area",
    publish: true,
    fields: common,
  },
  school_projects: {
    label: "Engineering projects",
    singular: "project",
    publish: true,
    fields: [
      ...common,
      { name: "category_id", label: "Category" },
      media,
      {
        name: "development_status",
        label: "Development status",
        type: "select",
        options: ["Planning", "In development", "Completed"],
      },
      { name: "video_url", label: "Link to an approved video", type: "link" },
    ],
  },
  project_media: {
    label: "Project attachments",
    singular: "project attachment",
    fields: [
      title,
      text("project_id", "Project", true),
      { ...media, required: true },
    ],
  },
  project_categories: {
    label: "Project categories",
    singular: "category",
    fields: [title],
  },
  gallery_items: {
    label: "Gallery",
    singular: "gallery item",
    publish: true,
    fields: [
      ...common,
      {
        ...media,
        label: "Photo or video",
        mimes: [...photos, "video/mp4"],
        required: true,
      },
      {
        name: "consent_confirmed",
        label: "Authorisation to publish identifiable people is recorded",
        type: "checkbox",
      },
    ],
  },
  documents: {
    label: "Documents",
    singular: "document",
    publish: true,
    educator: true,
    fields: [
      title,
      { ...media, label: "The document", required: true },
      {
        ...category,
        help: "Write Policy to show it under School policies.",
      },
      { ...body, label: "What is it about?" },
    ],
  },
  media_assets: {
    label: "Photos & files",
    singular: "file",
    readonly: true,
    fields: [],
  },
  educator_email_accounts: {
    label: "Educator email directory",
    singular: "email directory entry",
    fields: [
      { ...title, label: "School email address", type: "email" },
      text("educator_id", "Educator"),
      {
        name: "provider",
        label: "Email provider",
        type: "select",
        options: ["Microsoft 365 Education", "Google Workspace for Education"],
      },
      {
        name: "provisioning_status",
        label: "Provider account status",
        type: "select",
        options: ["planned", "active", "suspended", "deactivated"],
      },
      {
        name: "notes",
        label: "Administrative notes",
        type: "textarea",
        help: "Track provider administration here. Do not store passwords or recovery codes.",
      },
    ],
  },
  contact_enquiries: {
    label: "Contact enquiries",
    singular: "enquiry",
    fields: [
      {
        name: "status",
        label: "Status",
        type: "select",
        options: ["pending", "resolved"],
      },
    ],
  },
  profiles: {
    label: "Accounts",
    singular: "account",
    superOnly: true,
    fields: [
      text("display_name", "Display name", true),
      { name: "active", label: "Platform access enabled", type: "checkbox" },
    ],
  },
  user_roles: {
    label: "Roles",
    singular: "role",
    superOnly: true,
    fields: [
      text("user_id", "Person", true),
      {
        name: "role",
        label: "Role",
        type: "select",
        options: ["super_admin", "school_admin", "educator"],
        required: true,
      },
    ],
  },
  website_settings: {
    label: "Website settings",
    singular: "setting",
    superOnly: true,
    fields: [
      text("key", "Setting key", true),
      {
        name: "value",
        label: "Value (JSON)",
        type: "json",
        required: true,
        help: "Keys: homepage, contact, theme, email. See the administrator guide for fields.",
      },
    ],
  },
  audit_logs: {
    label: "Activity logs",
    singular: "activity",
    readonly: true,
    fields: [],
  },
  notification_outbox: {
    label: "Notification delivery",
    singular: "notification",
    readonly: true,
    fields: [],
  },
};
const uuid = z.string().uuid();
const optionalUuid = z
  .union([uuid, z.literal(""), z.null()])
  .transform((v) => v || null);
const short = z.string().trim().max(300);
const optionalDate = z
  .union([z.iso.datetime({ offset: true }), z.literal(""), z.null()])
  .transform((v) => v || null);
const day = z
  .union([z.iso.date(), z.literal(""), z.null()])
  .transform((v) => v || null);
const base = {
  title: short.min(1, "Give it a title."),
  body: z.string().trim().max(30000).default(""),
  status: z.enum(["draft", "published"]).default("draft"),
  visibility: z.enum(["public", "restricted"]).default("public"),
};
const safeURL = z
  .union([z.url({ protocol: /^https$/ }), z.literal(""), z.null()])
  .transform((v) => v || null);
const settingsSchema = z.discriminatedUnion("key", [
  z
    .object({
      key: z.literal("homepage"),
      value: z
        .object({
          heading: z.string().trim().min(1).max(180).optional(),
          introduction: z.string().trim().max(1500).optional(),
          principal_name: short.optional(),
          principal_message: z.string().trim().max(2000).optional(),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      key: z.literal("contact"),
      value: z
        .object({
          address: short.optional(),
          telephone: short.optional(),
          email: z.email().optional(),
          office_hours: short.optional(),
          map_url: safeURL.optional(),
          facebook_url: safeURL.optional(),
          instagram_url: safeURL.optional(),
          whatsapp_url: safeURL.optional(),
          newsletter_url: safeURL.optional(),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      key: z.literal("theme"),
      value: z
        .object({
          navy: z
            .string()
            .regex(/^#[a-fA-F0-9]{6}$/)
            .optional(),
          accent: z
            .string()
            .regex(/^#[a-fA-F0-9]{6}$/)
            .optional(),
          background: z
            .string()
            .regex(/^#[a-fA-F0-9]{6}$/)
            .optional(),
        })
        .strict()
        .superRefine((value, ctx) => {
          if (
            Object.values(value).some(
              (color) => color && !/^#[a-fA-F0-9]{6}$/.test(color),
            )
          )
            return;
          for (const check of themeChecks(value))
            if (check.ratio < 4.5)
              ctx.addIssue({
                code: "custom",
                message: `${check.label} must have at least 4.5:1 contrast.`,
              });
        }),
    })
    .strict(),
  z
    .object({
      key: z.literal("email"),
      value: z
        .object({
          provider: z
            .enum(["Microsoft 365 Education", "Google Workspace for Education"])
            .optional(),
          domain: z
            .string()
            .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i)
            .optional(),
          onboarding_guidance: z.string().max(5000).optional(),
        })
        .strict(),
    })
    .strict(),
]);
const schemas: Record<string, z.ZodType> = {
  content_pages: z
    .object({
      ...base,
      slug: z.enum(pages.map((page) => page.slug)),
    })
    .strict(),
  announcements: z
    .object({
      ...base,
      category: short.default(""),
      media_id: optionalUuid,
      publication_date: optionalDate,
    })
    .strict(),
  opportunities: z
    .object({
      ...base,
      category: z.enum(opportunityKinds),
      provider: short.default(""),
      audience: z.enum(audiences),
      link_url: webLink,
      opens_on: day,
      closes_on: day,
      media_id: optionalUuid,
    })
    .strict()
    .refine(
      (v) => !v.opens_on || !v.closes_on || v.closes_on >= v.opens_on,
      "The closing date is before the opening date.",
    )
    .refine(
      (v) => v.status !== "published" || v.link_url || v.media_id || v.body,
      "Add a link, a form or some details before you publish it.",
    ),
  events: z
    .object({
      ...base,
      category: short.default(""),
      starts_at: z.iso.datetime({ offset: true }),
      ends_at: optionalDate,
      location: short.min(1),
    })
    .strict()
    .refine(
      (v) => !v.ends_at || Date.parse(v.ends_at) >= Date.parse(v.starts_at),
      "End must be after start",
    ),
  educators: z
    .object({
      ...base,
      user_id: optionalUuid,
      department_id: optionalUuid,
      position: short.default(""),
      subjects: short.default(""),
      official_email: z.union([z.email().max(254), z.literal("")]).default(""),
      media_id: optionalUuid,
      active: z.boolean(),
    })
    .strict(),
  departments: z.object(base).strict(),
  school_projects: z
    .object({
      ...base,
      category_id: optionalUuid,
      media_id: optionalUuid,
      development_status: z.enum(["Planning", "In development", "Completed"]),
      video_url: webLink,
    })
    .strict(),
  project_categories: z.object({ title: short.min(1) }).strict(),
  project_media: z
    .object({ title: short.min(1), project_id: uuid, media_id: uuid })
    .strict(),
  educator_email_accounts: z
    .object({
      title: z.email().max(254),
      educator_id: optionalUuid,
      provider: z.enum([
        "Microsoft 365 Education",
        "Google Workspace for Education",
      ]),
      provisioning_status: z.enum([
        "planned",
        "active",
        "suspended",
        "deactivated",
      ]),
      notes: z.string().max(3000),
    })
    .strict(),
  gallery_items: z
    .object({ ...base, media_id: uuid, consent_confirmed: z.boolean() })
    .strict()
    .refine(
      (v) => v.status !== "published" || v.consent_confirmed,
      "Publication authorisation is required",
    ),
  documents: z
    .object({ ...base, category: short.default(""), media_id: uuid })
    .strict(),
  contact_enquiries: z
    .object({ status: z.enum(["pending", "resolved"]) })
    .strict(),
  profiles: z
    .object({ display_name: short.min(1), active: z.boolean() })
    .strict(),
  user_roles: z
    .object({
      user_id: uuid,
      role: z.enum(["super_admin", "school_admin", "educator"]),
    })
    .strict(),
  website_settings: settingsSchema,
};
export function validateRecord(module: string, value: unknown) {
  if (!Object.hasOwn(schemas, module)) throw new Error("Unsupported module");
  return schemas[module].parse(value) as Record<string, unknown>;
}
export const enquirySchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.email().max(254),
    subject: z.string().trim().min(3).max(200),
    message: z.string().trim().min(10).max(5000),
    consent: z.literal(true),
    website: z.string().max(0),
    token: z.string().max(4096),
  })
  .strict();
