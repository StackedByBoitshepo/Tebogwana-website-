import Image from "next/image";
import { AuthBlueprint } from "@/components/auth-blueprint";

export type Assurance = {
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: "true" }>;
  title: string;
  body: string;
};

// Every page on the way into the portal shares this frame, so nobody lands on
// a screen that looks like a different site halfway through signing in.
export function AuthFrame({
  eyebrow,
  heading,
  lead,
  points = [],
  children,
  below,
}: {
  eyebrow: string;
  heading: [string, string];
  lead: string;
  points?: Assurance[];
  children: React.ReactNode;
  /** Full width, under the form. */
  below?: React.ReactNode;
}) {
  return (
    <main id="main-content">
      <div className="auth-screen">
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
            <p className="auth-eyebrow">{eyebrow}</p>
            <h1>
              {heading[0]} <br />
              <i>{heading[1]}</i>
            </h1>
            <p className="auth-lead">{lead}</p>
            {points.length > 0 && (
              <ul className="auth-assurances" role="list">
                {points.map(({ icon: Icon, title, body }) => (
                  <li key={title}>
                    <Icon size={17} aria-hidden="true" />
                    <div>
                      <strong>{title}</strong>
                      <span>{body}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        <section className="auth-panel">
          <div className="auth-panel-inner">{children}</div>
        </section>
      </div>
      {below}
    </main>
  );
}
