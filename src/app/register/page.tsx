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
  const { data: request } =
    db && user ? await db.rpc("my_access_request") : { data: null };
  const waiting = request === "Pending";
  return (
    <main id="main-content" className="container community-page">
      <p className="eyebrow dark">SCHOOL ACCESS</p>
      <h1>Your learning starts here.</h1>
      <p className="community-lead">
        Ask the school office for a single-use access code. Every account
        request is reviewed before school access is granted.
      </p>
      {waiting ? (
        <div className="community-form" role="status">
          <h2>Your request is waiting for the school.</h2>
          <p>
            You are signed in as {user?.email}. There is nothing more to do:
            once the school approves it, sign in and your learning library will
            open. If it takes more than a few school days, contact the office.
          </p>
        </div>
      ) : shared && !user ? (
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
