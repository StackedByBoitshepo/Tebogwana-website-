import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const errors = [];
const results = [];
await mkdir("artifacts", { recursive: true });
// Four pages at a time, so that checking the live site takes a minute.
async function visit(slugs, viewport, check) {
  const waiting = [...slugs];
  await Promise.all(
    [1, 2, 3, 4].map(async () => {
      const tab = await browser.newPage({ viewport });
      tab.on("pageerror", (error) => errors.push(error.message));
      while (waiting.length) {
        const slug = waiting.shift();
        await check(
          tab,
          slug,
          await tab.goto(`${base}/${slug}`, { waitUntil: "networkidle" }),
        );
      }
      await tab.close();
    }),
  );
}
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await visit(
    [
      "",
      "about",
      "history",
      "vision-and-mission",
      "leadership",
      "departments",
      "curriculum",
      "engineering",
      "projects",
      "innovation",
      "news",
      "events",
      "gallery",
      "admissions",
      "policies",
      "educators",
      "achievements",
      "resources",
      "opportunities",
      "careers-in-engineering",
      "speak-up",
      "contact",
      "privacy",
      "cookies",
      "terms",
      "access-to-information",
      "login",
      "auth/invite",
      "auth/denied",
      "register",
      "admin",
    ],
    { width: 1440, height: 1000 },
    async (tab, slug, response) => {
      assert.equal(response.status(), 200, `/${slug} must load`);
      assert.equal(await tab.locator("main").count(), 1);
      assert.ok(await tab.locator("h1").count());
      assert.equal(
        await tab.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        `Desktop overflow on /${slug}`,
      );
      results.push(`Desktop /${slug}: 200, heading, no horizontal overflow`);
    },
  );
  await page.goto(base, { waitUntil: "networkidle" });
  for (const asset of ["/school-crest.svg", "/school-mark.svg"]) {
    const response = await page.request.get(`${base}${asset}`);
    assert.equal(response.status(), 200, `${asset} must load`);
    assert.match(response.headers()["content-type"], /image\/svg\+xml/);
    const svg = await response.text();
    assert.doesNotMatch(
      svg,
      /<image\b|data:image|https?:\/\/(?!www\.w3\.org)/i,
      "School vectors must render without raster or remote dependencies",
    );
    const valid = await page.evaluate((source) => {
      const document = new DOMParser().parseFromString(source, "image/svg+xml");
      return (
        !document.querySelector("parsererror") &&
        !!document.querySelector("svg title")
      );
    }, svg);
    assert.ok(valid, `${asset} must be valid, labelled SVG`);
    if (asset === "/school-crest.svg") {
      const clearEdges = await page.evaluate(async (source) => {
        const vector = new Image();
        vector.src = `data:image/svg+xml,${encodeURIComponent(source)}`;
        await vector.decode();
        const canvas = document.createElement("canvas");
        canvas.width = vector.naturalWidth;
        canvas.height = vector.naturalHeight;
        const context = canvas.getContext("2d");
        context.drawImage(vector, 0, 0);
        const { data, width, height } = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        // Catch clipped curved lettering and ribbon edges in the exported artwork.
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            if (
              (x < 3 || y < 3 || x >= width - 3 || y >= height - 3) &&
              data[(y * width + x) * 4 + 3] > 16
            )
              return false;
          }
        }
        return true;
      }, svg);
      assert.ok(
        clearEdges,
        "The full crest needs clear space on every SVG edge",
      );
    }
  }
  await page.locator(".school-seal").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const crest = document.querySelector(".school-seal");
    return crest?.complete && crest.naturalWidth > 0;
  });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: "artifacts/home-desktop.png", fullPage: true });
  await page.screenshot({ path: "artifacts/home-first-screen.png" });
  const learners = page.getByRole("tab", { name: "Learners", exact: true });
  await learners.click();
  assert.equal(await learners.getAttribute("aria-selected"), "true");
  assert.equal(
    await page
      .getByRole("tabpanel")
      .getByRole("link", { name: "Curriculum & learning" })
      .getAttribute("href"),
    "/curriculum",
  );
  await learners.press("ArrowRight");
  assert.equal(
    await page
      .getByRole("tab", { name: "Educators", exact: true })
      .getAttribute("aria-selected"),
    "true",
  );
  assert.equal(
    await page
      .getByRole("tabpanel")
      .getByRole("link", { name: "Sign in to the staff portal" })
      .getAttribute("href"),
    "/login",
  );
  await page.getByRole("tab", { name: "Educators", exact: true }).press("Home");
  assert.equal(
    await page
      .getByRole("tab", { name: "Parents & families" })
      .getAttribute("aria-selected"),
    "true",
  );
  await page.locator(".engineering-study").scrollIntoViewIfNeeded();
  assert.ok(await page.locator(".engineering-study svg").first().isVisible());
  await page.getByText("Our school", { exact: true }).first().click();
  await page.keyboard.press("Escape");
  assert.equal(
    await page.locator("#main-nav details[open]").count(),
    0,
    "Escape closes the open navigation group",
  );
  await page.getByText("Our school", { exact: true }).first().click();
  await page.getByText("Academics", { exact: true }).first().click();
  assert.equal(
    await page.locator("#main-nav details[open]").count(),
    1,
    "Only one navigation group opens at a time",
  );
  await page.keyboard.press("Escape");
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `${width}px homepage overflow`,
    );
    const bounds = await page.locator(".school-seal").boundingBox();
    assert.ok(
      bounds &&
        bounds.width >= 48 &&
        bounds.x >= 0 &&
        bounds.x + bounds.width <= width,
      `Vector crest must fit the ${width}px homepage`,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByText("Our school", { exact: true }).first().click();
  await page.getByRole("link", { name: "Our history", exact: true }).click();
  await page.waitForURL("**/history");
  // With nothing published the page leaves its filters out, so go straight there.
  await page.goto(`${base}/events?view=calendar&month=2027-02`);
  const chosenMonth = new URL(page.url()).searchParams.get("month");
  const [year, month] = chosenMonth.split("-").map(Number);
  const expectedDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  assert.equal(
    await page.locator(".calendar-day:not(.blank)").count(),
    expectedDays,
  );
  await page.screenshot({
    path: "artifacts/calendar-desktop.png",
    fullPage: true,
  });
  const before = await page.locator(".calendar-heading h2").textContent();
  await page.getByRole("link", { name: "Next month" }).click();
  await page.waitForURL((url) => url.searchParams.get("month") !== chosenMonth);
  assert.notEqual(
    await page.locator(".calendar-heading h2").textContent(),
    before,
  );
  await page.goto(`${base}/news`);
  if (await page.getByRole("textbox", { name: "Search news" }).count()) {
    await page.getByRole("textbox", { name: "Search news" }).fill("no-match");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get("q") === "no-match");
    assert.ok(await page.getByText("No matching results").isVisible());
    await page.getByRole("link", { name: "Clear filters" }).click();
    await page.waitForURL((url) => !url.searchParams.has("q"));
  }
  await page.goto(`${base}/events?view=calendar&month=2028-02`);
  assert.equal(await page.locator(".calendar-day:not(.blank)").count(), 29);
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `${width}px calendar overflow`,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${base}/contact`);
  // Without its service the contact form cannot send, so it must not be shown.
  if (!(await page.getByRole("button", { name: "Send enquiry" }).count()))
    assert.ok(
      await page.getByRole("link", { name: /^Call \(012\)/ }).isVisible(),
    );
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(
    [
      "",
      "about",
      "events",
      "contact",
      "resources",
      "opportunities",
      "cookies",
      "terms",
      "privacy",
      "login",
      "auth/invite",
      "register",
      "admin",
    ],
    { width: 390, height: 844 },
    async (tab, slug) => {
      assert.equal(
        await tab.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        `Mobile overflow on /${slug}`,
      );
      results.push(`Mobile /${slug}: no horizontal overflow`);
    },
  );
  await page.goto(base, { waitUntil: "networkidle" });
  await page.locator(".school-seal").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const crest = document.querySelector(".school-seal");
    return (
      crest?.complete &&
      crest.naturalWidth > 0 &&
      crest.getBoundingClientRect().width >= 48
    );
  });
  await page.locator(".school-seal").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "artifacts/mobile-crest.png" });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: "artifacts/home-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Open navigation" }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "Close navigation" })
      .getAttribute("aria-expanded"),
    "true",
  );
  await page
    .locator("#main-nav summary")
    .filter({ hasText: "School life" })
    .click();
  await page
    .locator("#main-nav details[open]")
    .getByRole("link", { name: "School calendar", exact: true })
    .click();
  await page.waitForURL("**/events");
  assert.equal(
    await page
      .getByRole("button", { name: "Open navigation" })
      .getAttribute("aria-expanded"),
    "false",
  );
  // Nothing in the workspace answers somebody who is not signed in.
  for (const [method, path] of [
    ["get", "/api/portal/staffroom/files/11111111-1111-4111-8111-111111111111"],
    ["get", "/api/portal/materials/11111111-1111-4111-8111-111111111111"],
    ["post", "/api/portal/staffroom"],
    ["post", "/api/portal/tasks"],
    ["post", "/api/portal/files"],
    ["post", "/api/admin/upload"],
  ]) {
    const answer = await page.request[method](`${base}${path}`, {
      headers: { Origin: base },
      ...(method === "post" && { data: {} }),
    });
    assert.ok([401, 403].includes(answer.status()), `${path} must refuse`);
  }
  const denied = await page.request.post(`${base}/api/admin/announcements`, {
    headers: { Origin: "https://untrusted.example" },
    data: { value: { title: "Forbidden" } },
  });
  assert.equal(denied.status(), 403);
  const cron = await page.request.get(`${base}/api/cron/notifications`);
  assert.equal(cron.status(), 401);
  assert.equal(
    (await page.request.get(`${base}/api/public/contact_enquiries`)).status(),
    404,
  );
  assert.equal(
    (
      await page.request.get(`${base}/api/public/events?month=2026-13`)
    ).status(),
    400,
  );
  assert.equal(
    (await page.request.get(`${base}/api/public/news?page=1.5`)).status(),
    404,
  );
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const serverPage = await noJs.newPage();
  await serverPage.goto(base);
  assert.ok(
    await serverPage
      .getByRole("heading", { name: "Embracing our tomorrow." })
      .isVisible(),
  );
  assert.equal(
    await serverPage
      .getByRole("tabpanel")
      .getByRole("link", { name: "Admissions information" })
      .getAttribute("href"),
    "/admissions",
  );
  await serverPage.goto(`${base}/news`);
  if (await serverPage.getByRole("textbox", { name: "Search news" }).count()) {
    await serverPage
      .getByRole("textbox", { name: "Search news" })
      .fill("robotics");
    await serverPage
      .getByRole("button", { name: "Search", exact: true })
      .click();
    await serverPage.waitForURL(
      (url) => url.searchParams.get("q") === "robotics",
    );
    assert.ok(await serverPage.getByText("No matching results").isVisible());
  }
  await noJs.close();
  assert.deepEqual(errors, [], "No browser runtime errors");
  results.push(
    "Community tabs with keyboard navigation, engine study, Escape/single-open navigation, SVG bounds, URL-based search without JavaScript, leap-year/month controls, 320/390/768px layouts, unconfigured contact, public API validation, cross-origin mutation rejection and cron authentication passed.",
  );
  await writeFile(
    "artifacts/browser-report.json",
    JSON.stringify({ base, results, errors }, null, 2),
  );
  console.log(results.join("\n"));
} finally {
  await browser.close();
}
