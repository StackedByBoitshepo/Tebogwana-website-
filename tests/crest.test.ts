import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

test("the reconstructed crest is self-contained vector artwork with outlined lettering and valid internal references", async () => {
  for (const asset of [
    "school-crest.svg",
    "school-mark.svg",
    "school-crest-display.svg",
  ]) {
    const svg = await readFile(
      new URL(`../public/${asset}`, import.meta.url),
      "utf8",
    );
    assert.doesNotMatch(svg, /<(?:image|script|foreignObject|text)\b/i);
    assert.match(
      svg,
      /<title[^>]*>Tebogwana Engineering School of Specialisation<\/title>/,
    );
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(
      new Set(ids).size,
      ids.length,
      "SVG IDs must be unique within the artwork",
    );
    for (const match of svg.matchAll(/(?:href="#|url\(#)([^"\)]+)/g))
      assert.ok(ids.includes(match[1]), `Missing SVG definition: ${match[1]}`);
  }
});

test("the complete crest renders with clear space around its lettering and scroll", async () => {
  const { data, info } = await sharp(
    await readFile(new URL("../public/school-crest.svg", import.meta.url)),
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let visible = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const alpha =
        data[(y * info.width + x) * info.channels + info.channels - 1];
      if (alpha > 16) {
        visible++;
        assert.ok(
          x >= 3 && y >= 3 && x < info.width - 3 && y < info.height - 3,
          "No visible artwork should touch the SVG edge",
        );
      }
    }
  assert.ok(
    visible > info.width * info.height * 0.25,
    "The asset must contain substantial visible artwork",
  );
});
