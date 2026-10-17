import { AuthForm } from "@/components/auth-form";
import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
export const metadata = {
  title: "Two-factor verification",
  robots: { index: false, follow: false },
};
export default function MFA() {
  return configured() ? (
    <main id="main-content" className="container">
      <div className="setup-panel">
        <AuthForm initial="mfa" />
      </div>
    </main>
  ) : (
    <SetupPanel />
  );
}
