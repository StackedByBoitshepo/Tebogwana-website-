import { z } from "zod";
import { webLink } from "./links";
export const reportSchema = z
  .object({
    incident_type: z.enum(["physical", "verbal", "cyberbullying", "other"]),
    location: z.string().trim().min(1).max(300),
    happened: z.string().trim().min(1).max(200),
    involved: z.string().trim().max(1000).default(""),
    description: z.string().trim().min(10).max(6000),
    website: z.literal("").default(""),
  })
  .strict();
export const referenceSchema = z.string().regex(/^TESS-[A-Za-z0-9_-]{32}$/);
export const requestAccessSchema = z
  .object({
    email: z.email().max(254),
    code: referenceSchema,
    acknowledged: z.literal(true),
  })
  .strict();
export const sharedRequestSchema = z
  .object({ code: referenceSchema, acknowledged: z.literal(true) })
  .strict();
export const materialSchema = z
  .object({
    title: z.string().trim().min(1, "Give it a title.").max(200),
    grade: z.coerce.number().int().min(8).max(12),
    subject: z.string().trim().min(1, "Which subject is it for?").max(120),
    term: z.coerce.number().int().min(1).max(4),
    kind: z.enum([
      "Notes",
      "Past paper",
      "Assignment",
      "Homework",
      "Timetable",
    ]),
    description: z.string().trim().max(4000).default(""),
    link_url: webLink,
    path: z.string().max(200).optional(),
  })
  .strict();
export const newMaterialSchema = materialSchema.refine(
  (v) => v.path || v.link_url,
  "Add a file or a link.",
);
