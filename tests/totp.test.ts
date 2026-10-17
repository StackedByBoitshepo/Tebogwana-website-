import test from "node:test";
import assert from "node:assert/strict";
import { testTotp } from "./helpers/totp.mjs";
test("test-only authenticator helper matches RFC 6238 SHA-1 vectors", () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(testTotp(secret, 59000, 8), "94287082");
  assert.equal(testTotp(secret, 1111111109000, 8), "07081804");
  assert.equal(testTotp(secret, 59000), "287082");
  assert.throws(() => testTotp("not-a-secret"));
});
