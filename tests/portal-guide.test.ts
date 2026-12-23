import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import sharp from "sharp";
import { clock, guide, guideParts } from "../src/lib/portal-guide";
import { transcript } from "../video/scripts/transcript";
import { LENGTH, PARTS } from "../video/src/script.js";

test("the transcript follows the video, part by part", () => {
  assert.equal(LENGTH / 30, guide.seconds);
  assert.deepEqual(
    guideParts.map((part) => part.at),
    PARTS.map((part: { from: number }) => part.from / 30),
  );
});

test("each part can be read aloud in the time it has", () => {
  guideParts.forEach(({ at, says, title }, i) => {
    const seconds = (guideParts[i + 1]?.at ?? guide.seconds) - at;
    const words = says.split(" ").length;
    assert.ok(words / seconds < 3, `${title}: ${words} words in ${seconds}s`);
  });
  assert.equal(clock(65), "1:05");
});

test("the transcript file says what the website says", () => {
  assert.equal(readFileSync("video/transcript.md", "utf8"), transcript);
});

test("the video starts before it has finished loading, and is small", async () => {
  const path = `public${guide.src}`;
  assert.ok(statSync(path).size < 10_000_000);
  // The index has to come before the pictures, or nothing plays until the end.
  const file = readFileSync(path);
  assert.ok(file.indexOf("moov") < file.indexOf("mdat"));
  const { width, height } = await sharp(`public${guide.poster}`).metadata();
  assert.equal(width! / height!, 16 / 9);
});
