import Link from "next/link";
import { AuthFrame } from "@/components/auth-frame";
import { PortalSignout } from "@/components/portal-signout";
import { configured, serverClient } from "@/lib/supabase/server";

export const metadata = {
  title: "School access required",
  robots: { index: false, follow: false },
};

export default async function Denied() {
  const email = configured()
    ? (await (await serverClient()).auth.getUser()).data.user?.email
    : null;
  return (
    <AuthFrame
      eyebrow="Tebogwana · School portal"
      heading={["This account", "has no access."]}
      lead="Signing in worked, but the school has not opened this area to you."
    >
      <div className="form">
        <h2>Not on the list yet</h2>
        <p className="admin-hint">
          {email ? (
            <>
              You are signed in as <strong>{email}</strong>. If the school
              invited a different address, sign out and use that one.
            </>
          ) : (
            "If the school invited you, sign in with the exact address they used."
          )}
        </p>
        <PortalSignout className="button button-navy" />
        <p className="admin-hint">
          Learner or parent?{" "}
          <Link className="auth-aside-link" href="/register">
            Use your school code
          </Link>
        </p>
      </div>
    </AuthFrame>
  );
}
