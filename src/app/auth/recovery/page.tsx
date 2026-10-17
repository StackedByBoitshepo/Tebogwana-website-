import { AuthForm } from "@/components/auth-form";
import { SetupPanel } from "@/components/setup-panel";
import { configured } from "@/lib/supabase/server";
export const metadata = {
  title: "Set password",
  robots: { index: false, follow: false },
};
export default function Recovery() {
  return configured() ? (
    <main id="main-content" className="container">
      <div className="setup-panel">
        <AuthForm initial="password" />
      </div>
    </main>
  ) : (
    <SetupPanel />
  );
}
