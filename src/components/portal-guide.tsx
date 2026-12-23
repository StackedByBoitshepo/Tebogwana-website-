import { ChevronDown } from "lucide-react";
import { clock, guide, guideParts } from "@/lib/portal-guide";

// Below the sign-in form: a short video for staff, and the same thing in
// words. Nothing is fetched until somebody presses play.
export function PortalGuide() {
  return (
    <section
      className="portal-guide"
      id="portal-guide"
      aria-labelledby="portal-guide-title"
    >
      <div className="portal-guide-inner">
        <h2 id="portal-guide-title">How the staff portal works</h2>
        <p className="portal-guide-lead">
          For staff. Signing in, and what you can do once you are in. The video
          is {clock(guide.seconds)} long and has music but no speech.
        </p>
        <video
          controls
          playsInline
          preload="none"
          width={1920}
          height={1080}
          poster={guide.poster}
          aria-label="How the staff portal works"
        >
          <source src={guide.src} type="video/mp4" />
          <a href={guide.src}>Download the video</a>
        </video>
        <details>
          <summary>
            Read it instead
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <ol role="list">
            {guideParts.map(({ at, title, says, shows }) => (
              <li key={at}>
                <span className="portal-guide-time">{clock(at)}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{says}</p>
                  <p className="portal-guide-shows">On screen: {shows}</p>
                </div>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </section>
  );
}
