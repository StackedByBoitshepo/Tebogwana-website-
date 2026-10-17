import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
test("live acceptance requires an explicit target and permission to create fixtures", () => {
  const result = spawnSync(process.execPath, ["scripts/live-acceptance.mjs"], {
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /--allow-fixtures/);
});
test("live acceptance stops before provider calls when the target does not match", () => {
  const result = spawnSync(
    process.execPath,
    [
      "scripts/live-acceptance.mjs",
      "--project-ref",
      "expected",
      "--allow-fixtures",
    ],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: "https://unexpected.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-only-invalid-key",
        SUPABASE_SERVICE_ROLE_KEY: "test-only-invalid-key",
      },
    },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /does not match/);
});
