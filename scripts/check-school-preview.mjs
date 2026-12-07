import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const base = process.argv[2];
if (
  base !== "https://tebogwana-school-preview.vercel.app" &&
  !/^https:\/\/tebogwana-engineering-school-[a-z0-9]+\.vercel\.app$/.test(
    base || "",
  )
)
  throw new Error("Pass the school Preview HTTPS URL");
const options = { redirect: "manual", signal: AbortSignal.timeout(20000) };
const get = async (path) => {
  const response = await fetch(base + path, options);
  return { response, body: await response.text() };
};
const results = await Promise.allSettled([
  (async () => {
    const { response, body } = await get("/");
    assert.equal(response.status, 200);
    assert.ok(body.includes("Tebogwana"));
    assert.ok((body.match(/href="\/speak-up"/g) || []).length >= 2);
    assert.ok(body.includes("school-community.webp"));
    assert.ok(body.includes("school-pride.webp"));
    assert.ok(body.includes("99.1"));
    assert.ok(body.includes("Innovating Today, Empowering Tomorrow"));
    return "homepage public; Speak Up linked in header and footer";
  })(),
  (async () => {
    const { response, body } = await get("/vision-and-mission");
    assert.equal(response.status, 200);
    for (const text of [
      "Embracing Our Tomorrow",
      "Innovating Today, Empowering Tomorrow",
      "Build strong partnerships with parents, communities and institutions",
      "Equip learners with practical, critical-thinking and problem-solving skills",
      "principled professionals in the global economy",
      "Fourth Industrial Revolution (4IR)",
      "regardless of background",
    ])
      assert.ok(body.includes(text), "Missing school statement: " + text);
    assert.ok(
      !body.includes("More information for this page is not available yet"),
    );
    return "school-supplied motto, four mission commitments and full vision rendered";
  })(),
  (async () => {
    const { response, body } = await get("/gallery");
    assert.equal(response.status, 200);
    for (const name of [
      "school-community.webp",
      "school-pride.webp",
      "school-garden.webp",
    ])
      assert.ok(body.includes(name));
    assert.ok(!body.includes("View school photos on Google Maps"));
    return "gallery displays three local school photographs with source credits";
  })(),
  (async () => {
    const { response, body } = await get("/contact");
    assert.equal(response.status, 200);
    for (const value of [
      "1644 Thema Street",
      "012 700 3273",
      "08:00",
      "RBLEKMSv7TLkdngj6",
      "Load Google map",
    ])
      assert.ok(body.includes(value), "Missing contact detail: " + value);
    assert.ok(!body.includes("<iframe"));
    assert.ok(body.includes("https://www.google.com/maps/dir/"));
    assert.ok(body.includes("https://maps.apple.com/directions"));
    assert.ok(body.includes("plmodise@gmail.com"));
    return "verified contacts, Google/Apple directions and opt-in map rendered";
  })(),
  ...[
    ["/news/2025-nsc-results", ["235", "233", "99.1", "DBE"]],
    ["/projects/solar-powered-smart-ambulance", ["Chromadek", "UkM6v6G9lMo"]],
    ["/resources", ["Mind the Gap", "Engineering Graphics and Design CAPS"]],
    ["/events", ["13 January", "8 December", "2027"]],
    ["/admissions", ["23 November", "31 January 2027", "gdeadmissions.gov.za"]],
  ].map(([path, values]) =>
    (async () => {
      const { response, body } = await get(path);
      assert.equal(response.status, 200);
      for (const value of values)
        assert.ok(body.includes(value), "Missing sourced content: " + value);
      return path + " sourced content rendered";
    })(),
  ),
  ...["school-community", "school-pride", "school-garden"].map((name) =>
    (async () => {
      const response = await fetch(
        base + `/images/school/${name}.webp`,
        options,
      );
      assert.equal(response.status, 200);
      assert.ok(response.headers.get("content-type").includes("image/webp"));
      return name + " served locally as WebP";
    })(),
  ),
  (async () => {
    const response = await fetch(
      base +
        "/_next/image?url=%2Fimages%2Fschool%2Fschool-community.webp&w=640&q=85",
      options,
    );
    assert.equal(response.status, 200);
    assert.ok(response.headers.get("content-type").startsWith("image/"));
    return "responsive image optimiser serves school photographs";
  })(),
  (async () => {
    const { response, body } = await get("/speak-up");
    assert.equal(response.status, 200);
    assert.ok(body.includes("Quick exit"));
    assert.ok(body.includes("Online reporting is not open yet"));
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    return "Speak Up urgent-help page public, reporting closed";
  })(),
  (async () => {
    const { response, body } = await get("/register");
    assert.equal(response.status, 200);
    assert.ok(body.includes("New to Braintiq?"));
    return "shared-account registration page rendered";
  })(),
  (async () => {
    const { response } = await get("/portal");
    assert.ok([303, 307].includes(response.status));
    assert.ok(response.headers.get("location").endsWith("/login"));
    return "anonymous portal visit redirected to login";
  })(),
  (async () => {
    const response = await fetch(base + "/api/speak-up", {
      ...options,
      method: "POST",
      headers: { Origin: base },
    });
    assert.equal(response.status, 503);
    return "hosted Speak Up API refuses submissions while closed";
  })(),
  (async () => {
    const response = await fetch(base + "/api/registration", {
      ...options,
      method: "POST",
      headers: { Origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "TESS-" + "a".repeat(32),
        acknowledged: true,
      }),
    });
    assert.equal(response.status, 401);
    return "hosted registration requires verified sign-in";
  })(),
  (async () => {
    const { response, body } = await get("/school-crest.svg?v=4");
    assert.equal(response.status, 200);
    assert.equal(body, await readFile("public/school-crest.svg", "utf8"));
    return "hosted SVG matches the checked source";
  })(),
  (async () => {
    const { response, body } = await get("/sitemap.xml");
    assert.equal(response.status, 200);
    assert.ok(!body.includes("localhost"));
    return "hosted sitemap uses the Preview origin";
  })(),
  ...[
    "/policies",
    "/careers-in-engineering",
    "/fees-and-uniform",
    "/lost-property",
  ].map((path) =>
    (async () => {
      const { response } = await get(path);
      assert.equal(response.status, 200);
      return path + " public";
    })(),
  ),
]);
for (const result of results) {
  if (result.status === "fulfilled") console.log("PASS " + result.value);
  else {
    process.exitCode = 1;
    console.error("FAIL " + result.reason.message);
  }
}
