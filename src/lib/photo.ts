import { detectMime, inspectFile } from "./files";

export function dataUrl(file: Blob): Promise<string> {
  return new Promise((done, failed) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => failed(reader.error);
    reader.readAsDataURL(file);
  });
}

// The plain way works on every phone and turns the photo upright. The newer
// one is kept for photos too large for it.
async function openPhoto(file: Blob) {
  try {
    const image = new Image();
    image.src = await dataUrl(file);
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  } catch {
    const source = await createImageBitmap(file);
    return { source, width: source.width, height: source.height };
  }
}

// Phone photos are far larger than any page needs, and they can carry the
// place they were taken. The school gets a smaller copy without either.
async function smallerCopy(file: Blob): Promise<Blob> {
  const { source, width, height } = await openPhoto(file);
  const scale = Math.min(1, 2400 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const paint = canvas.getContext("2d")!;
  // A see-through picture would otherwise come out black.
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(source, 0, 0, canvas.width, canvas.height);
  const copy = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/jpeg", 0.88),
  );
  if (!copy) throw new Error("No copy");
  return copy;
}

// Checks a chosen file and gets it ready to send. Any picture this device can
// open becomes an ordinary JPEG, whatever kind the camera saved.
export async function readyFile(
  file: File,
  allowed: string[],
): Promise<{ mime: string; content: Blob } | { problem: string }> {
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const mime = detectMime(head);
  const heic = /^ftyp(hei|hev|mif|msf)/.test(
    String.fromCharCode(...head.slice(4, 12)),
  );
  if (
    allowed.includes("image/jpeg") &&
    (mime === "image/jpeg" || heic || (!mime && /^image\//.test(file.type)))
  ) {
    const kind = mime || (heic ? "image/heic" : file.type);
    const content = await smallerCopy(file.slice(0, file.size, kind)).catch(
      () => null,
    );
    if (content) return { mime: "image/jpeg", content };
    if (mime)
      return { problem: "That photo could not be opened. Choose another one." };
  }
  const found = await inspectFile(file, allowed);
  return "problem" in found ? found : { mime: found.mime, content: file };
}
