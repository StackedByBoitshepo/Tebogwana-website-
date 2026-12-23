import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  codeEmail,
  invitationEmail,
} from "../supabase/functions/tebogwana-staff-invite/email";

const portal = "https://school.example/login";
const code = (more = {}) =>
  codeEmail({
    name: "Thandi",
    code: "057353",
    minutes: 15,
    joining: false,
    portal,
    now: new Date("2026-12-22T20:47:00Z"),
    ...more,
  });
const invitation = (more = {}) =>
  invitationEmail({
    name: "Thandi",
    email: "thandi@example.invalid",
    role: "educator",
    portal,
    ...more,
  });

test("the code email says what the code is and when it stops working", () => {
  const mail = code();
  assert.equal(mail.subject, "057 353 is your Tebogwana sign-in code");
  assert.match(mail.text, /Your sign-in code: 057353/);
  // South African time, whatever clock the server keeps.
  assert.match(mail.text, /until 23:02/);
  assert.match(mail.html, /until 23:02/);
  // A link to the sign-in page would start again and cancel this very code.
  assert.doesNotMatch(mail.html, /school\.example\/(login|auth)/);
  // Copying the code from the email must give six plain digits.
  const shown = mail.html.match(/class="code"[^>]*>(.*?)<\/div>/)![1];
  assert.equal(shown.replace(/<[^>]*>/g, ""), "057353");
});

test("the invitation opens the joining page and carries no code", () => {
  const mail = invitation();
  assert.match(mail.html, /href="https:\/\/school\.example\/auth\/invite"/);
  assert.match(mail.text, /https:\/\/school\.example\/auth\/invite/);
  assert.doesNotMatch(mail.text, /\b\d{3} ?\d{3}\b/);
  // Only the roles that need an authenticator app are told about one.
  assert.doesNotMatch(mail.text, /authenticator/);
  assert.match(invitation({ role: "super_admin" }).text, /authenticator/);
});

test("a name is text, never markup", () => {
  const name = '<img src=x onerror="alert(1)">';
  for (const mail of [code({ name }), invitation({ name })]) {
    assert.doesNotMatch(mail.html, /<img src=x/);
    assert.match(mail.html, /&lt;img src=x/);
  }
});

test("both emails read without pictures and their pictures exist", () => {
  for (const mail of [code(), invitation()]) {
    // Gmail hides the end of a message past about 100 KB.
    assert.ok(mail.html.length < 30_000);
    assert.ok(mail.text.includes("\n\n"), "paragraphs are kept apart");
    assert.doesNotMatch(mail.html + mail.text + mail.subject, /\u2014/);
    for (const [, src] of mail.html.matchAll(/<img src="([^"]+)"/g))
      assert.ok(existsSync(`public${new URL(src).pathname}`), src);
    for (const [tag] of mail.html.matchAll(/<img [^>]*>/g))
      assert.match(tag, /alt="/);
    for (const [tag] of mail.html.matchAll(/<table[^>]*>/g))
      assert.match(tag, /role="presentation"/);
  }
});
