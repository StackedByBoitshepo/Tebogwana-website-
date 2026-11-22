import assert from "node:assert/strict";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (
  process.env.NEXT_PUBLIC_SHARED_AUTH !== "true" ||
  new URL(url).hostname !== "iftajzohlrjmspuyuyah.supabase.co"
)
  throw new Error("Explicit shared school configuration required");
const headers = { apikey: key, "Content-Type": "application/json" };
const request = async (path, body) =>
  fetch(url + path, {
    headers,
    method: body ? "POST" : "GET",
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15000),
  });
const checks = await Promise.allSettled([
  (async () => {
    const res = await request(
      "/rest/v1/tebogwana_public_announcements?select=id,title&limit=1",
    );
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(await res.json()));
    return "published school view accessible";
  })(),
  (async () => {
    const res = await request("/rest/v1/rpc/tebogwana_browse_content", {
      p_collection: "educators",
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).total, 0);
    return "empty educator directory responds honestly";
  })(),
  (async () => {
    const res = await request("/rest/v1/rpc/tebogwana_reporting_ready", {});
    assert.equal(res.status, 200);
    assert.equal(await res.json(), false);
    return "reporting closed in database";
  })(),
  ...[
    "tebogwana_profiles",
    "tebogwana_registration_requests",
    "tebogwana_teaching_materials",
  ].map((name) =>
    (async () => {
      const res = await request(`/rest/v1/${name}?select=*&limit=1`);
      assert.ok([401, 403].includes(res.status));
      return `${name}: anonymous access denied`;
    })(),
  ),
  (async () => {
    const res = await request("/rest/v1/rpc/tebogwana_submit_safety_report", {
      p_hash: "a".repeat(64),
      p_type: "other",
      p_location: "TEST",
      p_happened: "TEST",
      p_involved: "",
      p_description: "Permission check only",
      p_evidence: null,
    });
    assert.ok([401, 403].includes(res.status));
    return "direct anonymous safety RPC denied";
  })(),
  (async () => {
    const res = await fetch(url + "/functions/v1/tebogwana-community", {
      method: "POST",
      headers: {
        ...headers,
        Authorization: `Bearer ${process.env.SCHOOL_EDGE_ANON_TOKEN}`,
      },
      body: JSON.stringify({
        action: "submit",
        args: { p_hash: "a".repeat(64) },
      }),
      signal: AbortSignal.timeout(20000),
    });
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, "Online reporting is closed");
    return "Edge gateway honours closed reporting gate";
  })(),
  (async () => {
    const res = await fetch(url + "/functions/v1/tebogwana-community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "check",
        args: { p_hash: "a".repeat(64) },
      }),
      signal: AbortSignal.timeout(20000),
    });
    assert.equal(res.status, 401);
    return "Edge gateway rejects requests without project credentials";
  })(),
]);
for (const check of checks) {
  if (check.status === "fulfilled") console.log(`PASS ${check.value}`);
  else {
    process.exitCode = 1;
    console.error(`FAIL ${check.reason.message}`);
  }
}
