// Signs in as each kind of person and uses the site the way they would.
// Needs a build made for the test backend: npm run test:e2e does both.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { startBackend } from "./backend.mjs";
import { testTotp } from "../helpers/totp.mjs";
import { wordFile } from "../helpers/office.mjs";

const site = "http://localhost:3100";
const backend = await startBackend();
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", "3100"],
  { stdio: ["ignore", "pipe", "pipe"] },
);
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));
for (let i = 0; i < 60; i++) {
  if (
    await fetch(`${site}/login`).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((r) => setTimeout(r, 500));
}
await mkdir("artifacts/e2e", { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
let failed = 0;
const only = process.argv[2]?.split("|");
async function step(title, work) {
  if (
    only &&
    !only.some((part) => title.includes(part)) &&
    !title.startsWith("*")
  )
    return;
  try {
    await work();
    console.log(`ok    ${title}`);
  } catch (error) {
    failed++;
    for (const [who, page] of Object.entries({ head, teacher, learner }))
      await page
        .screenshot({
          path: `artifacts/e2e/failed-${title.replace(/\W+/g, "-").slice(0, 40)}-${who}.png`,
        })
        .catch(() => {});
    console.log(
      `FAIL  ${title}\n      ${String(error.message).split("\n").slice(0, 6).join("\n      ")}`,
    );
  }
}
const noise = [];
// The page's own rules rightly block a local test backend, so they are lifted
// here and checked separately against the deployed site.
async function person(viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({
    bypassCSP: true,
    viewport,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => noise.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !/status of 4\d\d/.test(m.text()))
      noise.push(`${page.url()} ${m.text().slice(0, 200)}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 500) noise.push(`${r.status()} ${r.url()}`);
  });
  page.on("dialog", (d) => d.accept());
  // Says yes to every question the workspace asks before it does something.
  await page.addInitScript(() =>
    new MutationObserver(() =>
      document
        .querySelector("dialog.ask-first[open] button:last-of-type")
        ?.click(),
    ).observe(document, { childList: true, subtree: true, attributes: true }),
  );
  return page;
}
const lastCode = (email) =>
  backend.mail
    .filter((m) => m.to[0] === email)
    .at(-1)
    ?.subject.match(/^\d{3} \d{3}/)?.[0];
async function signIn(page, email, start = "/login", skip = true) {
  if (skip) await backend.skipWait();
  const before = backend.mail.length;
  await page.goto(site + start);
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByRole("heading", { name: "Check your email" }).waitFor();
  for (let i = 0; i < 40 && backend.mail.length === before; i++)
    await page.waitForTimeout(100);
  await page.getByLabel("Six-digit code").fill(lastCode(email));
}
const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const heading = (page, name) =>
  page.getByRole("heading", { name, level: 1 }).waitFor();
const pdf = {
  name: "notes.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n%test file for the library\n"),
};
const word = {
  name: "term plan.docx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  buffer: wordFile(),
};
const png = {
  name: "photo.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};

await backend.addUser("head@example.invalid", "Head Teacher", "super_admin");
await backend.addUser("office@example.invalid", "Office Admin", "school_admin");
await backend.addUser("learner@example.invalid", "Learner Nine", "learner", 9);
await backend.addUser("outsider@example.invalid");

const head = await person(),
  teacher = await person(),
  learner = await person({ width: 390, height: 844 });
try {
  await step("* principal signs in and sets up two-step", async () => {
    await signIn(head, "head@example.invalid");
    await head
      .getByRole("button", { name: "I have the app, continue" })
      .click();
    await head.getByLabel("Six-digit code from the app").fill("000000");
    await head.getByText("That code did not work").waitFor();
    await head.getByLabel("Six-digit code from the app").fill(testTotp(secret));
    await head.waitForURL("**/admin");
    await head.getByRole("heading", { name: /Head Teacher/ }).waitFor();
  });
  await step("a right code works whatever was in the box first", async () => {
    const page = await person(),
      email = "office@example.invalid",
      box = page.getByLabel("Six-digit code");
    const add = (text) =>
      page.evaluate((t) => document.execCommand("insertText", false, t), text);
    await backend.skipWait();
    await page.goto(`${site}/login`);
    const field = page.getByLabel("Email address");
    await field.fill(email);
    const old = await field.elementHandle();
    const before = backend.mail.length;
    await page.getByRole("button", { name: "Email me a code" }).click();
    await box.waitFor();
    // The code box must be a new one, or browsers fill the address into it.
    if (await old.evaluate((element) => element.isConnected))
      throw new Error("The email box was reused for the code");
    for (let i = 0; i < 40 && backend.mail.length === before; i++)
      await page.waitForTimeout(100);
    const right = lastCode(email),
      wrong = right === "111 111" ? "222222" : "111111";
    await box.fill("office19x@example.invalid");
    if (await box.inputValue())
      throw new Error("An address left digits behind");
    await box.pressSequentially(wrong);
    await page.getByText("That code is not right").waitFor();
    if (await box.inputValue()) throw new Error("A refused code was kept");
    await box.pressSequentially("19");
    await add(right);
    await page.waitForURL("**/auth/mfa**");
    await page.context().close();
  });
  await step("wrong addresses are real 404s with a way back", async () => {
    const page = await person({ width: 390, height: 844 });
    for (const path of ["/no-such-page", "/news/no-such-story", "/a/b/c"]) {
      const reply = await page.goto(site + path);
      assert.equal(reply.status(), 404, path);
      await page.getByRole("heading", { name: "missing part" }).waitFor();
    }
    await page.getByRole("link", { name: "Back to the home page" }).click();
    await page.waitForURL(`${site}/`);
    await heading(page, /Embracing/);
    await page.context().close();
    // In the workspace the menu stays, so people are not thrown out of it.
    await head.goto(`${site}/admin/no-such-thing`);
    await head
      .getByRole("heading", { name: "That page is not in your workspace." })
      .waitFor();
    assert.ok(
      await head.getByRole("link", { name: "Staffroom" }).first().count(),
    );
  });
  await step(
    "shared links carry a picture and phones get an icon",
    async () => {
      const page = await person();
      const tag = (selector, name = "content") =>
        page.locator(selector).first().getAttribute(name);
      for (const [path, title] of [
        ["/", /^Tebogwana Engineering School/],
        ["/admissions", /^Admissions/],
        ["/news/2025-nsc-results", /Tebogwana$/],
        ["/login", /^School sign-in/],
      ]) {
        await page.goto(site + path);
        assert.match(await tag('meta[property="og:title"]'), title);
        assert.ok(await tag('meta[property="og:description"]'), path);
        const picture = await tag('meta[property="og:image"]');
        assert.ok(picture.startsWith(`${site}/`), picture);
        for (const url of [
          picture,
          new URL(await tag('link[rel="apple-touch-icon"]', "href"), site).href,
        ]) {
          const reply = await page.request.get(url);
          assert.equal(reply.status(), 200, url);
          assert.equal(reply.headers()["content-type"], "image/png");
        }
      }
      const list = await page.request.get(
        new URL(await tag('link[rel="manifest"]', "href"), site).href,
      );
      assert.equal(list.status(), 200);
      for (const icon of (await list.json()).icons)
        assert.equal((await page.request.get(site + icon.src)).status(), 200);
      await page.context().close();
    },
  );
  await step("an address not on the list is told who to contact", async () => {
    const page = await person({ width: 390, height: 844 });
    const before = backend.mail.length;
    const button = page.getByRole("button", { name: "Email me a code" });
    const notice = page.getByText("You are not on the invite list");
    // One nobody has heard of, and one with an account but no school role.
    for (const [path, email] of [
      ["/login", "stranger@example.invalid"],
      ["/auth/invite", "outsider@example.invalid"],
    ]) {
      await page.goto(site + path);
      await page.getByLabel("Email address").fill(email);
      await button.click();
      await notice.waitFor();
      await page.getByText(`${email} was never added`).waitFor();
      assert.equal(
        await page
          .getByRole("link", { name: "hello@omnitechworks.com" })
          .first()
          .getAttribute("href"),
        "mailto:hello@omnitechworks.com",
      );
    }
    // Correcting the address carries on as normal.
    await backend.skipWait();
    await page.getByLabel("Email address").fill("office@example.invalid");
    await button.click();
    await page.getByRole("heading", { name: "Check your email" }).waitFor();
    assert.equal(await notice.count(), 0);
    for (let i = 0; i < 40 && backend.mail.length === before; i++)
      await page.waitForTimeout(100);
    assert.deepEqual(
      backend.mail.slice(before).map((mail) => mail.to[0]),
      ["office@example.invalid"],
    );
    // Somebody trying address after address stops learning anything.
    const ask = (email) =>
      page.evaluate(
        async (email) =>
          (
            await fetch("/api/invite", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "request", email }),
            })
          ).json(),
        email,
      );
    for (let i = 0; i < 9; i++) await ask(`guess${i}@example.invalid`);
    assert.deepEqual(
      await ask("guess@example.invalid"),
      await ask("office@example.invalid"),
    );
    await page.context().close();
  });
  await step("staff can watch or read how the portal works", async () => {
    for (const width of [390, 1280]) {
      const page = await person({ width, height: 844 });
      const wanted = [];
      page.on("request", (request) => wanted.push(request.url()));
      for (const path of ["/login", "/auth/invite"]) {
        await page.goto(site + path);
        // The form stays first; the guide is one tap away.
        const button = page.getByRole("button", { name: "Email me a code" });
        const form = await button.boundingBox();
        const guide = page.locator("#portal-guide");
        assert.ok(form.y < (await guide.boundingBox()).y);
        await page.getByRole("link", { name: "See how it works" }).click();
        await guide.getByRole("heading", { level: 2 }).waitFor();
        await guide.getByText("Read it instead").click();
        await guide
          .getByRole("heading", { name: "1. Open your invitation" })
          .waitFor();
        assert.equal(await guide.getByRole("listitem").count(), 12);
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
          0,
        );
      }
      // Nobody pays for a video they did not ask for.
      assert.equal(wanted.filter((url) => url.endsWith(".mp4")).length, 0);
      const video = page.locator("#portal-guide video");
      const length = await video.evaluate(async (el) => {
        el.muted = true;
        await el.play();
        return el.duration;
      });
      assert.ok(Math.abs(length - 87) < 0.2, `it lasts ${length}s`);
      await page.context().close();
    }
  });
  await step("public pages can be read without JavaScript", async () => {
    const plain = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page = await plain.newPage();
    for (const [path, title] of [
      ["/", /Embracing/],
      ["/about", /About our school/],
    ]) {
      await page.goto(site + path);
      await heading(page, title);
      assert.equal(await page.getByText("Loading the page").isVisible(), false);
      const top = await page
        .locator("main.loading-screen ~ div main, main:not(.loading-screen)")
        .first()
        .boundingBox();
      const foot = await page.locator("body > footer").boundingBox();
      assert.ok(top.y < foot.y, `${path}: the page comes before the footer`);
    }
    await plain.close();
  });
  await step("legal pages, and a cookie note that stays away", async () => {
    const page = await person({ width: 390, height: 844 });
    await page.goto(site);
    await page.locator(".cookie-notice").waitFor();
    // It must not cover the menu, and it comes back until it is answered.
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page.locator(".cookie-notice").waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Close navigation" }).click();
    await page.locator(".cookie-notice").waitFor();
    await page
      .locator(".cookie-notice")
      .getByRole("button", { name: "OK" })
      .click();
    for (const [path, title] of [
      ["privacy", "Privacy notice"],
      ["cookies", "Cookie policy"],
      ["terms", "Terms of use"],
      ["access-to-information", "Access to information"],
    ]) {
      const response = await page.goto(`${site}/${path}`);
      assert.equal(response.status(), 200, path);
      await heading(page, title);
      assert.equal(await page.locator(".cookie-notice").count(), 0);
      assert.ok(
        await page.locator(`footer a[href="/${path}"]`).first().isVisible(),
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${path} is wider than the phone`,
      );
    }
    // A visitor who never signs in is given no cookies at all.
    assert.deepEqual(await page.context().cookies(), []);
  });
  await step("signed-in people skip the sign-in page", async () => {
    await head.goto(`${site}/login`);
    await head.waitForURL("**/admin");
  });
  await step("* principal invites a teacher", async () => {
    await head.goto(`${site}/portal/access`);
    await head.getByLabel("Full name").fill("Thandi Teacher");
    await head.getByLabel("Email address").fill("Teacher@example.invalid");
    await head.getByRole("button", { name: "Send invitation" }).click();
    await head
      .getByText("Invitation sent to teacher@example.invalid")
      .waitFor();
    const invitation = backend.mail.at(-1);
    assert.match(invitation.subject, /invited to the Tebogwana staff portal/);
    assert.match(invitation.html, /href="[^"]+\/auth\/invite"/);
    // A code here could never be used: the page sends its own.
    assert.doesNotMatch(invitation.text, /\b\d{3} ?\d{3}\b/);
    await head.getByText("Invited, not joined yet").waitFor();
  });
  await step("sending again straight away says so", async () => {
    await head.getByRole("button", { name: "Send again" }).click();
    await head.getByText("no email was sent").waitFor();
  });
  await step("* teacher accepts and lands in the workspace", async () => {
    // Straight after the invitation, with no pause allowed for: somebody who
    // opens it at once must still be sent a code.
    await signIn(teacher, "teacher@example.invalid", "/auth/invite", false);
    await teacher.waitForURL("**/admin");
    await teacher.getByRole("heading", { name: /Thandi Teacher/ }).waitFor();
    assert.equal(
      await teacher.getByRole("link", { name: "Invite & approve" }).count(),
      0,
    );
  });
  await step("* staffroom: message, reply, react, pin", async () => {
    await head.goto(`${site}/portal/staffroom`);
    const box = head.getByLabel("Message General");
    await box.fill("Meeting at 14:30 <b>today</b> www https://example.com/a.");
    await head.getByRole("button", { name: "Send", exact: true }).click();
    await head.getByText("Meeting at 14:30 <b>today</b>").waitFor();
    assert.equal(
      await head
        .getByRole("link", { name: "https://example.com/a" })
        .getAttribute("href"),
      "https://example.com/a",
    );
    assert.equal(await box.inputValue(), "");
    await teacher.goto(`${site}/portal/staffroom`);
    await teacher.getByText("Head Teacher").first().waitFor();
    await teacher.getByRole("button", { name: "Reply" }).click();
    await teacher.getByLabel("Your reply").fill("I will be there");
    await teacher.getByRole("button", { name: "Send reply" }).click();
    await teacher.getByText("I will be there").waitFor();
    await teacher.getByRole("button", { name: /^Seen/ }).click();
    await teacher
      .getByRole("button", { name: "Seen 1", pressed: true })
      .waitFor();
    // Somebody else's message offers no way to change or remove it.
    assert.equal(await teacher.locator(".room-more").count(), 0);
    await head.reload();
    await head.getByRole("button", { name: /^Seen 1/ }).waitFor();
    await head.locator(".room-more summary").click();
    await head.getByRole("button", { name: "Pin message" }).click();
    await head.getByText("1 pinned", { exact: true }).waitFor();
  });
  await step("staffroom: change your own message and reply", async () => {
    await teacher.goto(`${site}/portal/staffroom`);
    await teacher.getByRole("button", { name: "Edit reply" }).click();
    await teacher.getByLabel("Change your message").fill("I will be late");
    await teacher.getByRole("button", { name: "Save" }).click();
    await teacher.getByText("I will be late").waitFor();
    await teacher.getByText("(edited)").waitFor();
    await head.goto(`${site}/portal/staffroom`);
    await head.locator(".room-more summary").first().click();
    await head.getByRole("button", { name: "Edit message" }).click();
    await head.getByLabel("Change your message").fill("Meeting at 15:00");
    await head.getByRole("button", { name: "Save" }).click();
    await head.locator(".room-body", { hasText: "Meeting at 15:00" }).waitFor();
  });
  await step("staffroom: channels, files and what is new", async () => {
    const phone = await person({ width: 390, height: 844 });
    await phone.context().addCookies(await teacher.context().cookies());
    await head.goto(`${site}/portal/staffroom`);
    await head.getByRole("button", { name: "Add a channel" }).click();
    await head.getByLabel("Channel name").fill("Matric exams");
    await head.getByRole("button", { name: "Add channel" }).click();
    await head.getByRole("heading", { name: "Matric exams" }).waitFor();
    await head.getByRole("button", { name: "Attach a file" }).click();
    await head.locator("input[type=file]").setInputFiles(word);
    await head.getByText("term plan.docx", { exact: true }).waitFor();
    await head.getByRole("button", { name: "Send", exact: true }).click();
    const file = head.getByRole("link", { name: /term plan\.docx/ });
    await file.waitFor();
    const [download] = await Promise.all([
      head.waitForEvent("download"),
      file.click(),
    ]);
    assert.equal(download.suggestedFilename(), "term plan.docx");
    // The teacher is told, on the phone, and it clears once it has been read.
    await phone.goto(`${site}/admin`);
    await phone
      .getByRole("link", { name: /Staffroom/ })
      .locator(".count:visible")
      .first()
      .waitFor();
    await phone.locator(".ws-tabbar").getByText("Staffroom").click();
    await phone.getByRole("link", { name: /Matric exams 1/ }).click();
    await phone.getByRole("link", { name: /term plan\.docx/ }).waitFor();
    await phone.locator(".ws-tabbar .count").waitFor({ state: "detached" });
    await phone.getByRole("button", { name: "Attach a file" }).click();
    await phone.locator("input[type=file]").setInputFiles(png);
    await phone.getByLabel("Message Matric exams").fill("The venue");
    await phone.getByRole("button", { name: "Send", exact: true }).click();
    const picture = phone.getByRole("img", { name: "photo.png" });
    await picture.waitFor();
    await picture.scrollIntoViewIfNeeded();
    await phone.waitForFunction(
      () => document.querySelector(".room-image img")?.naturalWidth > 0,
    );
    assert.equal(
      await phone.getByRole("button", { name: "Add a channel" }).count(),
      0,
    );
    // Messages arrive by themselves, with nobody pressing refresh.
    await head.goto(phone.url());
    await head.getByLabel("Message Matric exams").fill("Thank you");
    await head.getByRole("button", { name: "Send", exact: true }).click();
    await phone.mouse.wheel(0, 10);
    await phone.getByText("Thank you").waitFor({ timeout: 40000 });
    await head.getByRole("button", { name: "Change this channel" }).click();
    await head.getByRole("button", { name: "Close this channel" }).click();
    await head.getByRole("heading", { name: "General" }).waitFor();
    assert.equal(
      await head.getByRole("link", { name: /Matric exams/ }).count(),
      0,
    );
    await phone.context().close();
  });
  await step("tasks: add, move, late, finish", async () => {
    await head.goto(`${site}/portal/tasks`);
    await head.getByRole("button", { name: "Add a task" }).click();
    await head.getByLabel("What needs doing?").fill("Print the programme");
    await head
      .getByLabel("Who will do it?")
      .selectOption({ label: "Thandi Teacher" });
    await head.getByLabel("When is it due?").fill("2026-01-05");
    await head.getByLabel("How important is it?").selectOption("high");
    await head.getByRole("button", { name: "Add task" }).click();
    await head.getByText("Late, was due").waitFor();
    await teacher.goto(`${site}/admin`);
    await teacher.getByRole("link", { name: /Print the programme/ }).click();
    await teacher.getByRole("button", { name: "Mine" }).click();
    const where = teacher.getByLabel("Where is Print the programme?");
    await where.selectOption("doing");
    await teacher
      .getByRole("region", { name: "Doing" })
      .getByText("Print the programme")
      .waitFor();
    await teacher.waitForLoadState("networkidle");
    await teacher.reload();
    assert.equal(await where.inputValue(), "doing");
    // Only whoever added it, or an administrator, can throw it away.
    await teacher.getByRole("button", { name: "Print the programme" }).click();
    assert.equal(
      await teacher.getByRole("button", { name: "Delete" }).count(),
      0,
    );
    await teacher.getByLabel("Where is it now?").selectOption("done");
    await teacher.getByRole("button", { name: "Save task" }).click();
    await teacher
      .getByRole("region", { name: "Done" })
      .getByText("Print the programme")
      .waitFor();
    await head.reload();
    await head.getByRole("button", { name: "Print the programme" }).click();
    await head.getByRole("button", { name: "Delete" }).click();
    await head.getByText("Finished tasks land here.").waitFor();
  });
  await step("teacher cannot pin through the database", async () => {
    const id = (
      await backend.db.query(
        "select id from auth.users where email='teacher@example.invalid'",
      )
    ).rows[0].id;
    await backend.db.query(
      "insert into tebogwana.staff_posts(author_id,body) values($1,'mine')",
      [id],
    );
    await assert.rejects(() =>
      backend.db.transaction(async (tx) => {
        await tx.query(
          "select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",
          [id, JSON.stringify({ sub: id, aal: "aal1" })],
        );
        await tx.exec("set local role authenticated");
        const done = await tx.query(
          "update public.tebogwana_staff_posts set pinned=true where author_id=$1 returning id",
          [id],
        );
        if (!done.rows.length) throw new Error("blocked");
      }),
    );
  });
  await step(
    "teacher writes a draft, principal publishes, public sees it",
    async () => {
      await teacher.goto(`${site}/admin/announcements?new=1`);
      await teacher.getByLabel(/^Title/).fill("Robotics open day");
      await teacher
        .getByLabel(/^Content/)
        .fill("Bring a friend.\n\nDoors open at nine.");
      await teacher.getByRole("button", { name: "Save", exact: true }).click();
      await teacher.getByText("Draft saved for administrator review").waitFor();
      await head.goto(`${site}/admin`);
      await head.getByText("announcement is waiting to be published").click();
      await head.getByRole("button", { name: "Publish", exact: true }).click();
      await head.getByText("It is live on the website").waitFor();
      const visitor = await person();
      await visitor.goto(`${site}/news`);
      await visitor.getByText("Robotics open day").first().waitFor();
      await visitor
        .getByRole("textbox", { name: "Search news" })
        .fill("robotics");
      await visitor
        .getByRole("search", { name: "Find news" })
        .getByRole("button", { name: "Search", exact: true })
        .click();
      await visitor
        .getByRole("link", { name: /Robotics open day/ })
        .first()
        .click();
      await visitor.getByText("Doors open at nine.").waitFor();
      await visitor.goto(site);
      await visitor
        .getByRole("link", { name: /^Announcement.*Robotics open day/ })
        .first()
        .waitFor();
      assert.ok(await visitor.locator("main .notice-icon").first().isVisible());
      await teacher.reload();
      assert.ok(
        await teacher.getByRole("button", { name: "Edit" }).isDisabled(),
      );
    },
  );
  await step("event form refuses an end before its start", async () => {
    await head.goto(`${site}/admin/events?new=1`);
    await head.getByLabel(/^Title/).fill("Sports day");
    await head.getByLabel(/^Starts/).fill("2027-03-02T09:00");
    await head.getByLabel(/^Ends/).fill("2027-03-01T09:00");
    await head.getByLabel(/^Location/).fill("Field");
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head.getByText("End must be after start").first().waitFor();
    await head.getByLabel(/^Ends/).fill("2027-03-02T15:00");
    await head.getByLabel("Show it on the website?").selectOption("published");
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head.getByText("Saved.").waitFor();
    const visitor = await person();
    await visitor.goto(`${site}/events?view=calendar&month=2027-03`);
    await visitor.getByText("Sports day").first().waitFor();
  });
  await step("photo upload, then a gallery item needs consent", async () => {
    await head.goto(`${site}/admin/media_assets`);
    await head.locator("input[name=file]").setInputFiles(png);
    await head.getByLabel("Name (optional)").fill("Workshop");
    await head.getByLabel("Who can see the file?").selectOption("public");
    await head.getByLabel(/The school has permission/).check();
    await head.getByRole("button", { name: "Upload", exact: true }).click();
    await head.getByRole("cell", { name: "Workshop" }).first().waitFor();
    await head.goto(`${site}/admin/gallery_items`);
    await head.getByRole("button", { name: /Add gallery item/ }).click();
    await head.getByLabel(/^Title/).fill("In the workshop");
    await head
      .getByLabel("Or use one uploaded before")
      .selectOption({ label: "Workshop" });
    await head.getByLabel("Show it on the website?").selectOption("published");
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head
      .getByText("Publication authorisation is required")
      .first()
      .waitFor();
    await head.getByLabel(/Authorisation to publish/).check();
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head.getByText("Saved. It is live on the website.").waitFor();
  });
  await step("an educator's picture reaches every public page", async () => {
    // As large as a phone takes them, not a tiny sample.
    const plain = Buffer.from(
      await head.evaluate(() => {
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [4032, 3024];
        const paint = canvas.getContext("2d");
        // Soft colour with grain, which is what a camera produces.
        const dots = paint.createImageData(4032, 3024);
        for (let i = 0; i < dots.data.length; i += 4) {
          const at = i / 4,
            grain = Math.random() * 16;
          dots.data[i] = 60 + (at % 4032) / 32 + grain;
          dots.data[i + 1] = 80 + at / 4032 / 32 + grain;
          dots.data[i + 2] = 150 + grain;
          dots.data[i + 3] = 255;
        }
        paint.putImageData(dots, 0, 0);
        return canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
      }),
      "base64",
    );
    // Held upright, so the phone notes that it needs turning, and where it was.
    const note = Buffer.from(
      "Exif\0\0MM\0*\0\0\0\b\0\x02" +
        "\x01\x0e\0\x02\0\0\0\x10\0\0\0\x26" +
        "\x01\x12\0\x03\0\0\0\x01\0\x06\0\0" +
        "\0\0\0\0HOME-ADDRESS-01\0",
      "latin1",
    );
    const photo = Buffer.concat([
      plain.subarray(0, 2),
      Buffer.from([
        0xff,
        0xe1,
        (note.length + 2) >> 8,
        (note.length + 2) & 255,
      ]),
      note,
      plain.subarray(2),
    ]);
    await head.goto(`${site}/admin/educators`);
    await head.getByRole("button", { name: /Add educator/ }).click();
    await head.getByLabel(/^Full name/).fill("Palesa Picture");
    await head.getByLabel(/^Position/).fill("Teacher");
    await head.getByLabel("Show it on the website?").selectOption("published");
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head.getByText("Saved. It is live on the website.").waitFor();
    // Already on the website without one, and given a picture afterwards.
    await head
      .getByRole("row", { name: /Palesa Picture/ })
      .getByRole("button", { name: "Edit" })
      .click();
    await head.locator("input[name=media_id_file]").setInputFiles({
      name: "IMG_2041.JPG",
      mimeType: "image/jpeg",
      buffer: photo,
    });
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head.getByText("Saved. It is live on the website.").waitFor();
    const visitor = await person({ width: 390, height: 844 });
    for (const path of ["educators", ""]) {
      await visitor.goto(`${site}/${path}`);
      const shown = visitor.getByRole("img", {
        name: "Palesa Picture",
        exact: true,
      });
      await shown.scrollIntoViewIfNeeded();
      await visitor.waitForFunction(
        (image) => image.complete && image.naturalWidth > 0,
        await shown.elementHandle(),
      );
    }
    await visitor.goto(`${site}/educators`);
    await visitor.getByRole("link", { name: "Palesa Picture" }).last().click();
    await visitor.waitForURL("**/educators/*");
    const large = visitor.getByRole("img", {
      name: "Palesa Picture",
      exact: true,
    });
    await large.scrollIntoViewIfNeeded();
    await visitor.waitForFunction(
      (image) => image.complete && image.naturalWidth > 0,
      await large.elementHandle(),
    );
    assert.deepEqual(
      await large.evaluate((image) => [
        image.naturalWidth,
        image.naturalHeight,
      ]),
      [1800, 2400],
    );
    const stored = await (
      await visitor.request.get(`${site}${await large.getAttribute("src")}`)
    ).body();
    assert.ok(
      stored.length < photo.length / 2,
      `the picture is made smaller: ${photo.length} to ${stored.length}`,
    );
    assert.ok(photo.includes("HOME-ADDRESS"));
    assert.ok(!stored.includes("HOME-ADDRESS"), "where it was taken is gone");
  });
  await step("a photo goes up whatever the phone or browser does", async () => {
    const draw = (type, side, quality, grain) =>
      head.evaluate(
        ([type, side, quality, grain]) => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = side;
          const paint = canvas.getContext("2d");
          const dots = paint.createImageData(side, side);
          for (let i = 0; i < dots.data.length; i++)
            dots.data[i] = i % 4 === 3 ? 255 : 90 + Math.random() * grain;
          paint.putImageData(dots, 0, 0);
          return canvas.toDataURL(type, quality).split(",")[1];
        },
        [type, side, quality, grain],
      );
    const photo = (name, data, mimeType = "image/jpeg") => ({
      name,
      mimeType,
      buffer: Buffer.from(data, "base64"),
    });
    const usual = photo(
      "WhatsApp Image.jpeg",
      await draw("image/jpeg", 900, 0.9, 12),
    );
    const huge = photo("huge.jpg", await draw("image/jpeg", 3600, 1, 120));
    assert.ok(huge.buffer.length > 20 * 1024 * 1024, "larger than the limit");
    // The smallest GIF there is: a kind the school does not store.
    const other = photo(
      "scan.gif",
      "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
      "image/gif",
    );
    const heic = {
      name: "IMG_1.HEIC",
      mimeType: "image/heic",
      buffer: Buffer.from("\0\0\0\x18ftypheic\0\0\0\0mif1heic", "latin1"),
    };
    await head.goto(`${site}/admin/educators`);
    await head.getByRole("button", { name: /Add educator/ }).click();
    await head.getByLabel(/^Full name/).fill("Tumelo Tap");
    await head.getByLabel("Show it on the website?").selectOption("published");
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head.getByText("Saved. It is live on the website.").waitFor();
    const signedIn = await head.context().storageState();
    async function phone(prepare) {
      const context = await browser.newContext({
        bypassCSP: true,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        storageState: signedIn,
      });
      await context.addInitScript(prepare);
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      await page.goto(`${site}/admin/educators`);
      await page
        .getByRole("row", { name: /Tumelo Tap/ })
        .getByRole("button", { name: "Edit" })
        .tap();
      return page;
    }
    async function pick(page, file) {
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.locator(".file-pick").tap(),
      ]);
      await chooser.setFiles(file);
    }
    const save = (page) =>
      page.getByRole("button", { name: "Save photo" }).tap();
    // On the screen, not only somewhere on a long page.
    const says = async (page, words) => {
      const message = page.getByText(words);
      await message.waitFor();
      await page.waitForFunction(
        (item) => {
          const { top, bottom } = item.getBoundingClientRect();
          return top > 60 && bottom < innerHeight - 66;
        },
        await message.elementHandle(),
      );
    };
    const chosen = (page) => page.getByAltText("The photo you chose");
    const shown = async () => {
      const visitor = await person({ width: 390, height: 844 });
      await visitor.goto(`${site}/educators`);
      const image = visitor.getByRole("img", {
        name: "Tumelo Tap",
        exact: true,
      });
      await image.scrollIntoViewIfNeeded();
      const src = await image.getAttribute("src");
      const answer = await visitor.request.get(new URL(src, site).href);
      assert.equal(answer.headers()["content-type"], "image/jpeg");
      await visitor.context().close();
      return src;
    };
    // A browser that hides pop-up questions and answers "no" by itself.
    const hides = await phone(() => (window.confirm = () => false));
    await pick(hides, heic);
    await hides.getByText("saved as HEIC").waitFor();
    await pick(hides, usual);
    await chosen(hides).waitFor();
    await hides.screenshot({ path: "artifacts/e2e/photo-chosen.png" });
    await save(hides);
    const question = hides.getByRole("dialog");
    await question.getByText("Does the school have permission").waitFor();
    await hides.screenshot({ path: "artifacts/e2e/photo-question.png" });
    await question.getByRole("button", { name: "No, go back" }).tap();
    await says(hides, "Not saved yet.");
    await save(hides);
    await question.getByRole("button", { name: "Yes, show it" }).tap();
    await says(hides, "Saved. It is live on the website.");
    const first = await shown();
    // An older phone, without the newer way of opening pictures.
    const older = await phone(() => delete window.createImageBitmap);
    let last = first;
    for (const file of [huge, other]) {
      await pick(older, file);
      await chosen(older).waitFor();
      await save(older);
      await older.getByRole("button", { name: "Yes, show it" }).tap();
      await says(older, "Saved. It is live on the website.");
      const next = await shown();
      assert.notEqual(next, last, "the new photo replaced the old one");
      last = next;
      if (file === huge)
        await older
          .getByRole("row", { name: /Tumelo Tap/ })
          .getByRole("button", { name: "Edit" })
          .tap();
    }
    await hides.context().close();
    await older.context().close();
  });
  await step("a disguised file is refused", async () => {
    await head.goto(`${site}/admin/media_assets`);
    await head.locator("input[name=file]").setInputFiles({
      ...png,
      buffer: Buffer.from("<script>alert(1)</script>"),
    });
    await head.getByText("That kind of file is not accepted").waitFor();
  });
  await step("teacher's Word file is published by the principal", async () => {
    await teacher.goto(`${site}/admin/documents?new=1`);
    await teacher.getByLabel(/^Title/).fill("Term plan");
    await teacher.locator("input[type=file]").setInputFiles(word);
    await teacher.getByLabel(/^Who can see it/).selectOption("public");
    await teacher.getByRole("button", { name: "Save", exact: true }).click();
    await teacher.getByText("Draft saved for administrator review").waitFor();
    // Teachers can put their own draft right until it has been published.
    await teacher.getByRole("button", { name: "Edit" }).click();
    await teacher.getByLabel(/^Title/).fill("Term one plan");
    await teacher.getByRole("button", { name: "Save", exact: true }).click();
    await teacher.getByRole("cell", { name: "Term one plan" }).waitFor();
    await head.goto(`${site}/admin/documents`);
    await head.getByRole("button", { name: "Publish", exact: true }).click();
    await head.getByText("Published. It is live on the website.").waitFor();
    const visitor = await person({ width: 390, height: 844 });
    await visitor.goto(`${site}/resources`);
    await visitor
      .getByRole("link", { name: /Term one plan/ })
      .first()
      .click();
    const [file] = await Promise.all([
      visitor.waitForEvent("download"),
      visitor
        .getByRole("link", { name: /Download/ })
        .first()
        .click(),
    ]);
    assert.match(file.suggestedFilename(), /\.docx$/);
  });
  await step("bursaries and applications reach the website", async () => {
    await teacher.goto(`${site}/admin/opportunities?new=1`);
    await teacher.getByLabel(/^What is it called/).fill("Engineering bursary");
    await teacher.getByLabel(/^What kind is it/).selectOption("Bursary");
    await teacher.getByLabel(/^Link to apply/).fill("javascript:alert(1)");
    await teacher.getByRole("button", { name: "Save", exact: true }).click();
    await teacher.getByText("That link does not look right").first().waitFor();
    await teacher.getByLabel(/^Link to apply/).fill("www.example.org.za/apply");
    await teacher.getByRole("button", { name: "Save", exact: true }).click();
    await teacher.getByText("Draft saved for administrator review").waitFor();
    await head.goto(`${site}/admin`);
    await head
      .getByText("bursary or application is waiting to be published")
      .click();
    await head.getByRole("button", { name: "Publish", exact: true }).click();
    await head.getByText("Published. It is live on the website.").waitFor();
    const visitor = await person({ width: 390, height: 844 });
    await visitor.goto(`${site}/opportunities`);
    await visitor
      .getByRole("link", { name: /Engineering bursary/ })
      .first()
      .click();
    await visitor
      .locator('main a[href="https://www.example.org.za/apply"]')
      .waitFor();
    await visitor.goto(`${site}/opportunities`);
    await visitor.getByRole("link", { name: /myNSFAS/ }).waitFor();
  });
  await step("* teacher shares material for grade 9", async () => {
    await teacher.goto(`${site}/portal`);
    const form = teacher.locator("#upload");
    await form.getByLabel("Title").fill("Forces notes");
    await form.getByLabel("Grade").selectOption("9");
    await form.getByLabel("Subject").fill("Science");
    await form.locator("input[type=file]").setInputFiles(pdf);
    await form.getByRole("button", { name: "Share with the grade" }).click();
    await teacher.getByText("Shared.").waitFor();
    await teacher.getByRole("heading", { name: "Forces notes" }).waitFor();
  });
  await step("learner reads their grade and nothing else", async () => {
    await signIn(learner, "learner@example.invalid");
    await learner.waitForURL("**/portal");
    await learner.getByRole("heading", { name: "Forces notes" }).waitFor();
    const [file] = await Promise.all([
      learner.waitForEvent("download"),
      learner.getByRole("link", { name: /Download/ }).click(),
    ]);
    assert.match(
      file.suggestedFilename(),
      /forces/i,
      `downloaded as ${file.suggestedFilename()}`,
    );
    assert.equal(await learner.locator("#upload").count(), 0);
    for (const path of ["/admin", "/portal/staffroom", "/admin/profiles"]) {
      await learner.goto(site + path);
      await learner.waitForURL("**/auth/denied");
    }
    await backend.db.exec("update tebogwana.teaching_materials set grade=10");
    await learner.goto(`${site}/portal`);
    assert.equal(
      await learner.getByRole("heading", { name: "Forces notes" }).count(),
      0,
    );
  });
  await step("teacher corrects and removes their own material", async () => {
    await teacher.goto(`${site}/portal`);
    await teacher.getByRole("button", { name: /^Edit/ }).click();
    const form = teacher.locator(".material-edit");
    await form.getByLabel("Title").fill("Forces and motion");
    await form.locator("input[type=file]").setInputFiles(word);
    await form.getByRole("button", { name: "Save changes" }).click();
    await teacher.getByRole("heading", { name: "Forces and motion" }).waitFor();
    const [file] = await Promise.all([
      teacher.waitForEvent("download"),
      teacher.getByRole("link", { name: /Download/ }).click(),
    ]);
    assert.match(file.suggestedFilename(), /\.docx$/);
    await teacher.getByRole("button", { name: /Remove/ }).click();
    await teacher
      .getByRole("heading", { name: "Forces and motion" })
      .waitFor({ state: "detached" });
  });
  await step("learner code: request, approve, sign in", async () => {
    await head.goto(`${site}/portal/access`);
    await head.getByRole("button", { name: "Make a code" }).click();
    const code = await head.locator(".access-code code").textContent();
    const id = (
      await backend.db.query(
        "select id from auth.users where email='outsider@example.invalid'",
      )
    ).rows[0].id;
    // Google is outside this test, so the session it would give is made here.
    const visitor = await person();
    const session = await fetch(`${backend.base}/auth/v1/token`, {
      method: "POST",
      body: JSON.stringify({ refresh_token: `${id}:aal1` }),
    }).then((r) => r.json());
    await visitor.context().addCookies([
      {
        name: "sb-127-auth-token",
        value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
        url: site,
      },
    ]);
    await visitor.goto(`${site}/register`);
    await visitor.getByLabel("School-issued access code").fill(code);
    await visitor.getByLabel(/I understand/).check();
    await visitor.getByRole("button", { name: "Request approval" }).click();
    await visitor.getByText("awaiting school approval").waitFor();
    await visitor.reload();
    await visitor.getByText(/waiting for the school|awaiting/i).waitFor();
    await head.reload();
    await head.getByRole("button", { name: "Approve" }).click();
    await head.getByText("now has access").waitFor();
    await visitor.goto(`${site}/portal`);
    await heading(visitor, "Learning library");
  });
  await step("safety team: appoint, report, reply, check", async () => {
    await head.goto(`${site}/portal/access`);
    await head
      .getByLabel("Staff member")
      .selectOption({ label: "Head Teacher" });
    await head.getByRole("button", { name: "Add to safety team" }).click();
    await head.getByText("Added to the safety team").waitFor();
    await backend.db.exec(
      "update tebogwana_private.safety_config set enabled=true,policy_url='https://example.invalid/policy',retention_days=365",
    );
    const visitor = await person({ width: 390, height: 844 });
    await visitor.goto(`${site}/speak-up`);
    await visitor.getByLabel("Type of incident").selectOption("verbal");
    await visitor.getByLabel("Where did it happen?").fill("Block B");
    await visitor.getByLabel("When did it happen?").fill("Monday");
    await visitor
      .getByLabel("What happened?")
      .fill("Someone was shouting at younger learners.");
    await visitor.locator("input[name=photo]").setInputFiles(png);
    await visitor.getByRole("button", { name: "Send report" }).click();
    const code = await visitor.locator(".reference-receipt code").textContent();
    await head.goto(`${site}/portal/safety`);
    await head.locator("summary", { hasText: "verbal" }).click();
    await head
      .getByLabel("Reply visible to the reference-code holder")
      .fill("Thank you. We are acting on this.");
    await head.getByRole("button", { name: /Save status/ }).click();
    await head.getByText("Report updated").waitFor();
    await visitor
      .getByRole("button", { name: "Check for a reply" })
      .first()
      .click();
    await visitor.getByLabel("Your private reference code").fill(code);
    await visitor
      .locator("form")
      .getByRole("button", { name: "Check for a reply" })
      .click();
    await visitor.getByText("We are acting on this").waitFor();
  });
  await step("office administrator: publishing yes, access no", async () => {
    const office = await person();
    await signIn(office, "office@example.invalid");
    await office
      .getByRole("button", { name: "I have the app, continue" })
      .click();
    await office
      .getByLabel("Six-digit code from the app")
      .fill(testTotp(secret));
    await office.waitForURL("**/admin");
    for (const path of [
      "/admin/profiles",
      "/admin/user_roles",
      "/admin/website_settings",
    ]) {
      await office.goto(site + path);
      await office.getByText("not in your workspace").waitFor();
    }
    await office.goto(`${site}/portal/access`);
    await office.getByText("Super administrator access is required").waitFor();
    const blocked = await office.request.post(`${site}/api/portal/access`, {
      headers: { Origin: site },
      data: {
        action: "invite-staff",
        email: "x@example.invalid",
        name: "Xx",
        role: "super_admin",
      },
    });
    assert.equal(blocked.status(), 403);
  });
  await step("every workspace page loads for the principal", async () => {
    for (const m of [
      "announcements",
      "opportunities",
      "events",
      "content_pages",
      "educators",
      "departments",
      "gallery_items",
      "documents",
      "media_assets",
      "school_projects",
      "project_media",
      "project_categories",
      "profiles",
      "user_roles",
      "educator_email_accounts",
      "contact_enquiries",
      "website_settings",
      "audit_logs",
      "notification_outbox",
    ]) {
      const response = await head.goto(`${site}/admin/${m}`);
      assert.equal(response.status(), 200, m);
      await head.waitForLoadState("networkidle");
      assert.equal(
        await head.locator(".form-error").count(),
        0,
        `${m} shows an error`,
      );
      assert.equal(
        await head.getByRole("heading", { level: 1 }).count(),
        1,
        `${m} needs one main heading`,
      );
    }
  });
  await step("an enquiry can be marked done and deleted", async () => {
    await backend.db.query(
      "select tebogwana.submit_enquiry('Parent','p@example.invalid','Hours','What are your office hours?',repeat('a',64))",
    );
    await head.goto(`${site}/admin/contact_enquiries`);
    await head.getByRole("button", { name: "Edit" }).click();
    await head.getByLabel("Status").last().selectOption("resolved");
    await head.getByRole("button", { name: "Save", exact: true }).click();
    await head.getByText("Saved.").waitFor();
    await head.getByRole("button", { name: "Delete" }).click();
    await head.getByText("Deleted.").waitFor();
  });
  await step("double click posts once", async () => {
    await head.goto(`${site}/portal/staffroom`);
    await head.getByLabel("Message General").fill("Only once please");
    await head.getByRole("button", { name: "Send", exact: true }).dblclick();
    await head.waitForTimeout(900);
    assert.equal(
      (
        await backend.db.query(
          "select count(*)::int n from tebogwana.staff_posts where body='Only once please'",
        )
      ).rows[0].n,
      1,
    );
  });
  await step(
    "a learner calling the database directly gets nothing",
    async () => {
      const id = (
        await backend.db.query(
          "select id from auth.users where email='learner@example.invalid'",
        )
      ).rows[0].id;
      const { access_token } = await fetch(`${backend.base}/auth/v1/token`, {
        method: "POST",
        body: JSON.stringify({ refresh_token: `${id}:aal2` }),
      }).then((r) => r.json());
      const api = (path, method = "GET", body) =>
        fetch(`${backend.base}/rest/v1/tebogwana_${path}`, {
          method,
          body: body && JSON.stringify(body),
          headers: {
            Authorization: `Bearer ${access_token}`,
            Prefer: "return=representation",
          },
        }).then(async (r) => ({ status: r.status, body: await r.json() }));
      for (const table of [
        "staff_posts",
        "staff_replies",
        "staff_channels",
        "staff_reactions",
        "staff_tasks",
        "opportunities",
        "staff_invitations",
        "contact_enquiries",
        "audit_logs",
        "user_roles",
        "registration_requests",
        "school_access_codes",
        "safety_members",
        "announcements",
      ])
        assert.deepEqual((await api(table)).body, [], table);
      const profiles = (await api("profiles")).body;
      assert.deepEqual(
        profiles.map((p) => p.id),
        [id],
        "only their own profile",
      );
      assert.equal(
        (await api("user_roles", "POST", { user_id: id, role: "super_admin" }))
          .status,
        403,
      );
      assert.deepEqual(
        (
          await api(`user_roles?user_id=eq.${id}`, "PATCH", {
            role: "super_admin",
          })
        ).body,
        [],
      );
      assert.deepEqual(
        (await api(`profiles?id=eq.${id}`, "PATCH", { grade: 12 })).body,
        [],
      );
      assert.equal(
        (await api("staff_posts", "POST", { author_id: id, body: "hi" }))
          .status,
        403,
      );
      const rpc = (name, args) =>
        fetch(`${backend.base}/rest/v1/rpc/tebogwana_${name}`, {
          method: "POST",
          body: JSON.stringify(args),
          headers: { Authorization: `Bearer ${access_token}` },
        });
      assert.equal((await rpc("safety_inbox", {})).status, 403);
      assert.equal(
        (
          await rpc("issue_school_code", {
            p_email: "head@example.invalid",
            p_hash: "a".repeat(64),
            p_minutes: 15,
          })
        ).status,
        403,
      );
      const everyone = (
        await backend.db.query("select id from tebogwana.profiles")
      ).rows.map((r) => r.id);
      assert.deepEqual(
        await (await rpc("staff_names", { p_ids: everyone })).json(),
        {},
      );
      for (const name of ["staff_directory", "staff_unread"]) {
        const answer = await rpc(name, {});
        if (answer.ok)
          assert.equal(
            Object.keys((await answer.json()) || {}).length,
            0,
            name,
          );
      }
    },
  );
  await step("someone can change their own name", async () => {
    await teacher.goto(`${site}/portal/account`);
    await teacher.getByLabel("Your name").fill("Ms Thandi");
    await teacher.getByRole("button", { name: "Save name" }).click();
    await teacher.getByText("Name saved").waitFor();
    await teacher.goto(`${site}/admin`);
    await teacher.getByRole("heading", { name: /Ms Thandi/ }).waitFor();
  });
  await step("access removed takes effect at once", async () => {
    await backend.db.exec(
      "update tebogwana.profiles set active=false where display_name in ('Thandi Teacher','Ms Thandi')",
    );
    await teacher.goto(`${site}/portal/staffroom`);
    assert.match(teacher.url(), /denied/);
    await teacher.getByRole("button", { name: "Sign out" }).click();
    await teacher.waitForURL("**/login");
  });
  await step("sign out ends the session", async () => {
    await head.goto(`${site}/admin`);
    await head.getByRole("button", { name: "Sign out" }).first().click();
    await head.waitForURL("**/login");
    await head.goto(`${site}/admin`);
    await head.waitForURL("**/login");
  });
  await step("no browser errors or server faults along the way", async () => {
    assert.deepEqual([...new Set(noise)], []);
  });
} finally {
  await browser.close();
  server.kill();
  await backend.close();
}
if (failed) console.log("\nserver log:\n", log.slice(-1500));
console.log(failed ? `\n${failed} failed` : "\nAll journeys passed");
process.exit(failed ? 1 : 0);
