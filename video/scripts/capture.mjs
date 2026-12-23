// Photographs the real portal for the video, using the private test copy of
// the backend. Every name, address and message in it is made up.
// Run from the website folder, after building it for the test backend:
//   node video/scripts/capture.mjs
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { startBackend } from "../../tests/e2e/backend.mjs";
import { testTotp } from "../../tests/helpers/totp.mjs";

const site = "http://localhost:3100";
const out = "video/public/screens";
const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const NAME = "Naledi Khumalo";
const MAIL = "naledi@example.com";
const phone = { width: 390, height: 640 };

await mkdir(out, { recursive: true });
const backend = await startBackend();
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", "3100"],
  { stdio: "ignore" },
);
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
const browser = await chromium.launch({ channel: "msedge" });
const open = async (viewport, mobile, scale) => {
  const context = await browser.newContext({
    bypassCSP: true,
    viewport,
    deviceScaleFactor: scale,
    isMobile: mobile,
    hasTouch: mobile,
    timezoneId: "Africa/Johannesburg",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  return page;
};
const boxes = {};
async function shot(page, name, targets = {}) {
  // The flashing text cursor would come and go between pictures.
  // Pages glide when they scroll, which would leave the header half way.
  await page.addStyleTag({
    content:
      "*{caret-color:transparent!important}html{scroll-behavior:auto!important}",
  });
  const y = spots.get(page);
  if (y !== undefined) await page.evaluate((to) => window.scrollTo(0, to), y);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${out}/${name}.png`, animations: "disabled" });
  boxes[name] = {};
  for (const [key, target] of Object.entries(targets)) {
    const b = await target
      .first()
      .boundingBox({ timeout: 1500 })
      .catch(() => null);
    if (!b) console.log("no box", name, key);
    if (b)
      boxes[name][key] = [b.x, b.y, b.width, b.height].map((n) =>
        Math.round(n),
      );
  }
}
// One picture for each letter, so the typing in the video is the real thing.
async function type(page, field, text, name, every = 1, targets = {}) {
  let n = 0;
  for (let i = every; i < text.length + every; i += every) {
    await field.fill(text.slice(0, i));
    await shot(page, `${name}-${String(++n).padStart(2, "0")}`, targets);
  }
  boxes[name] = { frames: n };
}
// Keeps the page where `target` sits `top` pixels down, until the next view.
const spots = new Map();
const view = async (page, target, top) =>
  spots.set(
    page,
    target
      ? Math.max(
          0,
          await target
            .first()
            .evaluate(
              (el, y) => window.scrollY + el.getBoundingClientRect().top - y,
              top,
            ),
        )
      : 0,
  );

try {
  await backend.addUser("office@example.com", "School Office", "super_admin");
  await backend.addUser("learner@example.com", "Sample Learner", "learner", 9);

  // The office account sets the scene: signs in, invites, posts a message.
  const office = await open({ width: 1280, height: 860 }, false, 1);
  const code = (mail) =>
    backend.mail
      .filter((m) => m.to[0] === mail)
      .at(-1)
      .subject.slice(0, 7);
  const arrive = async (page, before) => {
    for (let i = 0; i < 60 && backend.mail.length === before; i++)
      await page.waitForTimeout(100);
  };
  let before = backend.mail.length;
  await office.goto(`${site}/login`);
  await office.getByLabel("Email address").fill("office@example.com");
  await office.getByRole("button", { name: "Email me a code" }).click();
  await arrive(office, before);
  await office.getByLabel("Six-digit code").fill(code("office@example.com"));
  await office
    .getByRole("button", { name: "I have the app, continue" })
    .click();
  await office.getByLabel("Six-digit code from the app").fill(testTotp(secret));
  await office.waitForURL("**/admin");
  await office.goto(`${site}/portal/staffroom`);
  await office
    .getByLabel("Message to all staff")
    .fill("Staff meeting on Thursday at 14:30 in the EGD room.");
  await office.getByRole("button", { name: "Post", exact: true }).click();
  await office.getByText("Staff meeting on Thursday").first().waitFor();
  await office.getByRole("button", { name: "Pin post" }).click();
  await office.getByText("Pinned").waitFor();
  await office.goto(`${site}/portal/access`);
  await office.getByLabel("Full name").fill(NAME);
  await office.getByLabel("Email address").fill(MAIL);
  await office.getByRole("button", { name: "Send invitation" }).click();
  await office.getByText(`Invitation sent to ${MAIL}`).waitFor();

  // Step 1: the invitation.
  const letter = await open(phone, true, 3);
  await letter.setContent(backend.mail.at(-1).html, {
    waitUntil: "networkidle",
  });
  await shot(letter, "invitation", {
    button: letter.getByRole("link", { name: "Open your account" }),
  });

  // Step 2: the address.
  const me = await open(phone, true, 3);
  await me.goto(`${site}/auth/invite`);
  const address = me.getByLabel("Email address");
  const send = me.getByRole("button", { name: "Email me a code" });
  await shot(me, "invite-top");
  await view(
    me,
    me.getByRole("heading", { name: "Accept your invitation" }),
    140,
  );
  const targets = { field: address, button: send };
  await shot(me, "address-00", targets);
  await address.focus();
  await type(me, address, MAIL, "address", 1, targets);
  before = backend.mail.length;
  await send.click();
  await me.getByRole("heading", { name: "Check your email" }).waitFor();
  await arrive(me, before);

  // Step 3: the code.
  await letter.setContent(backend.mail.at(-1).html, {
    waitUntil: "networkidle",
  });
  await shot(letter, "code-email", { code: letter.locator(".panel") });

  boxes["code-email"].digits = code(MAIL);

  // Step 4: entering it.
  await view(me, me.getByRole("heading", { name: "Check your email" }), 140);
  const box = me.getByLabel("Six-digit code");
  const digits = code(MAIL).replace(" ", "");
  await shot(me, "code-00", { field: box });
  await type(me, box, digits.slice(0, 5), "code", 1, { field: box });
  await me.route("**/api/**", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await box.fill(digits);
  await me.getByRole("button", { name: "Signing you in" }).waitFor();
  await shot(me, "code-06", { field: box });
  await me.waitForURL("**/admin");
  await me.unroute("**/api/**");

  // Home, on a phone.
  await view(me);
  await me.getByRole("heading", { name: new RegExp(NAME) }).waitFor();
  await shot(me, "home", {
    staffroom: me.getByRole("link", { name: /Message the staff/ }),
    write: me.getByRole("link", { name: /Write an announcement/ }),
    share: me.getByRole("link", { name: /Share learning material/ }),
  });

  // Staffroom.
  await me.goto(`${site}/portal/staffroom`);
  const message = me.getByLabel("Message to all staff");
  const post = me.getByRole("button", { name: "Post", exact: true });
  await shot(me, "staffroom-00", { field: message, button: post });
  await type(
    me,
    message,
    "Grade 9 projects are ready to view in the workshop.",
    "staffroom",
    2,
    { field: message, button: post },
  );
  await post.click();
  await me.waitForFunction(
    () => document.querySelector("textarea")?.value === "",
  );
  await me.getByText("Grade 9 projects are ready").first().waitFor();
  await view(me, me.getByText("Grade 9 projects are ready"), 300);
  await shot(me, "staffroom-posted", {
    post: me.getByText("Grade 9 projects are ready"),
  });

  // Announcement: a draft, then the office publishes it.
  await me.goto(`${site}/admin/announcements?new=1`);
  const fresh = me.getByRole("heading", { name: "New announcement" });
  const title = me.getByLabel(/^Title/);
  const content = me.getByLabel(/^Content/);
  // The page settles after its first scroll, so it is placed twice.
  await view(me, fresh, 90);
  await shot(me, "title-00");
  await view(me, fresh, 90);
  await shot(me, "title-00");
  await type(me, title, "Robotics open day", "title");
  await shot(me, "content-00");
  await type(
    me,
    content,
    "Join us in the workshop on Saturday from 9:00. Families are welcome.",
    "content",
    4,
  );
  const save = me.getByRole("button", { name: "Save", exact: true });
  await view(me, save, 420);
  await shot(me, "announce-save", { button: save });
  await save.click();
  await me.getByText("Draft saved for administrator review").waitFor();
  await view(me);
  await shot(me, "announce-saved", {
    note: me.getByText("Draft saved for administrator review"),
  });
  await office.goto(`${site}/admin`);
  await office.getByText("announcement is waiting to be published").click();
  await office.getByRole("button", { name: "Publish", exact: true }).click();
  await office.getByText("It is live on the website").waitFor();
  const visitor = await open(phone, true, 3);
  await visitor.goto(`${site}/news`);
  const story = visitor.getByText("Robotics open day");
  await story.first().waitFor();
  await view(visitor, story, 300);
  await shot(visitor, "announce-live", { title: story });

  // Learning library.
  await me.goto(`${site}/portal`);
  await shot(me, "library-top");
  const form = me.locator("#upload");
  await form.getByLabel("Title").fill("Forces and motion notes");
  await form.getByLabel("Grade").selectOption("9");
  await form.getByLabel("Subject").fill("Natural Sciences");
  await form.locator("input[type=file]").setInputFiles({
    name: "forces-and-motion.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%sample\n"),
  });
  const share = form.getByRole("button", { name: "Share with the grade" });
  await view(me, form.getByLabel("Title"), 120);
  await shot(me, "library-filled", { button: share });
  await view(me, share, 430);
  await shot(me, "library-button", { button: share });
  await share.click();
  await me.getByText("Shared.").waitFor();
  const card = me.getByRole("heading", { name: "Forces and motion notes" });
  await card.waitFor();
  await view(me, card, 260);
  await shot(me, "library-shared", { card });
  const learner = await open(phone, true, 3);
  await backend.skipWait();
  before = backend.mail.length;
  await learner.goto(`${site}/login`);
  await learner.getByLabel("Email address").fill("learner@example.com");
  await learner.getByRole("button", { name: "Email me a code" }).click();
  await arrive(learner, before);
  await learner.getByLabel("Six-digit code").fill(code("learner@example.com"));
  await learner.waitForURL("**/portal");
  await learner.waitForLoadState("networkidle");
  const theirs = learner.getByRole("heading", {
    name: "Forces and motion notes",
  });
  await theirs.waitFor();
  await view(learner, theirs, 260);
  await shot(learner, "library-learner", { card: theirs });

  // Signing out.
  await me.goto(`${site}/admin`);
  await view(me);
  await me.getByRole("button", { name: /menu/i }).first().click();
  await me.waitForTimeout(400);
  await shot(me, "menu", { out: me.getByRole("button", { name: /Sign out/ }) });

  // The website, for next time.
  await visitor.goto(site);
  await view(visitor);
  await shot(visitor, "site", {
    portal: visitor.getByRole("link", { name: /School portal/ }),
  });
  await visitor.goto(`${site}/login`);
  await visitor.getByRole("heading", { name: "Sign in" }).waitFor();
  await shot(visitor, "login");

  // The same home page on a computer.
  const big = await open({ width: 1180, height: 760 }, false, 2);
  await big.context().addCookies(await me.context().cookies());
  await big.goto(`${site}/admin`);
  await big.getByRole("heading", { name: new RegExp(NAME) }).waitFor();
  await shot(big, "home-computer");
  console.log("done");
} catch (error) {
  console.log("STOPPED", String(error.message).slice(0, 500));
} finally {
  await writeFile("video/src/screens.json", JSON.stringify(boxes, null, 1));
  await browser.close();
  server.kill();
  process.exit();
}
