import { z } from "zod";
import { randomUUID } from "node:crypto";
import { access, apiError, HttpError, sameOrigin } from "@/lib/access";
import { MAX_FILE_BYTES, allowedMimes, detectMime } from "@/lib/files";
import { schoolBucket } from "@/lib/supabase/school";
const schema = z
  .object({
    title: z.string().trim().min(1).max(200),
    mime: z.string().refine((v) => allowedMimes.includes(v)),
    size: z.number().int().positive().max(MAX_FILE_BYTES),
    visibility: z.enum(["public", "restricted"]),
    consent: z.boolean(),
    path: z.string().optional(),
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
    const bucket = schoolBucket(
      value.visibility === "public" ? "public-media" : "restricted-media",
    );
    const ext = (
      {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "application/pdf": "pdf",
        "video/mp4": "mp4",
      } as Record<string, string>
    )[value.mime];
    if (!value.path) {
      const path = `${user.id}/${randomUUID()}.${ext}`;
      const { data, error } = await db.storage
        .from(bucket)
        .createSignedUploadUrl(path);
      if (error) throw error;
      return Response.json({ path, token: data.token, bucket });
    }
    if (!new RegExp(`^${user.id}/[0-9a-f-]{36}\\.${ext}$`).test(value.path))
      throw new HttpError(403, "Invalid upload path.");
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
    const { data: file, error } = await db.storage
      .from(bucket)
      .download(value.path);
    if (error) throw error;
    const actual = detectMime(
      new Uint8Array(await file.slice(0, 32).arrayBuffer()),
    );
    if (
      file.size !== value.size ||
      file.size > MAX_FILE_BYTES ||
      actual !== value.mime
    ) {
      await db.storage.from(bucket).remove([value.path]);
      throw new HttpError(
        400,
        "The uploaded file type or size does not match.",
      );
    }
    const { data, error: insertError } = await db
      .from("media_assets")
      .insert({
        title: value.title,
        path: value.path,
        bucket,
        mime_type: value.mime,
        size_bytes: file.size,
        consent_confirmed: value.consent,
        owner_id: user.id,
      })
      .select("id")
      .single();
    if (insertError) {
      if (insertError.code === "23505") {
        const { data: concurrent } = await db
          .from("media_assets")
          .select("id,owner_id,bucket")
          .eq("path", value.path)
          .maybeSingle();
        if (concurrent?.owner_id === user.id && concurrent.bucket === bucket)
          return Response.json({ ok: true, id: concurrent.id });
        throw insertError;
      }
      await db.storage.from(bucket).remove([value.path]);
      throw insertError;
    }
    return Response.json({ ok: true, id: data.id });
  } catch (e) {
    return apiError(e);
  }
}
