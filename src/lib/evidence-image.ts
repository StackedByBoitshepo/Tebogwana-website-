import sharp from "sharp";
export async function sanitiseEvidence(input: Buffer) {
  // Sharp drops source metadata unless explicitly asked to retain it.
  const output = await sharp(input, {
    limitInputPixels: 16000000,
    animated: false,
  })
    .rotate()
    .resize({
      width: 1400,
      height: 1400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .png()
    .toBuffer();
  if (output.length > 1024 * 1024)
    throw new Error("Please use a smaller image.");
  return output;
}
