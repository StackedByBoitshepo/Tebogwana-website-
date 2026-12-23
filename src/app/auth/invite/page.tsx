import Link from "next/link";
import { ArrowDown, MailCheck, ShieldCheck, Timer } from "lucide-react";
import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { AuthFrame } from "@/components/auth-frame";
import { PortalGuide } from "@/components/portal-guide";
import { SignIn } from "@/components/sign-in";

export const metadata = {
  title: "Accept your invitation",
  robots: { index: false, follow: false },
};

const points = [
  {
    icon: MailCheck,
    title: "Your code comes from OmnitechWorks",
    body: "They run the portal for the school. No one will ever ask you for the code.",
  },
  {
    icon: Timer,
    title: "Fifteen minutes, one use",
    body: "Codes expire quickly and stop working after five wrong attempts.",
  },
  {
    icon: ShieldCheck,
    title: "Only invited addresses",
    body: "Use the exact address the school invited.",
  },
];

export default function Invite() {
  if (!configured()) return <SetupPanel />;
  return (
    <AuthFrame
      eyebrow="Tebogwana · Staff invitation"
      heading={["Welcome to", "the workspace."]}
      lead="Open the account the school office made for you."
      points={points}
      below={<PortalGuide />}
    >
      <SignIn
        title="Accept your invitation"
        intro="Enter the email address the school invited. We will send you a code, and that is all you need."
      />
      <div className="auth-aside">
        <p>
          New to the staff portal?{" "}
          <a className="auth-aside-link" href="#portal-guide">
            See how it works
            <ArrowDown size={13} aria-hidden="true" />
          </a>
        </p>
        <p className="auth-fineprint">
          Not expecting an invitation? Ignore it and tell the school office.{" "}
          <Link href="/privacy">How your data is protected</Link>
        </p>
      </div>
    </AuthFrame>
  );
}
