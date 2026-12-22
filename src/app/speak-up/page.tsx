import { SpeakUpForm } from "@/components/speak-up-form";
import { safetyConnected } from "@/lib/safety-service";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Speak Up",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function SpeakUp() {
  const enabled = safetyConnected() && process.env.SPEAK_UP_ENABLED === "true";
  return (
    <main id="main-content" className="container community-page">
      <p className="eyebrow dark">TEBOGWANA / SPEAK UP</p>
      <h1>You deserve to feel safe.</h1>
      <p className="community-lead">
        {enabled
          ? "Report bullying or another safety concern. Keep your private code to check for a reply."
          : "If someone is hurting or frightening you, it is not your fault, and there are people who will help."}
      </p>
      <SpeakUpForm enabled={enabled} />
    </main>
  );
}
