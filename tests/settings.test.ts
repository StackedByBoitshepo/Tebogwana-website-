import test from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, defaultTheme } from "../src/lib/theme";
import { validateRecord } from "../src/lib/modules";
test("website colours reject unreadable combinations at the API validation boundary", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.doesNotThrow(() =>
    validateRecord("website_settings", { key: "theme", value: defaultTheme }),
  );
  assert.throws(() =>
    validateRecord("website_settings", {
      key: "theme",
      value: { navy: "#ffffff" },
    }),
  );
  assert.throws(() =>
    validateRecord("website_settings", {
      key: "theme",
      value: { background: "#192e35" },
    }),
  );
  assert.throws(() =>
    validateRecord("website_settings", {
      key: "email",
      value: {
        provider: "Google Workspace for Education",
        password: "forbidden",
      },
    }),
  );
});
test("CMS pages must use an actual website route", () => {
  assert.throws(() =>
    validateRecord("content_pages", { title: "Test", slug: "unserved-page" }),
  );
  assert.doesNotThrow(() =>
    validateRecord("content_pages", { title: "Test", slug: "admissions" }),
  );
});
