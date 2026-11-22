import { RegistrationForm } from "@/components/registration-form";
import { configured, serverClient } from "@/lib/supabase/server";
import { sharedAuth } from "@/lib/supabase/school";
import { SharedAccountForm } from "@/components/shared-account-form";
export const metadata = {
  title: "Request school access",
  robots: { index: false, follow: false },
};
export default async function Register() {
  const shared = sharedAuth();
  const db = configured() && shared ? await serverClient() : null;
  const user = db ? (await db.auth.getUser()).data.user : null;
  return (
    <main id="main-content" className="container community-page">
      <p className="eyebrow dark">SCHOOL ACCESS</p>
      <h1>Your learning starts here.</h1>
      <p className="community-lead">
        Ask the school office for a single-use access code. Every account
        request is reviewed before school access is granted.
      </p>
      {shared && !user ? (
        <SharedAccountForm enabled={configured()} />
      ) : (
        <RegistrationForm
          shared={shared}
          email={user?.email}
          enabled={
            configured() &&
            (shared
              ? Boolean(user?.email_confirmed_at && !user.is_anonymous)
              : Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY))
          }
        />
      )}
      <p className="community-note">
        <a href="/login">Already approved? Sign in</a> ·{" "}
        <a href="/speak-up">Speak Up without an account</a>
      </p>
    </main>
  );
}
