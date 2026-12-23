import { browserClient } from "./supabase/browser";
import { readyFile } from "./photo";

export async function askServer(url: string, method: string, value: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(
      new Error(
        data.details?.[0]?.message ||
          data.error ||
          "That did not work. Check your connection and try again.",
      ),
      { code: data.code, details: data.details },
    );
  return data;
}

// One way to send a file, used by every form in the workspace.
export async function sendFile(
  file: File,
  allowed: string[],
  start: { url: string; value: Record<string, unknown> },
): Promise<{ path: string; mime: string }> {
  const found = await readyFile(file, allowed);
  if ("problem" in found) throw new Error(found.problem);
  const signed = await askServer(start.url, "POST", {
    ...start.value,
    mime: found.mime,
  });
  const { error } = await browserClient()
    .storage.from(signed.bucket)
    .uploadToSignedUrl(signed.path, signed.token, found.content, {
      contentType: found.mime,
    });
  if (error)
    throw new Error(
      "The file did not upload. Check your connection and try again.",
    );
  return { path: signed.path, mime: found.mime };
}
