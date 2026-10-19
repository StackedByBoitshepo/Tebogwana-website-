import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EducatorShowcase } from "../src/components/educator-showcase";
import { PublicCollection } from "../src/components/public-collection";
import { publicBrowseParams } from "../src/lib/browse";
import type { BrowseResult } from "../src/lib/content";

const fixture = {
  id: "test-educator",
  title: "TEST educator fixture",
  position: "TEST position",
  subjects: "TEST subjects",
  body: "TEST approved biography",
  media_id: "test-photo",
  media_mime_type: "image/jpeg",
  official_email: "test-educator@example.invalid",
};
const empty: BrowseResult = {
  records: [],
  total: 0,
  page: 1,
  pageSize: 12,
  categories: [],
  state: "setup",
};
const placeholders = (html: string) =>
  (html.match(/class="educator-profile is-placeholder"/g) || []).length;
function collection(
  result: BrowseResult,
  params: Record<string, string | undefined> = {},
) {
  return renderToStaticMarkup(
    createElement(PublicCollection, {
      result,
      slug: "educators",
      filters: publicBrowseParams(params),
    }),
  );
}

test("homepage and directory slots are explicitly placeholders without invented staff or profile links", () => {
  for (const [variant, expected] of [
    ["homepage", 4],
    ["directory", 6],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(EducatorShowcase, { records: [], state: "setup", variant }),
    );
    assert.equal(placeholders(html), expected);
    assert.match(html, /Photo and profile placeholders/);
    assert.equal((html.match(/PHOTO PLACEHOLDER/g) || []).length, expected);
    assert.doesNotMatch(html, /href="\/educators\//);
    assert.doesNotMatch(html, /<button|mailto:|<img/);
  }
});

test("published educators replace placeholder slots and keep their photo, subjects, biography, email and profile links", () => {
  for (const variant of ["homepage", "directory"] as const) {
    const html = renderToStaticMarkup(
      createElement(EducatorShowcase, {
        records: [fixture],
        state: "ready",
        variant,
      }),
    );
    assert.equal(placeholders(html), 0);
    for (const value of [
      fixture.title,
      fixture.position,
      fixture.subjects,
      fixture.body,
    ])
      assert.ok(html.includes(value));
    assert.match(html, /src="\/api\/media\/test-photo"/);
    assert.match(html, /href="\/educators\/test-educator"/);
    assert.match(html, /href="mailto:test-educator@example.invalid"/);
    assert.doesNotMatch(html, /Profile placeholder/);
  }
});

test("directory uses the portrait layout for real search results, but never substitutes placeholders for no matches or errors", () => {
  assert.equal(placeholders(collection(empty)), 6);
  const found = collection(
    { ...empty, records: [fixture], total: 1, state: "ready" },
    { q: "TEST" },
  );
  assert.equal(placeholders(found), 0);
  assert.match(found, /class="educator-profile"/);
  assert.match(found, /TEST educator fixture/);
  for (const filters of [{ q: "no-match" }, { category: "no-match" }]) {
    const html = collection({ ...empty, state: "ready" }, filters);
    assert.equal(placeholders(html), 0);
    assert.match(html, /No matching results/);
  }
  assert.equal(placeholders(collection({ ...empty, state: "error" })), 0);
});

test("educator service errors remain visible without placeholder staff records", () => {
  const html = renderToStaticMarkup(
    createElement(EducatorShowcase, {
      records: [],
      state: "error",
      variant: "homepage",
    }),
  );
  assert.match(html, /Educator profiles are temporarily unavailable/);
  assert.equal(placeholders(html), 0);
});
