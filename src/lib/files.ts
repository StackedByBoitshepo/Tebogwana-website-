export const MAX_FILE_BYTES = 20 * 1024 * 1024;
const office = "application/vnd.openxmlformats-officedocument.";
// Every kind of file the school may store, with its ending and everyday name.
export const fileKinds: Record<string, { ext: string; label: string }> = {
  "application/pdf": { ext: "pdf", label: "PDF" },
  [`${office}wordprocessingml.document`]: { ext: "docx", label: "Word" },
  [`${office}presentationml.presentation`]: {
    ext: "pptx",
    label: "PowerPoint",
  },
  [`${office}spreadsheetml.sheet`]: { ext: "xlsx", label: "Excel" },
  "image/jpeg": { ext: "jpg", label: "Photo" },
  "image/png": { ext: "png", label: "Picture" },
  "image/webp": { ext: "webp", label: "Picture" },
  "video/mp4": { ext: "mp4", label: "Video" },
};
export const allowedMimes = Object.keys(fileKinds);
export const documentMimes = allowedMimes.filter((m) => m !== "video/mp4");
// What the phone's file picker offers. Endings are listed too, because some
// Android file managers do not know the longer Office names.
export const accept = (mimes: string[]) =>
  mimes
    .flatMap((mime) => [mime, `.${fileKinds[mime].ext}`])
    .concat(mimes.includes("image/jpeg") ? ".jpeg" : [])
    .join(",");
export const fileLabel = (mime?: string | null) =>
  (mime && fileKinds[mime]?.label) || "File";

const ascii = (bytes: Uint8Array, a: number, b: number) =>
  String.fromCharCode(...bytes.slice(a, b));
export function detectMime(bytes: Uint8Array): string | null {
  const text = (a: number, b: number) => ascii(bytes, a, b);
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return "image/jpeg";
  if (
    bytes[0] === 0x89 &&
    text(1, 4) === "PNG" &&
    bytes[4] === 13 &&
    bytes[5] === 10 &&
    bytes[6] === 26 &&
    bytes[7] === 10
  )
    return "image/png";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  if (text(0, 5) === "%PDF-") return "application/pdf";
  // An iPhone photo (HEIC) and a MOV clip start the same way as an MP4.
  if (text(4, 8) === "ftyp" && !/^(hei|hev|mif|msf|avi|qt)/.test(text(8, 12)))
    return "video/mp4";
  return null;
}

// Names of the parts inside a zip, read from its own index at the end. Word,
// PowerPoint and Excel files are zips.
export function zipNames(bytes: Uint8Array): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lowest = Math.max(0, bytes.length - 65557);
  for (let end = bytes.length - 22; end >= lowest; end--) {
    if (view.getUint32(end, true) !== 0x06054b50) continue;
    const names: string[] = [];
    let at = view.getUint32(end + 16, true);
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50)
        return [];
      const length = view.getUint16(at + 28, true);
      names.push(
        new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + length)),
      );
      at +=
        46 +
        length +
        view.getUint16(at + 30, true) +
        view.getUint16(at + 32, true);
    }
    return names;
  }
  return [];
}

// Looks at what is really inside a file. The ending and the type a browser
// reports are both easy to get wrong, so neither is trusted.
export async function inspectFile(
  file: Blob,
  allowed = allowedMimes,
): Promise<{ mime: string } | { problem: string }> {
  const list = allowed.includes("video/mp4")
    ? "a PDF, Word, PowerPoint or Excel file, a photo or an MP4 video"
    : "a PDF, Word, PowerPoint or Excel file, or a photo";
  if (!file.size) return { problem: "That file is empty. Choose another one." };
  if (file.size > MAX_FILE_BYTES)
    return {
      problem: `That file is ${(file.size / 1024 / 1024).toFixed(0)} MB. The most is 20 MB. Make it smaller, or share a link instead.`,
    };
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  let mime = detectMime(head);
  if (ascii(head, 0, 4) === "PK\u0003\u0004") {
    const names = zipNames(new Uint8Array(await file.arrayBuffer()));
    if (names.some((name) => /vbaproject\.bin$/i.test(name)))
      return {
        problem:
          "That file contains macros, which can carry viruses. Save it without macros and try again.",
      };
    mime = names.includes("word/document.xml")
      ? `${office}wordprocessingml.document`
      : names.includes("ppt/presentation.xml")
        ? `${office}presentationml.presentation`
        : names.includes("xl/workbook.xml")
          ? `${office}spreadsheetml.sheet`
          : null;
  } else if (head[0] === 0xd0 && head[1] === 0xcf)
    return {
      problem:
        "That is an older Office file. Open it, choose Save As, pick the .docx, .pptx or .xlsx kind, and share that one.",
    };
  else if (
    ascii(head, 4, 8) === "ftyp" &&
    /^(hei|hev|mif|msf)/.test(ascii(head, 8, 12))
  )
    return {
      problem:
        "That photo is saved as HEIC, which this device cannot turn into a normal picture. Open it in your gallery, take a screenshot, and choose the screenshot.",
    };
  if (!mime || !allowed.includes(mime))
    return { problem: `That kind of file is not accepted. Choose ${list}.` };
  return { mime };
}
