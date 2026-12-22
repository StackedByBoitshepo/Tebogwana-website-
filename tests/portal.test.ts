import test from "node:test";
import assert from "node:assert/strict";
import { visibleGroups } from "../src/lib/portal-nav";
import { homeFor } from "../src/lib/portal-home";
import { greeting, placeName, valueName } from "../src/lib/portal-words";

const links = (role: string, safety = false) =>
  visibleGroups(role, safety).flatMap((g) => g.items.map((i) => i.href));

test("the menu shows each role only what it can open", () => {
  const educator = links("educator");
  assert.ok(educator.includes("/portal/staffroom"));
  assert.ok(!educator.includes("/portal/access"));
  assert.ok(!educator.includes("/admin/contact_enquiries"));
  assert.ok(!links("school_admin").includes("/portal/access"));
  assert.ok(links("super_admin").includes("/portal/access"));
});
test("the safety inbox is shown to safety members, whatever their role", () => {
  assert.ok(!links("super_admin").includes("/portal/safety"));
  assert.ok(links("educator", true).includes("/portal/safety"));
});
test("everyone lands in the right place after signing in", () => {
  assert.equal(homeFor("educator"), "/admin");
  assert.equal(homeFor("learner"), "/portal");
  assert.equal(homeFor(null), "/register");
});
test("database names are shown in plain words", () => {
  assert.equal(valueName("super_admin"), "Super administrator");
  assert.equal(valueName("tebogwana-restricted-media"), "Office only");
  assert.equal(placeName("staff_invitations"), "Staff invitations");
  assert.equal(greeting(new Date("2026-12-22T21:30:00Z")), "Good evening");
  assert.equal(greeting(new Date("2026-12-22T22:30:00Z")), "Good morning");
});
