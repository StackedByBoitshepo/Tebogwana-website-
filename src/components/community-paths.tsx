"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

const audiences = [
  {
    id: "families",
    label: "Parents & families",
    links: [
      ["Admissions information", "/admissions"],
      ["School policies & forms", "/policies"],
      ["Contact the school", "/contact"],
    ],
  },
  {
    id: "learners",
    label: "Learners",
    links: [
      ["Bursaries & applications", "/opportunities"],
      ["Curriculum & learning", "/curriculum"],
      ["School calendar", "/events"],
    ],
  },
  {
    id: "educators",
    label: "Educators",
    links: [
      ["Sign in to the staff portal", "/login"],
      ["Teaching resources", "/resources"],
      ["Educator directory", "/educators"],
    ],
  },
] as const;

export function CommunityPaths() {
  const [selected, setSelected] = useState(0);
  const audience = audiences[selected];
  return (
    <section className="community-paths" aria-labelledby="community-heading">
      <div className="container community-paths-inner">
        <h2 id="community-heading">
          Your school. <br />
          Your starting point.
        </h2>
        <div className="community-paths-content">
          <div
            role="tablist"
            aria-label="Information for our community"
            className="audience-tabs"
          >
            {audiences.map((item, index) => (
              <button
                key={item.id}
                id={`audience-${item.id}`}
                role="tab"
                aria-selected={index === selected}
                aria-controls={`paths-${item.id}`}
                tabIndex={index === selected ? 0 : -1}
                onClick={() => setSelected(index)}
                onKeyDown={(event) => {
                  const next =
                    event.key === "ArrowRight"
                      ? (index + 1) % audiences.length
                      : event.key === "ArrowLeft"
                        ? (index + audiences.length - 1) % audiences.length
                        : event.key === "Home"
                          ? 0
                          : event.key === "End"
                            ? audiences.length - 1
                            : null;
                  if (next !== null) {
                    event.preventDefault();
                    setSelected(next);
                    document
                      .getElementById(`audience-${audiences[next].id}`)
                      ?.focus();
                  }
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          {audiences.map((item, index) => (
            <div
              key={item.id}
              id={`paths-${item.id}`}
              role="tabpanel"
              aria-labelledby={`audience-${item.id}`}
              hidden={index !== selected}
              tabIndex={0}
              className="audience-panel"
            >
              {item.links.map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                  <ArrowRight size={17} strokeWidth={1.5} />
                </Link>
              ))}
            </div>
          ))}
          <noscript>
            <p className="audience-fallback">
              Also find <Link href="/curriculum">learner information</Link> and{" "}
              <Link href="/resources">educator resources</Link> through the main
              navigation.
            </p>
          </noscript>
          <span className="sr-only" aria-live="polite">
            Showing information for {audience.label.toLowerCase()}
          </span>
        </div>
      </div>
    </section>
  );
}
