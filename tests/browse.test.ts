import test from "node:test";
import assert from "node:assert/strict";
import {
  browseHref,
  publicBrowseParams,
  adminBrowseSchema,
} from "../src/lib/browse";
import {
  currentMonth,
  shiftMonth,
  monthCells,
  eventTouchesDay,
  southAfricaDay,
} from "../src/lib/calendar";
test("calendar dates use South Africa even when the UTC date differs", () => {
  assert.equal(southAfricaDay("2026-10-31T22:30:00Z"), "2026-11-01");
  assert.equal(currentMonth(new Date("2026-10-31T22:30:00Z")), "2026-11");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(monthCells("2028-02").days, 29);
  assert.equal(monthCells("2026-11").offset, 6);
});
test("multi-day events appear across month boundaries", () => {
  const event = {
    starts_at: "2026-10-31T21:30:00Z",
    ends_at: "2026-11-02T08:00:00Z",
  };
  assert.ok(eventTouchesDay(event, "2026-10-31"));
  assert.ok(eventTouchesDay(event, "2026-11-01"));
  assert.ok(eventTouchesDay(event, "2026-11-02"));
  assert.ok(!eventTouchesDay(event, "2026-11-03"));
});
test("browse URLs retain filters and encode search input safely", () => {
  const filters = publicBrowseParams({
    q: "Robotics & energy",
    page: "2",
    view: "calendar",
    month: "2026-11",
  });
  const url = new URL(
    browseHref("events", filters, { page: 3 }),
    "https://school.example",
  );
  assert.equal(url.searchParams.get("q"), "Robotics & energy");
  assert.equal(url.searchParams.get("page"), "3");
  assert.equal(url.searchParams.get("month"), "2026-11");
  assert.throws(() => publicBrowseParams({ page: "1.5" }));
  assert.throws(() => publicBrowseParams({ month: "2026-13" }));
  assert.throws(() => adminBrowseSchema.parse({ page: "NaN" }));
});
