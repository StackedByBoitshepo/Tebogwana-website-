import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth-frame";
import { MfaForm } from "@/components/mfa-form";
import { SetupPanel } from "@/components/setup-panel";
import { configured, serverClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Two-step sign-in",
  robots: { index: false, follow: false },
};

export default async function MFA() {
  if (!configured()) return <SetupPanel />;
  const db = await serverClient();
  if (!(await db.auth.getUser()).data.user) redirect("/login");
  return (
    <AuthFrame
      eyebrow="Tebogwana · School portal"
      heading={["Nearly", "there."]}
      lead="A second step keeps learner records safe, even if someone gets into your email."
    >
      <MfaForm />
    </AuthFrame>
  );
}
