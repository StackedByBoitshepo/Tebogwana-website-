import { randomUUID } from "node:crypto";
import { schoolBucket } from "@/lib/supabase/school";
import { access, sameOrigin, HttpError } from "@/lib/access";
import {
  boundedForm,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
import { materialSchema } from "@/lib/community";
import { detectMime } from "@/lib/files";
const MAX_FILE_BYTES = 3 * 1024 * 1024;
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await access();
    const form = await boundedForm(request, MAX_FILE_BYTES + 30000);
    const { file, ...fields } = Object.fromEntries(form);
    const value = materialSchema.parse(fields);
    if (
      !(file instanceof File) ||
      file.size === 0 ||
      file.size > MAX_FILE_BYTES ||
      detectMime(new Uint8Array(await file.slice(0, 32).arrayBuffer())) !==
        "application/pdf"
    )
      throw new HttpError(400, "Choose a PDF document up to 3 MB.");
    const path = `${user.id}/${randomUUID()}.pdf`;
    const { error: uploadError } = await db.storage
      .from(schoolBucket("teaching-materials"))
      .upload(path, file, { contentType: "application/pdf", upsert: false });
    if (uploadError) throw uploadError;
    const { error } = await db
      .from("teaching_materials")
      .insert({ ...value, path, owner_id: user.id });
    if (error) {
      await db.storage.from(schoolBucket("teaching-materials")).remove([path]);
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
