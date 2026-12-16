import Image from "next/image";
import Link from "next/link";
import { MailCheck, ShieldCheck, Timer } from "lucide-react";
import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { AuthBlueprint } from "@/components/auth-blueprint";
import { InviteForm } from "@/components/invite-form";

export const metadata = {
  title: "Accept your invitation",
  robots: { index: false, follow: false },
};

const steps = [
  {
    icon: MailCheck,
    title: "A code, not a link",
    body: "OmnitechWorks emails six digits. Nothing in the message can sign you in on its own.",
  },
  {
    icon: Timer,
    title: "Fifteen minutes, one use",
    body: "Codes expire quickly and stop working after five wrong attempts.",
  },
  {
    icon: ShieldCheck,
    title: "Only invited addresses",
    body: "An address the school has not invited cannot be sent a code or redeem one.",
  },
];

export default function Invite() {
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
          <p className="auth-eyebrow">Tebogwana · Staff invitation</p>
          <h1>
            Welcome to
            <br />
            <i>the workspace.</i>
          </h1>
          <p className="auth-lead">
            Set up the account the school office created for you.
          </p>
          <ul className="auth-assurances" role="list">
            {steps.map(({ icon: Icon, title, body }) => (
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
          <InviteForm />
          <div className="auth-aside">
            <p>
              Already set up?{" "}
              <Link className="auth-aside-link" href="/login">
                Sign in
              </Link>
            </p>
            <p className="auth-fineprint">
              Not expecting an invitation? Ignore it and tell the school office.{" "}
              <Link href="/privacy">How your data is protected</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
