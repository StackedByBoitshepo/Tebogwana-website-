import { z } from "zod";
import { access, sameOrigin, HttpError } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
const day = z
  .union([z.iso.date("Choose a date."), z.literal("")])
  .transform((v) => v || null);
const person = z.union([z.uuid(), z.literal("")]).transform((v) => v || null);
const status = z.enum(["todo", "doing", "done"]);
const details = {
  title: z.string().trim().min(1, "Say what needs doing.").max(200),
  notes: z.string().trim().max(4000).default(""),
  status,
  priority: z.enum(["normal", "high"]),
  due_on: day,
  assignee_id: person,
};
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), ...details }).strict(),
  z.object({ action: z.literal("edit"), id: z.uuid(), ...details }).strict(),
  z.object({ action: z.literal("move"), id: z.uuid(), status }).strict(),
  z.object({ action: z.literal("delete"), id: z.uuid() }).strict(),
]);
// Any staff member may add a task or move one along. Only whoever added it, or
// an administrator, may delete it. The database holds the same rules.
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await access();
    const v = schema.parse(await boundedJson(request));
    if (v.action === "add") {
      const { action, ...value } = v;
      void action;
      const { error } = await db
        .from("staff_tasks")
        .insert({ ...value, author_id: user.id });
      if (error) throw error;
    } else {
      const table = db.from("staff_tasks");
      const { action, id, ...value } = v;
      const { data, error } =
        action === "delete"
          ? await table.delete().eq("id", id).select("id")
          : await table.update(value).eq("id", id).select("id");
      if (error) throw error;
      if (!data?.length)
        throw new HttpError(
          404,
          action === "delete"
            ? "Only the person who added it, or an administrator, can delete it."
            : "That task is no longer there.",
        );
    }
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
