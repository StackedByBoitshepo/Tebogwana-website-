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
    assert.doesNotMatch(svg, /non-scaling-stroke/);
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

test("masthead and footer sizes preserve the crest rather than expanding the letter outlines", async () => {
  const svg = await readFile(
    new URL("../public/school-crest.svg", import.meta.url),
  );
  const native = await sharp(svg).png().toBuffer();
  // A downsampled full-size raster gives an independent reference for how the
  // complete artwork should shrink. The old screen-sized strokes differed by
  // 15–22 intensity levels; ordinary vector/raster antialiasing differs by 5–8.
  for (const width of [44, 51, 64, 72]) {
    const pixels = (input: Buffer) =>
      sharp(input)
        .resize({ width })
        .flatten({ background: "#fff" })
        .removeAlpha()
        .raw()
        .toBuffer();
    const [actual, reference] = await Promise.all([
      pixels(svg),
      pixels(native),
    ]);
    assert.equal(actual.length, reference.length);
    const error =
      actual.reduce(
        (total, value, index) => total + Math.abs(value - reference[index]),
        0,
      ) / actual.length;
    assert.ok(error < 10, `Logo scaling diverged at ${width}px: ${error}`);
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

test("the motto's open letter counters reveal the yellow ribbon", async () => {
  // Centres of the four O counters measured from the supplied 1386×1600 crest.
  // These must remain yellow, including when tracing produces nested islands.
  const counters = [
    [679, 1356],
    [786, 1357],
    [843, 1358],
    [918, 1361],
  ];
  for (const [asset, originX, originY] of [
    ["school-crest.svg", 20, 65],
    ["school-crest-display.svg", 0, 0],
  ] as const) {
    const { data, info } = await sharp(
      await readFile(new URL(`../public/${asset}`, import.meta.url)),
    )
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (const [x, y] of counters) {
      const index = ((y - originY) * info.width + x - originX) * info.channels;
      const [r, g, b] = data.subarray(index, index + 3);
      assert.ok(
        r > 190 && g > 160 && b < 90,
        `${asset}: letter counter at ${x},${y} must be yellow`,
      );
    }
  }
});
