import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { schoolDirections, schoolLocation } from "../src/lib/directions";
import { dateWindowStatus } from "../src/lib/school-research";
import { schoolPhotos } from "../src/lib/school-photos";

test("both map providers receive the verified destination without collecting an origin", () => {
  const links = schoolDirections(),
    google = new URL(links.google),
    apple = new URL(links.apple);
  assert.equal(google.hostname, "www.google.com");
  assert.equal(google.pathname, "/maps/dir/");
  assert.equal(google.searchParams.get("api"), "1");
  assert.equal(
    google.searchParams.get("destination_place_id"),
    schoolLocation.googlePlaceId,
  );
  assert.equal(
    google.searchParams.get("destination"),
    "-25.5760033,28.0172319",
  );
  assert.equal(apple.hostname, "maps.apple.com");
  assert.equal(apple.pathname, "/directions");
  assert.equal(
    apple.searchParams.get("destination"),
    google.searchParams.get("destination"),
  );
  assert.equal(apple.searchParams.get("mode"), "driving");
  assert.ok(
    !google.searchParams.has("origin") && !apple.searchParams.has("source"),
  );
});
test("admissions window labels change at South African midnight and include the closing day", () => {
  assert.equal(
    dateWindowStatus(
      "2026-11-23",
      "2026-12-04",
      new Date("2026-11-22T21:59:59Z"),
    ),
    "Upcoming",
  );
  assert.equal(
    dateWindowStatus(
      "2026-11-23",
      "2026-12-04",
      new Date("2026-11-22T22:00:00Z"),
    ),
    "Within published window",
  );
  assert.equal(
    dateWindowStatus(
      "2026-11-23",
      "2026-12-04",
      new Date("2026-12-04T21:59:59Z"),
    ),
    "Within published window",
  );
  assert.equal(
    dateWindowStatus(
      "2026-11-23",
      "2026-12-04",
      new Date("2026-12-04T22:00:00Z"),
    ),
    "Past window",
  );
});
test("downloaded photographs are local, dimensioned and optimised with identifying metadata removed", async () => {
  for (const photo of schoolPhotos) {
    assert.ok(photo.src.startsWith("/images/school/"));
    const metadata = await sharp("public" + photo.src).metadata();
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, photo.width);
    assert.equal(metadata.height, photo.height);
    assert.ok((metadata.size || 0) < 500000);
    assert.equal(metadata.exif, undefined);
    assert.equal(metadata.xmp, undefined);
    assert.ok(photo.alt.length > 30 && photo.credit.length > 0);
  }
});
