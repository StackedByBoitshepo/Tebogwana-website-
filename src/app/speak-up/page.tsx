import { SpeakUpForm } from "@/components/speak-up-form";
import { configured } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Speak Up",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function SpeakUp() {
  return (
    <main id="main-content" className="container community-page">
      <p className="eyebrow dark">TEBOGWANA / SPEAK UP</p>
      <h1>You deserve to feel safe.</h1>
      <p className="community-lead">
        Report bullying or another safety concern. Keep your private code to
        check for a reply.
      </p>
      <SpeakUpForm
        enabled={
          configured() &&
          Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) &&
          process.env.SPEAK_UP_ENABLED === "true"
        }
      />
    </main>
  );
}
