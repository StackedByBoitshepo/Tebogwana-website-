import "server-only";
import { randomUUID } from "node:crypto";
import type { access } from "./access";
import { HttpError } from "./access";
import { allowedMimes, documentMimes, fileKinds, inspectFile } from "./files";
import { schoolBucket } from "./supabase/school";

type Db = Awaited<ReturnType<typeof access>>["db"];
export const places = {
  public: { bucket: "public-media", mimes: allowedMimes },
  restricted: { bucket: "restricted-media", mimes: allowedMimes },
  library: { bucket: "teaching-materials", mimes: documentMimes },
  staffroom: { bucket: "staff-files", mimes: documentMimes },
} as const;
export type Place = keyof typeof places;
export const bucketOf = (place: Place) => schoolBucket(places[place].bucket);

// Files go from the browser straight to storage. Sent through the website
// instead, anything over 4 MB is refused before our own code even runs.
export async function startUpload(
  db: Db,
  userId: string,
  place: Place,
  mime: string,
) {
  if (!places[place].mimes.includes(mime))
    throw new HttpError(400, "That kind of file is not accepted.");
  const path = `${userId}/${randomUUID()}.${fileKinds[mime].ext}`;
  const bucket = bucketOf(place);
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUploadUrl(path);
  if (error) throw error;
  return { path, token: data.token, bucket };
}

// Reads back what actually arrived. A file that is not what it said it was is
// removed again, and nothing refers to it.
export async function finishUpload(
  db: Db,
  userId: string,
  place: Place,
  path: string,
) {
  const [folder, name = ""] = path.split("/");
  if (folder !== userId || !/^[0-9a-f-]{36}\.[a-z0-9]{3,4}$/.test(name))
    throw new HttpError(403, "Invalid upload path.");
  const store = db.storage.from(bucketOf(place));
  const { data: file, error } = await store.download(path);
  if (error || !file)
    throw new HttpError(
      409,
      "The file did not arrive. Check your connection and try again.",
    );
  const found = await inspectFile(file, [...places[place].mimes]);
  const problem =
    "problem" in found
      ? found.problem
      : name.endsWith(`.${fileKinds[found.mime].ext}`)
        ? ""
        : "The uploaded file type does not match.";
  if (problem || "problem" in found) {
    await store.remove([path]);
    throw new HttpError(400, problem);
  }
  return { mime: found.mime, size: file.size };
}
