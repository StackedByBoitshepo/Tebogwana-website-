import { z } from "zod";
import { access, accountAccess, sameOrigin, HttpError } from "@/lib/access";
import {
  boundedJson,
  openFile,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
import { materialSchema } from "@/lib/community";
import { fileKinds } from "@/lib/files";
import { bucketOf, finishUpload } from "@/lib/stored-file";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Context) {
  try {
    const { db } = await accountAccess();
    const id = z.uuid().parse((await params).id);
    const { data, error } = await db
      .from("teaching_materials")
      .select("path,title,grade,mime_type")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data?.path) throw new HttpError(404, "Material unavailable.");
    // The file comes from storage on a link that lasts a minute. Passing it
    // through the website would stop at 4 MB.
    return await openFile(
      db,
      bucketOf("library"),
      data.path,
      new URL(request.url).searchParams.has("view")
        ? undefined
        : `Grade ${data.grade} ${data.title}.${fileKinds[data.mime_type]?.ext || "pdf"}`,
    );
  } catch (e) {
    return privateError(e);
  }
}

// Row security decides who may: administrators, or the teacher who shared it.
export async function PATCH(request: Request, { params }: Context) {
  try {
    sameOrigin(request);
    const { db, user } = await access();
    const id = z.uuid().parse((await params).id);
    const { path, ...value } = materialSchema.parse(await boundedJson(request));
    const { data: before, error: readError } = await db
      .from("teaching_materials")
      .select("path")
      .eq("id", id)
      .maybeSingle();
    if (readError) throw readError;
    if (!before) throw new HttpError(404, "That is gone already.");
    if (!path && !before.path && !value.link_url)
      throw new HttpError(400, "Add a file or a link.");
    const file = path
      ? await finishUpload(db, user.id, "library", path)
      : undefined;
    const { data, error } = await db
      .from("teaching_materials")
      .update({
        ...value,
        ...(file && { path, mime_type: file.mime, size_bytes: file.size }),
      })
      .eq("id", id)
      .select("id");
    if (error || !data?.length) {
      if (path) await db.storage.from(bucketOf("library")).remove([path]);
      if (error) throw error;
      throw new HttpError(403, "Only the teacher who shared it can change it.");
    }
    if (file && before.path)
      await db.storage.from(bucketOf("library")).remove([before.path]);
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    sameOrigin(request);
    const { db } = await access();
    const id = z.uuid().parse((await params).id);
    const { data, error } = await db
      .from("teaching_materials")
      .delete()
      .eq("id", id)
      .select("path");
    if (error) throw error;
    if (!data?.length)
      throw new HttpError(404, "That is gone already, or is not yours.");
    // Nobody can reach the file once its record is gone, so a failure here
    // leaves an orphan to tidy, not something still shared.
    if (data[0].path) {
      const { error: left } = await db.storage
        .from(bucketOf("library"))
        .remove([data[0].path]);
      if (left) console.error("Removed material left its file behind");
    }
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
