import { portalAccess } from "@/lib/access";
import { AccountForm } from "@/components/account-form";
import { isStaff, roleNames } from "@/lib/portal-home";

export const metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

export default async function Account() {
  const { db, user, role } = await portalAccess();
  const { data: profile } = await db
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  const protectedByApp = user.factors?.some(
    (factor) => factor.status === "verified",
  );
  return (
    <>
      <h1>Your account</h1>
      <AccountForm
        name={profile?.display_name || ""}
        shown={
          isStaff(role) ? "Other staff see this name in the Staffroom." : ""
        }
      />
      <dl className="account-facts">
        <div>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{roleNames[role] || role}</dd>
        </div>
        <div>
          <dt>How you sign in</dt>
          <dd>
            A code sent to your email
            {protectedByApp && ", then a code from your authenticator app"}
          </dd>
        </div>
      </dl>
      <p className="admin-hint">
        To change your email or role, ask the school office.
      </p>
    </>
  );
}
