import { RegistrationForm } from "@/components/registration-form";
import { configured } from "@/lib/supabase/server";
export const metadata = {
  title: "Request school access",
  robots: { index: false, follow: false },
};
export default function Register() {
  return (
    <main id="main-content" className="container community-page">
      <p className="eyebrow dark">SCHOOL ACCESS</p>
      <h1>Your learning starts here.</h1>
      <p className="community-lead">
        Ask the school office for a single-use access code. Every account
        request is reviewed before an invitation is sent.
      </p>
      <RegistrationForm
        enabled={configured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)}
      />
      <p className="community-note">
        <a href="/login">Already approved? Sign in</a> ·{" "}
        <a href="/speak-up">Speak Up without an account</a>
      </p>
    </main>
  );
}
