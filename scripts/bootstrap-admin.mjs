import { createClient } from "@supabase/supabase-js";
if (
  process.env.NEXT_PUBLIC_SCHOOL_SCHEMA &&
  process.env.NEXT_PUBLIC_SCHOOL_SCHEMA !== "public"
)
  throw new Error(
    "This bootstrap is for a standalone school database. Shared Braintiq onboarding needs its reviewed identity and membership workflow; do not run this script there.",
  );
const email = process.argv[2],
  name = process.argv[3] || "School administrator";
if (!email || !email.includes("@"))
  throw new Error(
    'Usage: npm run bootstrap-admin -- authorised-school-email "Full name"',
  );
for (const key of [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SITE_URL",
])
  if (!process.env[key]) throw new Error(`${key} must be set locally.`);
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const { count, error: countError } = await db
  .from("user_roles")
  .select("id", { head: true, count: "exact" })
  .eq("role", "super_admin");
if (countError)
  throw new Error("Apply database migrations before bootstrapping.");
if (count)
  throw new Error(
    "A super administrator already exists. Use the staff portal to invite additional accounts.",
  );
const { data, error } = await db.auth.admin.inviteUserByEmail(email, {
  data: { display_name: name },
  redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/recovery`,
});
if (error) throw new Error(`Invitation failed: ${error.message}`);
const { error: roleError } = await db
  .from("user_roles")
  .insert({ user_id: data.user.id, role: "super_admin" });
if (roleError) {
  await db.auth.admin.deleteUser(data.user.id);
  throw new Error(
    "Role creation failed. Invitation was rolled back; resolve the database error before retrying.",
  );
}
console.log(
  "First administrator invited. Complete the invitation and enrol two-factor authentication before using the portal.",
);
