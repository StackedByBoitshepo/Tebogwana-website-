import { createClient } from "@supabase/supabase-js";
import { randomUUID, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { testTotp } from "../tests/helpers/totp.mjs";

const args = process.argv.slice(2),
  ref = args[args.indexOf("--project-ref") + 1];
if (
  !args.includes("--allow-fixtures") ||
  !args.includes("--project-ref") ||
  !ref
)
  throw new Error(
    "Use: npm run test:live -- --project-ref YOUR_DEVELOPMENT_PROJECT_REF --allow-fixtures. This creates and removes temporary test accounts and records.",
  );
if (process.env.NEXT_PUBLIC_SHARED_AUTH === "true")
  throw new Error(
    "The standalone live fixture runner must not run against shared Braintiq Auth. Use the isolated SQL integration tests and read-only API checks.",
  );
for (const key of [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
])
  if (!process.env[key])
    throw new Error(`${key} is missing. No provider calls made.`);
const endpoint = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
if (!(
  (ref === "local" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname)) ||
  endpoint.hostname === `${ref}.supabase.co`
))
  throw new Error(
    "The explicit project reference does not match the configured URL. No provider calls made.",
  );
const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
const client = (key) => createClient(endpoint.href, key, options);
const service = client(process.env.SUPABASE_SERVICE_ROLE_KEY),
  anon = client(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  admin = client(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  educator = client(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
const run = randomUUID(),
  prefix = `TEST ${run}`,
  cleanup = [],
  users = [],
  objects = [];
let failed = false;
function checked(result, label) {
  if (result.error)
    throw new Error(
      `${label} failed (${result.error.code || result.status || "provider error"}).`,
    );
  return result.data;
}
async function createAccount(role, db) {
  const email = `test-${role}-${run}@example.invalid`,
    password = `T!${randomBytes(32).toString("base64url")}`;
  const { user } = checked(
    await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: `${prefix} ${role}` },
    }),
    "Create temporary account",
  );
  users.push(user.id);
  checked(
    await service.from("user_roles").insert({ user_id: user.id, role }),
    "Assign test role",
  );
  checked(await db.auth.signInWithPassword({ email, password }), "Sign in");
  return user.id;
}
async function insert(table, value, db = admin) {
  const row = checked(
    await db.from(table).insert(value).select("id").single(),
    `Insert ${table}`,
  );
  cleanup.push({ table, id: row.id });
  return row.id;
}
async function denied(result, label) {
  if (!result.error && Array.isArray(result.data) && result.data.length === 0)
    return;
  if (result.error) return;
  throw new Error(`${label}: expected access to be denied.`);
}
try {
  const adminId = await createAccount("school_admin", admin);
  const educatorId = await createAccount("educator", educator);
  await denied(
    await admin
      .from("announcements")
      .insert({ title: prefix, status: "draft" })
      .select("id"),
    "Administrator at AAL1",
  );
  const factor = checked(
    await admin.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Temporary acceptance ${run}`,
    }),
    "Enrol test MFA",
  );
  checked(
    await admin.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code: testTotp(factor.totp.secret),
    }),
    "Verify test MFA",
  );
  assert.equal(
    checked(
      await admin.auth.mfa.getAuthenticatorAssuranceLevel(),
      "Read assurance",
    ).currentLevel,
    "aal2",
  );
  console.log("PASS real sign-in and MFA enforcement");
  const announcement = await insert("announcements", {
    title: `${prefix} notice`,
    body: `Acceptance run ${run}`,
    status: "draft",
    visibility: "public",
    author_id: adminId,
    category: "Test fixture",
  });
  assert.equal(
    checked(
      await anon
        .from("public_announcements")
        .select("id")
        .eq("id", announcement),
      "Read draft projection",
    ).length,
    0,
  );
  checked(
    await admin
      .from("announcements")
      .update({ status: "published" })
      .eq("id", announcement)
      .select("id")
      .single(),
    "Publish announcement",
  );
  assert.equal(
    checked(
      await anon
        .from("public_announcements")
        .select("id")
        .eq("id", announcement),
      "Read published notice",
    ).length,
    1,
  );
  const search = checked(
    await anon.rpc("browse_content", {
      p_collection: "announcements",
      p_query: run,
      p_category: "Test fixture",
      p_page: 1,
      p_month: null,
    }),
    "Search published content",
  );
  assert.equal(search.total, 1);
  console.log("PASS database create, publish, public read and search");
  const event = await insert("events", {
    title: `${prefix} event`,
    starts_at: "2026-11-01T09:00:00+02:00",
    ends_at: "2026-11-02T10:00:00+02:00",
    location: "TEST fixture location",
    status: "published",
    visibility: "public",
    author_id: adminId,
  });
  checked(
    await admin
      .from("events")
      .update({ location: "TEST updated fixture" })
      .eq("id", event)
      .select("id")
      .single(),
    "Update event",
  );
  const department = await insert("departments", {
    title: `${prefix} department`,
    status: "draft",
    author_id: adminId,
  });
  const profile = await insert("educators", {
    title: `${prefix} educator`,
    department_id: department,
    user_id: educatorId,
    status: "draft",
    visibility: "restricted",
    author_id: adminId,
  });
  checked(
    await educator
      .from("educators")
      .update({ body: "TEST approved self-service change" })
      .eq("id", profile)
      .select("id")
      .single(),
    "Educator self-service",
  );
  await denied(
    await educator
      .from("educators")
      .update({ position: "Forbidden" })
      .eq("id", profile)
      .select("id"),
    "Educator protected fields",
  );
  await denied(
    await educator
      .from("user_roles")
      .update({ role: "super_admin" })
      .eq("user_id", educatorId)
      .select("id"),
    "Role escalation",
  );
  console.log("PASS event management and educator access restrictions");
  const bytes = Buffer.from(
    "%PDF-1.4\n% Non-personal acceptance fixture\n%%EOF\n",
  );
  const path = `${adminId}/${run}.pdf`;
  objects.push({ bucket: "restricted-media", path });
  const upload = checked(
    await admin.storage.from("restricted-media").createSignedUploadUrl(path),
    "Sign upload",
  );
  checked(
    await admin.storage
      .from("restricted-media")
      .uploadToSignedUrl(path, upload.token, bytes, {
        contentType: "application/pdf",
      }),
    "Upload actual private object",
  );
  const media = await insert("media_assets", {
    title: `${prefix} PDF`,
    bucket: "restricted-media",
    path,
    mime_type: "application/pdf",
    size_bytes: bytes.length,
    owner_id: adminId,
  });
  await denied(
    await anon.storage.from("restricted-media").download(path),
    "Anonymous private file",
  );
  checked(
    await admin.storage.from("restricted-media").download(path),
    "Administrator private file",
  );
  await denied(
    await educator.storage.from("restricted-media").download(path),
    "Another educator’s file",
  );
  const document = await insert("documents", {
    title: `${prefix} resource`,
    media_id: media,
    status: "draft",
    visibility: "restricted",
    author_id: adminId,
  });
  await denied(
    await admin
      .from("documents")
      .update({ status: "published", visibility: "public" })
      .eq("id", document)
      .select("id"),
    "Restricted file publication",
  );
  console.log(
    "PASS actual storage upload/download and public/private separation",
  );
  const enquiryId = checked(
    await service.rpc("submit_enquiry", {
      p_name: "TEST acceptance fixture",
      p_email: "test@example.invalid",
      p_subject: prefix,
      p_message: "TEST non-personal acceptance enquiry.",
      p_rate_key: randomBytes(32).toString("hex"),
    }),
    "Persist test enquiry",
  );
  cleanup.push({ table: "contact_enquiries", id: enquiryId });
  await denied(
    await anon.from("contact_enquiries").select("*").eq("id", enquiryId),
    "Anonymous enquiries",
  );
  checked(
    await admin
      .from("contact_enquiries")
      .update({ status: "resolved" })
      .eq("id", enquiryId)
      .select("id")
      .single(),
    "Resolve enquiry",
  );
  assert.equal(
    checked(
      await admin
        .from("notification_outbox")
        .select("id")
        .eq("enquiry_id", enquiryId),
      "Read notification queue",
    ).length,
    1,
  );
  assert.ok(
    checked(
      await admin.from("audit_logs").select("id").eq("record_id", announcement),
      "Read audit trail",
    ).length > 0,
  );
  console.log(
    "PASS private enquiry persistence, notification queue and audit trail",
  );
  console.log(
    "Live provider checks passed. Browser administration, invitation/recovery email, CAPTCHA, webhook delivery, DNS and mailbox tests remain separate acceptance steps.",
  );
} catch (error) {
  failed = true;
  console.error(
    error instanceof Error ? error.message : "Live acceptance failed.",
  );
} finally {
  const failures = [];
  for (const item of cleanup.reverse()) {
    const { error } = await service.from(item.table).delete().eq("id", item.id);
    if (error) failures.push(`${item.table}:${item.id}`);
  }
  for (const object of objects) {
    const { error } = await service.storage
      .from(object.bucket)
      .remove([object.path]);
    if (error) failures.push(`storage:${object.path}`);
  }
  for (const id of users) {
    const { error } = await service.auth.admin.deleteUser(id);
    if (error) failures.push(`auth:${id}`);
  }
  if (failures.length) {
    failed = true;
    console.error(
      `Fixture cleanup requires administrator attention. Run ${run}. Remaining references: ${failures.join(", ")}`,
    );
  } else
    console.log(
      "Temporary acceptance accounts, content and file objects removed. Audit metadata remains by design.",
    );
}
if (failed) process.exitCode = 1;
