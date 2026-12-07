import Link from "next/link";
import { schoolPurpose } from "@/lib/school-purpose";

export function SchoolPurpose({ compact = false }: { compact?: boolean }) {
  if (compact)
    return (
      <section
        className="container purpose-introduction"
        aria-labelledby="purpose-introduction-title"
      >
        <div>
          <p className="purpose-label">Our purpose</p>
          <h2 id="purpose-introduction-title">{schoolPurpose.tagline}</h2>
        </div>
        <div className="purpose-introduction-copy">
          <p>{schoolPurpose.mission[0]}</p>
          <Link className="purpose-link" href="/vision-and-mission">
            Our motto, mission & vision
          </Link>
        </div>
      </section>
    );

  return (
    <div className="school-purpose">
      <section className="purpose-motto" aria-labelledby="purpose-motto-title">
        <p className="purpose-label">Our motto</p>
        <h2 id="purpose-motto-title">{schoolPurpose.motto}</h2>
        <p className="purpose-tagline">{schoolPurpose.tagline}</p>
      </section>
      <div className="purpose-statements">
        <section
          className="purpose-vision"
          aria-labelledby="purpose-vision-title"
        >
          <h2 id="purpose-vision-title" className="purpose-label">
            Our vision
          </h2>
          <p className="purpose-vision-statement">
            {schoolPurpose.vision.statement}
          </p>
          <p>{schoolPurpose.vision.description}</p>
        </section>
        <section
          className="purpose-mission"
          aria-labelledby="purpose-mission-title"
        >
          <h2 id="purpose-mission-title" className="purpose-label">
            Our mission
          </h2>
          <ul role="list">
            {schoolPurpose.mission.map((commitment) => (
              <li key={commitment}>{commitment}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="purpose-focus">
        Engineering school of specialisation <span aria-hidden="true"> / </span>{" "}
        Focus: Automotive
      </p>
    </div>
  );
}
