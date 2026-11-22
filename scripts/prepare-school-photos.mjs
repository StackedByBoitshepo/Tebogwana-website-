import { mkdir, readFile } from "node:fs/promises";
import sharp from "sharp";
// Optimise downloaded originals without changing the scene or inventing details.
const photos = [
  ["school-pride", process.argv[2]],
  ["school-community", process.argv[3]],
  ["school-garden", process.argv[4]],
];
if (photos.some(([, path]) => !path))
  throw new Error(
    "Provide three downloaded original paths: pride, community, garden",
  );
await mkdir("public/images/school", { recursive: true });
for (const [name, path] of photos) {
  const data = await readFile(path);
  const output = await sharp(data)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 86, effort: 6 })
    .toFile(`public/images/school/${name}.webp`);
  console.log(
    JSON.stringify({
      name,
      width: output.width,
      height: output.height,
      bytes: output.size,
    }),
  );
}
