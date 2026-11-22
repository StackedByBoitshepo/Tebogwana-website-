import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { schoolClient, schoolBucket } from "../src/lib/supabase/school";

test("shared SDK requests use school API objects while Auth keeps its existing project endpoint", async () => {
  const before = process.env.NEXT_PUBLIC_SHARED_AUTH;
  process.env.NEXT_PUBLIC_SHARED_AUTH = "true";
  const urls: string[] = [];
  try {
    const client = schoolClient(
      createClient("https://test.supabase.co", "public-test-key", {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: async (input) => {
            const url = String(input);
            urls.push(url);
            return new Response(
              JSON.stringify(
                url.includes("/auth/")
                  ? { id: "user-id", email: "test@example.invalid" }
                  : url.includes("/rpc/")
                    ? null
                    : [],
              ),
              { headers: { "Content-Type": "application/json" } },
            );
          },
        },
      }),
    );
    await client.from("profiles").select("id");
    await client.rpc("my_role");
    await client.auth.getUser("test-session-token");
    assert.ok(
      urls.some(
        (url) => new URL(url).pathname === "/rest/v1/tebogwana_profiles",
      ),
    );
    assert.ok(
      urls.some(
        (url) => new URL(url).pathname === "/rest/v1/rpc/tebogwana_my_role",
      ),
    );
    assert.ok(urls.some((url) => new URL(url).pathname === "/auth/v1/user"));
    assert.ok(
      !urls.some((url) => new URL(url).pathname === "/rest/v1/profiles"),
    );
    assert.equal(
      schoolBucket("teaching-materials"),
      "tebogwana-teaching-materials",
    );
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_SHARED_AUTH;
    else process.env.NEXT_PUBLIC_SHARED_AUTH = before;
  }
});
