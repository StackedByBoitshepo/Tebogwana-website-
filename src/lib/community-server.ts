import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { HttpError, apiError, type access } from "./access";
export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
export const secretCode = () => `TESS-${randomBytes(24).toString("base64url")}`;
export const hashCode = (code: string) =>
  createHash("sha256").update(code).digest("hex");
export async function boundedBody(request: Request, maximum: number) {
  if (Number(request.headers.get("content-length")) > maximum)
    throw new HttpError(413, "This upload is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Missing form.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > maximum) {
        await reader.cancel();
        throw new HttpError(413, "This upload is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}
export async function boundedForm(request: Request, maximum: number) {
  const body = await boundedBody(request, maximum);
  return new Request(request.url, {
    method: "POST",
    headers: { "Content-Type": request.headers.get("content-type") || "" },
    body,
  }).formData();
}
// Sends someone to a file in private storage on a link that lasts a minute.
// With a name it downloads; without one it opens.
export async function openFile(
  db: Awaited<ReturnType<typeof access>>["db"],
  bucket: string,
  path: string,
  name?: string,
) {
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(path, 60, { download: name });
  if (error || !data) throw new HttpError(404, "File unavailable.");
  return new Response(null, {
    status: 302,
    headers: { ...privateHeaders, Location: data.signedUrl },
  });
}
export async function boundedJson(request: Request, maximum = 20000) {
  try {
    return JSON.parse((await boundedBody(request, maximum)).toString("utf8"));
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(400, "Invalid form data.");
  }
}
export function privateError(error: unknown) {
  const response = apiError(error);
  for (const [k, v] of Object.entries(privateHeaders))
    response.headers.set(k, v);
  return response;
}
