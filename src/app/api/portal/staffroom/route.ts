import { z } from "zod";
import { access, sameOrigin, HttpError } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
import { bucketOf, finishUpload } from "@/lib/stored-file";

export const runtime = "nodejs";

const body = z.string().trim().min(1, "Write something first.");
const id = z.uuid();
const channel = {
  name: z.string().trim().min(2, "Give the channel a name.").max(40),
  description: z.string().trim().max(200).default(""),
};
const schema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("post"),
      channel_id: id,
      body: z.string().trim().max(4000),
      file: z
        .object({
          path: z.string().max(200),
          name: z.string().trim().min(1).max(200),
        })
        .strict()
        .optional(),
    })
    .strict()
    .refine((v) => v.body || v.file, "Write something first."),
  z
    .object({ action: z.literal("reply"), post_id: id, body: body.max(2000) })
    .strict(),
  z
    .object({ action: z.literal("edit-post"), id, body: body.max(4000) })
    .strict(),
  z
    .object({ action: z.literal("edit-reply"), id, body: body.max(2000) })
    .strict(),
  z.object({ action: z.literal("delete-post"), id }).strict(),
  z.object({ action: z.literal("delete-reply"), id }).strict(),
  z.object({ action: z.literal("pin"), id, pinned: z.boolean() }).strict(),
  z
    .object({
      action: z.literal("react"),
      id,
      kind: z.enum(["seen", "like"]),
      on: z.boolean(),
    })
    .strict(),
  z.object({ action: z.literal("read"), channel_id: id }).strict(),
  z.object({ action: z.literal("add-channel"), ...channel }).strict(),
  z.object({ action: z.literal("edit-channel"), id, ...channel }).strict(),
  z.object({ action: z.literal("close-channel"), id }).strict(),
]);
const GENERAL = "00000000-0000-4000-8000-000000000001";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    // Any active staff role. The database policies enforce this again, so a
    // request that skipped this route still could not read or write.
    const { db, user, role } = await access();
    const admin = ["super_admin", "school_admin"].includes(role);
    const v = schema.parse(await boundedJson(request, 20000));
    const adminOnly = () => {
      if (!admin)
        throw new HttpError(403, "Only administrators can change that.");
    };
    // Row security hides what someone may not touch, which looks like success
    // unless the changed row is asked for.
    const changed = (
      result: { data: unknown[] | null; error: unknown },
      missing = "That is gone already, or is not yours.",
    ) => {
      if (result.error) throw result.error;
      if (!result.data?.length) throw new HttpError(404, missing);
    };
    let made: string | undefined;

    switch (v.action) {
      case "post": {
        const file = v.file
          ? await finishUpload(db, user.id, "staffroom", v.file.path)
          : undefined;
        const { error } = await db.from("staff_posts").insert({
          author_id: user.id,
          channel_id: v.channel_id,
          body: v.body,
          ...(file && {
            file_path: v.file!.path,
            file_name: v.file!.name,
            file_type: file.mime,
            file_size: file.size,
          }),
        });
        if (error) {
          if (v.file)
            await db.storage.from(bucketOf("staffroom")).remove([v.file.path]);
          throw error;
        }
        await db.rpc("mark_channel_read", { p_channel: v.channel_id });
        break;
      }
      case "reply": {
        const { error } = await db
          .from("staff_replies")
          .insert({ post_id: v.post_id, author_id: user.id, body: v.body });
        if (error) throw error;
        break;
      }
      case "edit-post":
      case "edit-reply":
        changed(
          await db
            .from(v.action === "edit-post" ? "staff_posts" : "staff_replies")
            .update({ body: v.body })
            .eq("id", v.id)
            .select("id"),
        );
        break;
      case "delete-post": {
        const gone = await db
          .from("staff_posts")
          .delete()
          .eq("id", v.id)
          .select("id,file_path");
        changed(gone);
        const path = gone.data![0].file_path;
        if (path) await db.storage.from(bucketOf("staffroom")).remove([path]);
        break;
      }
      case "delete-reply":
        changed(
          await db.from("staff_replies").delete().eq("id", v.id).select("id"),
        );
        break;
      case "pin":
        if (!admin)
          throw new HttpError(403, "Only administrators can pin a post.");
        changed(
          await db
            .from("staff_posts")
            .update({ pinned: v.pinned })
            .eq("id", v.id)
            .select("id"),
          "That post is no longer there.",
        );
        break;
      case "react": {
        const row = { post_id: v.id, user_id: user.id, kind: v.kind };
        const { error } = v.on
          ? await db.from("staff_reactions").insert(row)
          : await db.from("staff_reactions").delete().match(row);
        // Tapped twice quickly: it is already there, which is what was asked.
        if (error && error.code !== "23505") throw error;
        break;
      }
      case "read": {
        const { error } = await db.rpc("mark_channel_read", {
          p_channel: v.channel_id,
        });
        if (error) throw error;
        break;
      }
      case "add-channel": {
        adminOnly();
        const { data, error } = await db
          .from("staff_channels")
          .insert({ name: v.name, description: v.description })
          .select("id")
          .single();
        if (error?.code === "23505")
          throw new HttpError(
            409,
            "There is already a channel with that name.",
          );
        if (error) throw error;
        made = data.id;
        break;
      }
      case "edit-channel": {
        adminOnly();
        const result = await db
          .from("staff_channels")
          .update({ name: v.name, description: v.description })
          .eq("id", v.id)
          .select("id");
        if (result.error?.code === "23505")
          throw new HttpError(
            409,
            "There is already a channel with that name.",
          );
        changed(result, "That channel is no longer there.");
        break;
      }
      case "close-channel":
        adminOnly();
        if (v.id === GENERAL)
          throw new HttpError(400, "General stays open for everyone.");
        changed(
          await db
            .from("staff_channels")
            .update({ archived: true })
            .eq("id", v.id)
            .select("id"),
          "That channel is no longer there.",
        );
    }
    return Response.json({ ok: true, id: made }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
