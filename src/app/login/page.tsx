import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  Mail,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import { configured, serverClient } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { AuthForm } from "@/components/auth-form";
import { AuthFrame } from "@/components/auth-frame";
import { PortalGuide } from "@/components/portal-guide";
import { SignIn } from "@/components/sign-in";
import { homeFor } from "@/lib/portal-home";
import { sharedAuth } from "@/lib/supabase/school";
import { schoolPurpose } from "@/lib/school-purpose";

export const metadata = {
  title: "School sign-in",
  robots: { index: false, follow: false },
};

const points = [
  {
    icon: Mail,
    title: "No password to remember",
    body: "We email you a six-digit code each time you sign in.",
  },
  {
    icon: UserRoundCheck,
    title: "Invitation only",
    body: "Accounts are issued by the school office. There is no public sign-up.",
  },
  {
    icon: ShieldCheck,
    title: "Separate from Speak Up",
    body: "Your account is never linked to a Speak Up report, in either direction.",
  },
];

const problems: Record<string, string> = {
  "sign-in-failed": "Google sign-in did not finish. Please try again.",
  "invalid-link": "That link has expired or was already used. Sign in below.",
};

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!configured()) return <SetupPanel />;
  // Someone already signed in, with a school role, has no business here.
  const db = await serverClient();
  const { data } = await db.auth.getUser();
  if (data.user) {
    const { data: role } = await db.rpc("my_role");
    if (role) redirect(homeFor(role));
  }
  const { error } = await searchParams;
  const notice = error && Object.hasOwn(problems, error) ? problems[error] : "";
  return (
    <AuthFrame
      eyebrow="Tebogwana · School portal"
      heading={["Embracing", "our tomorrow."]}
      lead={schoolPurpose.tagline}
      points={points}
      below={<PortalGuide />}
    >
      {sharedAuth() ? (
        <SignIn
          title="Sign in"
          intro="Enter your email and we will send you a code to sign in with."
          notice={notice}
        />
      ) : (
        <AuthForm notice={notice} />
      )}
      <div className="auth-aside">
        <p>
          New to the staff portal?{" "}
          <a className="auth-aside-link" href="#portal-guide">
            See how it works
            <ArrowDown size={13} aria-hidden="true" />
          </a>
        </p>
        <p>
          Learner or parent with a school code?{" "}
          <Link className="auth-aside-link" href="/register">
            Request access
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </p>
        <p className="auth-fineprint">
          Your details are used for school access only.{" "}
          <Link href="/privacy">How your data is protected</Link>
        </p>
      </div>
    </AuthFrame>
  );
}
