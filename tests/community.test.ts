import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  reportSchema,
  requestAccessSchema,
  materialSchema,
} from "../src/lib/community";
import { SpeakUpForm } from "../src/components/speak-up-form";
import { RegistrationForm } from "../src/components/registration-form";
import sharp from "sharp";
import { sanitiseEvidence } from "../src/lib/evidence-image";
test("evidence re-encoding strips EXIF and rejects malformed image bytes", async () => {
  const input = await sharp({
    create: { width: 80, height: 60, channels: 3, background: "white" },
  })
    .withExif({ IFD0: { Artist: "TEST identifying metadata" } })
    .jpeg()
    .toBuffer();
  assert.ok((await sharp(input).metadata()).exif);
  const output = await sanitiseEvidence(input);
  const meta = await sharp(output).metadata();
  assert.equal(meta.format, "png");
  assert.equal(meta.exif, undefined);
  assert.equal(meta.xmp, undefined);
  assert.equal(meta.iptc, undefined);
  assert.equal(meta.width, 80);
  assert.equal(meta.height, 60);
  await assert.rejects(() => sanitiseEvidence(Buffer.from("not an image")));
});
test("anonymous report validation refuses identity fields and excessively long reports", () => {
  const value = {
    incident_type: "verbal",
    location: "TEST place",
    happened: "TEST approximate time",
    description: "TEST incident description",
    involved: "",
  };
  assert.ok(reportSchema.safeParse(value).success);
  for (const name of ["name", "email", "ip", "user_id", "session_id"]) {
    assert.equal(
      reportSchema.safeParse({ ...value, [name]: "TEST identifying data" })
        .success,
      false,
    );
  }
  assert.equal(
    reportSchema.safeParse({ ...value, description: "x".repeat(6001) }).success,
    false,
  );
  assert.equal(
    reportSchema.safeParse({ ...value, website: "bot" }).success,
    false,
  );
});
test("school registration accepts no self-assigned roles, grades or weak codes", () => {
  const value = {
    email: "test@example.invalid",
    code: "TESS-" + "a".repeat(32),
    acknowledged: true,
  };
  assert.ok(requestAccessSchema.safeParse(value).success);
  assert.equal(
    requestAccessSchema.safeParse({ ...value, role: "super_admin" }).success,
    false,
  );
  assert.equal(
    requestAccessSchema.safeParse({ ...value, grade: 12 }).success,
    false,
  );
  assert.equal(
    requestAccessSchema.safeParse({ ...value, code: "guessable" }).success,
    false,
  );
  assert.equal(
    requestAccessSchema.safeParse({ ...value, acknowledged: false }).success,
    false,
  );
});
test("teaching material validates grades, term and material types", () => {
  const value = {
    title: "TEST",
    grade: "10",
    term: "1",
    subject: "TEST subject",
    kind: "Timetable",
  };
  assert.ok(materialSchema.safeParse(value).success);
  assert.equal(
    materialSchema.safeParse({ ...value, grade: 13 }).success,
    false,
  );
  assert.equal(materialSchema.safeParse({ ...value, term: 5 }).success, false);
  assert.equal(
    materialSchema.safeParse({ ...value, owner_id: "spoof" }).success,
    false,
  );
});
test("Speak Up exposes safety help and quick exit with no identity fields or enabled unconfigured submissions", () => {
  const closed = renderToStaticMarkup(
    createElement(SpeakUpForm, { enabled: false }),
  );
  const open = renderToStaticMarkup(
    createElement(SpeakUpForm, { enabled: true }),
  );
  for (const html of [closed, open]) {
    assert.match(html, /Quick exit/);
    assert.match(html, /trusted adult now/);
    assert.match(html, /tel:116/);
    assert.doesNotMatch(html, /name="(?:name|email|ip|user_id)"/);
  }
  // While nobody is reading reports there must be nothing to fill in, so a
  // child cannot write one and believe it was sent.
  assert.match(closed, /not open yet/);
  assert.doesNotMatch(closed, /<form|<textarea|Send report/);
  assert.match(open, /Send report/);
  const register = renderToStaticMarkup(
    createElement(RegistrationForm, { enabled: false }),
  );
  assert.match(register, /Request approval/);
  assert.match(register, /database setup/);
});
