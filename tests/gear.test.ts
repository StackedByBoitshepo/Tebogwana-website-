import test from "node:test";
import assert from "node:assert/strict";
import { gearPath, meshed, pitch } from "../src/lib/gear";

test("gears that mesh sit apart by both radii, tooth to gap", () => {
  const small = meshed(12, 8, -30);
  assert.ok(
    Math.abs(Math.hypot(small.x, small.y) - pitch(12) - pitch(8)) < 0.02,
  );
  // Facing the first gear is half a tooth away from any of its own teeth.
  const facing = (((-30 + 180 - small.turn) % 45) + 45) % 45;
  assert.ok(Math.abs(facing - 22.5) < 0.01);
});

test("leaving out a tooth removes just that tooth", () => {
  const points = (path: string) => path.split("L").length;
  assert.equal(points(gearPath(12)), 48);
  assert.equal(points(gearPath(12, [2])), 46);
});
