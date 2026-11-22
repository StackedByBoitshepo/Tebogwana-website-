import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { AuthForm } from "@/components/auth-form";
import Link from "next/link";
export const metadata = {
  title: "School sign-in",
  robots: { index: false, follow: false },
};
export default function Login() {
  if (!configured()) return <SetupPanel />;
  return (
    <main id="main-content" className="container">
      <div className="login-layout">
        <div className="login-story">
          <div className="eyebrow">TEBOGWANA / SCHOOL PORTAL</div>
          <h1>
            Your school.
            <br />
            Your workspace.
          </h1>
          <p>
            A secure space to keep our school community informed and connected.
          </p>
          <p>Approved learners, parents, educators and administrators.</p>
          <p>
            <Link href="/register">
              Request access with a school-issued code
            </Link>
          </p>
          <p>
            Account information is used for school access, kept behind
            role-based permissions, and never linked to a Speak Up report.{" "}
            <Link href="/privacy">How your data is protected</Link>
          </p>
        </div>
        <div className="login-form">
          <AuthForm />
        </div>
      </div>
    </main>
  );
}
