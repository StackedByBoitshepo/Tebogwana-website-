import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { AuthForm } from "@/components/auth-form";
export const metadata = {
  title: "Staff sign-in",
  robots: { index: false, follow: false },
};
export default function Login() {
  if (!configured()) return <SetupPanel />;
  return (
    <main id="main-content" className="container">
      <div className="login-layout">
        <div className="login-story">
          <div className="eyebrow">TEBOGWANA / STAFF PORTAL</div>
          <h1>
            Your school.
            <br />
            Your workspace.
          </h1>
          <p>
            A secure space to keep our school community informed and connected.
          </p>
          <p>Authorised staff access only.</p>
        </div>
        <div className="login-form">
          <AuthForm />
        </div>
      </div>
    </main>
  );
}
