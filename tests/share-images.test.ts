import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import sharp from "sharp";
import manifest from "../src/app/manifest";

test("the shared picture is the size and weight WhatsApp accepts", async () => {
  const path = "src/app/opengraph-image.png";
  const { width, height, hasAlpha } = await sharp(path).metadata();
  assert.deepEqual([width, height, hasAlpha], [1200, 630, false]);
  // Heavier pictures are quietly left out of the message.
  assert.ok(statSync(path).size < 300_000);
});

test("phone icons exist at the size they claim and are not see-through", async () => {
  const icons = manifest().icons!;
  assert.ok(icons.some((icon) => icon.purpose === "maskable"));
  for (const [path, sizes] of [
    ["public/icons/apple-icon.png", "180x180"],
    ...icons.map((icon) => [`public${icon.src}`, icon.sizes!]),
  ]) {
    const { width, height, hasAlpha } = await sharp(path).metadata();
    assert.equal(`${width}x${height}`, sizes, path);
    assert.equal(hasAlpha, false, path);
  }
});

test("a saved icon opens the page that was saved", () => {
  assert.equal(manifest().start_url, undefined);
});
