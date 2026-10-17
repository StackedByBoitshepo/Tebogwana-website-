import test from "node:test";
import assert from "node:assert/strict";
import { enquirySchema, validateRecord } from "../src/lib/modules";
import { detectMime } from "../src/lib/files";
test("contact validation rejects honeypots, missing consent and oversized messages", () => {
  const value = {
    name: "Test fixture",
    email: "test@example.invalid",
    subject: "General enquiry",
    message: "A valid enquiry message.",
    consent: true,
    website: "",
    token: "test-token",
  };
  assert.ok(enquirySchema.safeParse(value).success);
  for (const patch of [
    { website: "spam" },
    { consent: false },
    { message: "x".repeat(5001) },
    { email: "invalid" },
  ])
    assert.ok(!enquirySchema.safeParse({ ...value, ...patch }).success);
});
test("record validation rejects unrecognised properties and unsafe URLs", () => {
  assert.throws(() =>
    validateRecord("departments", { title: "Test", author_id: "injected" }),
  );
  assert.throws(() =>
    validateRecord("school_projects", {
      title: "Test",
      category_id: null,
      media_id: null,
      development_status: "Planning",
      video_url: "javascript:alert(1)",
    }),
  );
});
test("file signatures reject disguised executable or SVG uploads", () => {
  assert.equal(
    detectMime(new TextEncoder().encode('<svg onload="alert(1)"/>')),
    null,
  );
  assert.equal(
    detectMime(new TextEncoder().encode("%PDF-1.7")),
    "application/pdf",
  );
  assert.equal(detectMime(new Uint8Array([255, 216, 255, 0])), "image/jpeg");
});
test("calendar validation handles UTC+02:00 and rejects reversed dates", () => {
  assert.throws(() =>
    validateRecord("events", {
      title: "Test",
      starts_at: "2026-10-17T12:00:00+02:00",
      ends_at: "2026-10-17T11:00:00+02:00",
      location: "Test fixture",
    }),
  );
  assert.equal(
    new Date("2026-10-17T12:00:00+02:00").toISOString(),
    "2026-10-17T10:00:00.000Z",
  );
});
