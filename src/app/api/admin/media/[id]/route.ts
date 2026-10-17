import { z } from "zod";
import { access, apiError, HttpError, sameOrigin } from "@/lib/access";
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(request);
    const { db, role } = await access();
    if (role === "educator")
      throw new HttpError(403, "Administrator access is required.");
    const id = z
      .string()
      .uuid()
      .parse((await params).id);
    const { data: record, error } = await db
      .from("media_assets")
      .select("*")
      .eq("id", id)
      .single();
    if (error || !record) throw new HttpError(404, "Media not found.");
    // Delete metadata first: foreign keys reject deletion of referenced assets.
    const { error: deleteError } = await db
      .from("media_assets")
      .delete()
      .eq("id", id);
    if (deleteError)
      throw new HttpError(
        409,
        "Remove references to this asset before deleting it.",
      );
    const { error: storageError } = await db.storage
      .from(record.bucket)
      .remove([record.path]);
    if (storageError) {
      await db.from("media_assets").insert(record);
      throw storageError;
    }
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
