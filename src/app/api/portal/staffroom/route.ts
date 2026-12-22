import { z } from "zod";
import { access, sameOrigin, HttpError } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";

export const runtime = "nodejs";

const body = z.string().trim().min(1);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("post"), body: body.max(4000) }).strict(),
  z
    .object({
      action: z.literal("reply"),
      post_id: z.uuid(),
      body: body.max(2000),
    })
    .strict(),
  z
    .object({ action: z.enum(["delete-post", "delete-reply"]), id: z.uuid() })
    .strict(),
  z
    .object({ action: z.literal("pin"), id: z.uuid(), pinned: z.boolean() })
    .strict(),
]);

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    // Any active staff role. The database policies enforce this again, so a
    // request that skipped this route still could not read or write.
    const { db, user, role } = await access();
    const v = schema.parse(await boundedJson(request, 8000));

    if (v.action === "post") {
      const { error } = await db
        .from("staff_posts")
        .insert({ author_id: user.id, body: v.body });
      if (error) throw error;
    } else if (v.action === "reply") {
      const { error } = await db
        .from("staff_replies")
        .insert({ post_id: v.post_id, author_id: user.id, body: v.body });
      if (error) throw error;
    } else if (v.action === "pin") {
      if (!["super_admin", "school_admin"].includes(role))
        throw new HttpError(403, "Only administrators can pin a post.");
      const { data, error } = await db
        .from("staff_posts")
        .update({ pinned: v.pinned })
        .eq("id", v.id)
        .select("id");
      if (error) throw error;
      if (!data?.length)
        throw new HttpError(404, "That post is no longer there.");
    } else {
      const table =
        v.action === "delete-post" ? "staff_posts" : "staff_replies";
      // Row security hides what someone may not delete, which looks like
      // success unless the deleted row is asked for.
      const { data, error } = await db
        .from(table)
        .delete()
        .eq("id", v.id)
        .select("id");
      if (error) throw error;
      if (!data?.length)
        throw new HttpError(404, "That is gone already, or is not yours.");
    }
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
