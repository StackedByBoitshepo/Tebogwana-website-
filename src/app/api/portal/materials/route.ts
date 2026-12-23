import { access, sameOrigin } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
import { newMaterialSchema } from "@/lib/community";
import { bucketOf, finishUpload } from "@/lib/stored-file";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await access();
    const { path, ...value } = newMaterialSchema.parse(
      await boundedJson(request),
    );
    const file = path
      ? await finishUpload(db, user.id, "library", path)
      : undefined;
    const { error } = await db.from("teaching_materials").insert({
      ...value,
      owner_id: user.id,
      ...(file && { path, mime_type: file.mime, size_bytes: file.size }),
    });
    if (error) {
      if (path) await db.storage.from(bucketOf("library")).remove([path]);
      throw error;
    }
    return Response.json(
      { ok: true },
      { status: 201, headers: privateHeaders },
    );
  } catch (e) {
    return privateError(e);
  }
}
