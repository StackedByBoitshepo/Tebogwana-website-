import { z } from "zod";
import { access, apiError, HttpError, sameOrigin } from "@/lib/access";
import { allowedMimes } from "@/lib/files";
import { bucketOf, finishUpload, startUpload } from "@/lib/stored-file";
const schema = z
  .object({
    title: z.string().trim().min(1, "Give the file a name.").max(200),
    mime: z.string().refine((v) => allowedMimes.includes(v)),
    visibility: z.enum(["public", "restricted"]),
    consent: z.boolean(),
    path: z.string().max(200).optional(),
  })
  .strict();
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user, role } = await access();
    const value = schema.parse(await request.json());
    if (
      value.visibility === "public" &&
      (!value.consent || role === "educator")
    )
      throw new HttpError(
        403,
        "Public uploads require administrator authorisation and recorded publication consent.",
      );
    if (!value.path)
      return Response.json(
        await startUpload(db, user.id, value.visibility, value.mime),
      );
    const bucket = bucketOf(value.visibility);
    const { data: existing, error: existingError } = await db
      .from("media_assets")
      .select("id,owner_id,bucket")
      .eq("path", value.path)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing) {
      if (existing.owner_id !== user.id || existing.bucket !== bucket)
        throw new HttpError(403, "The asset is owned by another account.");
      return Response.json({ ok: true, id: existing.id });
    }
    const file = await finishUpload(db, user.id, value.visibility, value.path);
    const { data, error } = await db
      .from("media_assets")
      .insert({
        title: value.title,
        path: value.path,
        bucket,
        mime_type: file.mime,
        size_bytes: file.size,
        consent_confirmed: value.consent,
        owner_id: user.id,
      })
      .select("id")
      .single();
    if (error) {
      // The same upload finished twice at once: the first one already stands.
      if (error.code !== "23505")
        await db.storage.from(bucket).remove([value.path]);
      throw error;
    }
    return Response.json({ ok: true, id: data.id });
  } catch (e) {
    return apiError(e);
  }
}
