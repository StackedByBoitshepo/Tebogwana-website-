import { browserClient } from "./supabase/browser";
import { inspectFile } from "./files";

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

// Phone photos are far larger than any page needs, and they can carry the
// place they were taken. The school gets a smaller copy without either.
async function tidyPhoto(file: File): Promise<Blob> {
  try {
    const photo = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    const scale = Math.min(1, 2400 / Math.max(photo.width, photo.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(photo.width * scale);
    canvas.height = Math.round(photo.height * scale);
    canvas
      .getContext("2d")!
      .drawImage(photo, 0, 0, canvas.width, canvas.height);
    photo.close();
    const copy = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", 0.88),
    );
    if (!copy) throw new Error("No copy");
    return copy;
  } catch {
    throw new Error("That photo could not be opened. Choose another one.");
  }
}

// One way to send a file, used by every form in the workspace.
export async function sendFile(
  file: File,
  allowed: string[],
  start: { url: string; value: Record<string, unknown> },
): Promise<{ path: string; mime: string }> {
  const found = await inspectFile(file, allowed);
  if ("problem" in found) throw new Error(found.problem);
  const content = found.mime === "image/jpeg" ? await tidyPhoto(file) : file;
  const signed = await askServer(start.url, "POST", {
    ...start.value,
    mime: found.mime,
  });
  const { error } = await browserClient()
    .storage.from(signed.bucket)
    .uploadToSignedUrl(signed.path, signed.token, content, {
      contentType: found.mime,
    });
  if (error)
    throw new Error(
      "The file did not upload. Check your connection and try again.",
    );
  return { path: signed.path, mime: found.mime };
}
