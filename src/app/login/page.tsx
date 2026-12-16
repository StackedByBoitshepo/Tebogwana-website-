import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  KeyRound,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { AuthForm } from "@/components/auth-form";
import { AuthBlueprint } from "@/components/auth-blueprint";
import { schoolPurpose } from "@/lib/school-purpose";

export const metadata = {
  title: "School sign-in",
  robots: { index: false, follow: false },
};

const assurances = [
  {
    icon: UserRoundCheck,
    title: "Invitation only",
    body: "Accounts are issued by the school office. There is no public sign-up.",
  },
  {
    icon: KeyRound,
    title: "Two-factor for administrators",
    body: "Anyone who can publish or read reports verifies with an authenticator.",
  },
  {
    icon: ShieldCheck,
    title: "Separate from Speak Up",
    body: "Your account is never linked to a Speak Up report, in either direction.",
  },
];

export default function Login() {
  if (!configured()) return <SetupPanel />;
  return (
    <main id="main-content" className="auth-screen">
      <section className="auth-canvas">
        <AuthBlueprint />
        <div className="auth-canvas-inner">
          <Image
            className="auth-crest"
            src="/school-crest.svg?v=4"
            alt=""
            width={1380}
            height={1465}
            priority
          />
          <p className="auth-eyebrow">Tebogwana · School portal</p>
          <h1>
            Embracing
            <br />
            <i>our tomorrow.</i>
          </h1>
          <p className="auth-lead">{schoolPurpose.tagline}</p>
          <ul className="auth-assurances" role="list">
            {assurances.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <Icon size={17} aria-hidden="true" />
                <div>
                  <strong>{title}</strong>
                  <span>{body}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-panel-inner">
          <AuthForm />
          <div className="auth-aside">
            <p>
              Invited by the school?{" "}
              <Link className="auth-aside-link" href="/auth/invite">
                Accept your invitation
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </p>
            <p className="auth-fineprint">
              Account details are used for school access only and sit behind
              role-based permissions.{" "}
              <Link href="/privacy">How your data is protected</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
