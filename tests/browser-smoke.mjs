import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const errors = [];
const results = [];
await mkdir("artifacts", { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const slug of [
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
    "contact",
    "privacy",
    "login",
    "admin",
  ]) {
    const response = await page.goto(`${base}/${slug}`, {
      waitUntil: "networkidle",
    });
    assert.equal(response.status(), 200, `/${slug} must load`);
    assert.equal(await page.locator("main").count(), 1);
    assert.ok(await page.locator("h1").count());
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `Desktop overflow on /${slug}`,
    );
    results.push(`Desktop /${slug}: 200, heading, no horizontal overflow`);
  }
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForFunction(() => {
    const crest = document.querySelector(".hero-crest");
    return crest?.complete && crest.naturalWidth > 0;
  });
  await page.screenshot({ path: "artifacts/home-desktop.png", fullPage: true });
  await page.getByText("Our school", { exact: true }).first().click();
  await page.getByRole("link", { name: "Our history", exact: true }).click();
  await page.waitForURL("**/history");
  await page.goto(`${base}/events`);
  await page.getByRole("button", { name: "Month", exact: true }).click();
  const expectedDays = await page.evaluate(() => {
    const current = new Date();
    return new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
  });
  assert.equal(
    await page.locator(".calendar-day:not(.blank)").count(),
    expectedDays,
  );
  const before = await page.locator(".calendar-heading h2").textContent();
  await page.getByRole("button", { name: "Next month" }).click();
  assert.notEqual(
    await page.locator(".calendar-heading h2").textContent(),
    before,
  );
  await page.goto(`${base}/news`);
  await page.getByRole("textbox", { name: "Search news" }).fill("no-match");
  assert.ok(await page.getByText("No matching results").isVisible());
  await page.goto(`${base}/contact`);
  assert.ok(
    await page.getByRole("button", { name: "Send enquiry" }).isDisabled(),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  for (const slug of [
    "",
    "about",
    "events",
    "contact",
    "resources",
    "login",
    "admin",
  ]) {
    await page.goto(`${base}/${slug}`, { waitUntil: "networkidle" });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      `Mobile overflow on /${slug}`,
    );
    results.push(`Mobile /${slug}: no horizontal overflow`);
  }
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForFunction(() => {
    const crest = document.querySelector(".hero-crest");
    return (
      crest?.complete &&
      crest.naturalWidth > 0 &&
      crest.getBoundingClientRect().width > 100
    );
  });
  await page.locator(".hero-crest").scrollIntoViewIfNeeded();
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
    .locator("#main-nav")
    .getByRole("link", { name: "School calendar", exact: true })
    .click();
  await page.waitForURL("**/events");
  assert.equal(
    await page
      .getByRole("button", { name: "Open navigation" })
      .getAttribute("aria-expanded"),
    "false",
  );
  const denied = await page.request.post(`${base}/api/admin/announcements`, {
    headers: { Origin: "https://untrusted.example" },
    data: { value: { title: "Forbidden" } },
  });
  assert.equal(denied.status(), 403);
  const cron = await page.request.get(`${base}/api/cron/notifications`);
  assert.equal(cron.status(), 401);
  assert.deepEqual(errors, [], "No browser runtime errors");
  results.push(
    "Navigation, calendar month controls, search, disabled unconfigured contact, cross-origin mutation rejection and cron authentication passed.",
  );
  await writeFile(
    "artifacts/browser-report.json",
    JSON.stringify({ base, results, errors }, null, 2),
  );
  console.log(results.join("\n"));
} finally {
  await browser.close();
}
