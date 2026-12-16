"use client";

import { Fragment, useId, useState } from "react";
import {
  coreSubjects,
  streamName,
  streamOptions,
  streamTechnologies,
  totalSubjects,
  type StreamOption,
  type StreamTechnology,
} from "@/lib/subject-streams";

const technologyIcon: Record<StreamTechnology["id"], React.ReactNode> = {
  mechanical: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="7.1" />
      <circle cx="12" cy="12" r="2.7" />
      <path d="M12 2.7v2.2M12 19.1v2.2M2.7 12h2.2M19.1 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" />
    </svg>
  ),
  civil: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M3 20h18" />
      <path d="M6 20V9l6-4 6 4v11" />
      <path d="M10 20v-5h4v5" />
    </svg>
  ),
  electrical: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z" />
    </svg>
  ),
};

export function SubjectStreams() {
  const id = useId();
  const [option, setOption] = useState<StreamOption["id"] | "">("");
  const [technology, setTechnology] = useState<StreamTechnology["id"] | "">("");

  const chosenOption = streamOptions.find((entry) => entry.id === option);
  const chosenTechnology = streamTechnologies.find(
    (entry) => entry.id === technology,
  );
  const chosen = [
    ...coreSubjects,
    ...(chosenOption ? chosenOption.subjects : []),
    ...(chosenTechnology ? [chosenTechnology.name] : []),
  ];
  const pending = [
    ...(chosenOption ? [] : ["Mathematics pairing", "Science pairing"]),
    ...(chosenTechnology ? [] : ["Technology subject"]),
  ];

  return (
    <section className="subject-streams" aria-labelledby={`${id}-title`}>
      <div className="stream-intro">
        <p className="stream-kicker">Current subject stream</p>
        <h2 id={`${id}-title`}>{streamName}</h2>
        <p>
          Every learner in the stream takes the same four subjects. You then
          choose a mathematics and science pairing, and one technology subject,
          making {totalSubjects} subjects in total. Make your choices below to
          see the full package.
        </p>
      </div>

      <div className="stream-builder">
        <div className="stream-steps">
          <div className="stream-core">
            <p className="stream-step-label">
              Everyone takes these <span>Subjects 1–4</span>
            </p>
            <ol className="stream-core-list">
              {coreSubjects.map((subject) => (
                <li key={subject}>{subject}</li>
              ))}
            </ol>
          </div>

          <fieldset className="stream-choice">
            <legend>
              <span className="stream-step-number">Step 1</span>
              Choose your mathematics and science pairing
              <span className="stream-step-hint">
                Subjects 5 and 6: one option, not both
              </span>
            </legend>
            <div className="stream-cards stream-cards-two">
              {streamOptions.map((entry, index) => (
                <Fragment key={entry.id}>
                  {index > 0 && (
                    <span className="stream-or" aria-hidden="true">
                      or
                    </span>
                  )}
                  <label
                    className="stream-card"
                    data-selected={option === entry.id}
                  >
                    <input
                      type="radio"
                      name={`${id}-option`}
                      value={entry.id}
                      checked={option === entry.id}
                      onChange={() => setOption(entry.id)}
                    />
                    <span className="stream-card-body">
                      <span className="stream-card-name">{entry.name}</span>
                      <span className="stream-card-title">{entry.title}</span>
                      <span className="stream-card-subjects">
                        {entry.subjects.map((subject) => (
                          <span key={subject}>{subject}</span>
                        ))}
                      </span>
                      <span className="stream-card-summary">
                        {entry.summary}
                      </span>
                    </span>
                  </label>
                </Fragment>
              ))}
            </div>
          </fieldset>

          <fieldset className="stream-choice">
            <legend>
              <span className="stream-step-number">Step 2</span>
              Choose one technology subject
              <span className="stream-step-hint">
                Subject 7: taken with either option above
              </span>
            </legend>
            <div className="stream-cards stream-cards-three">
              {streamTechnologies.map((entry) => (
                <label
                  className="stream-card stream-card-technology"
                  key={entry.id}
                  data-selected={technology === entry.id}
                >
                  <input
                    type="radio"
                    name={`${id}-technology`}
                    value={entry.id}
                    checked={technology === entry.id}
                    onChange={() => setTechnology(entry.id)}
                  />
                  <span className="stream-card-body">
                    <span className="stream-card-icon">
                      {technologyIcon[entry.id]}
                    </span>
                    <span className="stream-card-title">{entry.name}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="stream-choice-detail" aria-live="polite">
              {chosenTechnology
                ? chosenTechnology.summary
                : "Select a technology subject to read what it covers."}
            </p>
          </fieldset>
        </div>

        <aside className="stream-summary" aria-label="Your subject package">
          <p className="stream-step-label">Your subject package</p>
          <p className="stream-count">
            <strong>{chosen.length}</strong> of {totalSubjects} subjects chosen
          </p>
          <div
            className="stream-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalSubjects}
            aria-valuenow={chosen.length}
            aria-label="Subjects chosen"
          >
            <span
              style={{ width: `${(chosen.length / totalSubjects) * 100}%` }}
            />
          </div>
          <ol className="stream-summary-list" aria-live="polite">
            {chosen.map((subject) => (
              <li key={subject}>{subject}</li>
            ))}
            {pending.map((label) => (
              <li className="stream-summary-pending" key={label}>
                {label}
              </li>
            ))}
          </ol>
          {(option || technology) && (
            <button
              className="button button-outline"
              type="button"
              onClick={() => {
                setOption("");
                setTechnology("");
              }}
            >
              Start again
            </button>
          )}
          <p className="caption">
            Subject availability and placement are confirmed by the school.
            Contact the office before choosing.
          </p>
        </aside>
      </div>
    </section>
  );
}
