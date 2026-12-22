// Builds the site against the test backend, then runs every journey.
// The values are throwaway ones that exist only inside the test.
import { spawnSync } from "node:child_process";
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54400",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon",
  NEXT_PUBLIC_SHARED_AUTH: "true",
  NEXT_PUBLIC_SCHOOL_SCHEMA: "tebogwana",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3100",
  NEXT_PUBLIC_GOOGLE_SIGN_IN: "true",
  SCHOOL_EDGE_ANON_TOKEN: "test-anon",
  SPEAK_UP_ENABLED: "true",
};
for (const args of [
  ["node_modules/next/dist/bin/next", "build"],
  ["tests/e2e/journeys.mjs", ...process.argv.slice(2)],
]) {
  const { status } = spawnSync(process.execPath, args, {
    stdio: "inherit",
    env,
  });
  if (status) process.exit(status);
}
