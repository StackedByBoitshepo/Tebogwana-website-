"use client";

import { useId, useState } from "react";

// Idealised tooth silhouettes. The pitch radii and angular ratio share one module.
function gearPath(teeth: number, pitchRadius: number) {
  const profile = [
    [-0.5, -7],
    [-0.32, -7],
    [-0.23, 0],
    [-0.15, 6],
    [0.15, 6],
    [0.23, 0],
    [0.32, -7],
    [0.5, -7],
  ];
  return Array.from({ length: teeth }, (_, tooth) =>
    profile
      .map(([offset, depth]) => {
        const angle = ((tooth + offset) / teeth) * Math.PI * 2;
        const radius = pitchRadius + depth;
        return `${(radius * Math.cos(angle)).toFixed(2)},${(radius * Math.sin(angle)).toFixed(2)}`;
      })
      .join(" "),
  ).join(" ");
}

const outlines = {
  input: gearPath(12, 48),
  24: gearPath(24, 96),
  36: gearPath(36, 144),
};

export function EngineeringStudy() {
  const id = useId();
  const [angle, setAngle] = useState(90);
  const [teeth, setTeeth] = useState<24 | 36>(24);
  const ratio = teeth / 12;
  const output = -(angle / ratio);
  const radius = teeth * 4;
  const firstX = teeth === 24 ? 196 : 148;
  const secondX = firstX + 48 + radius;
  const centreY = 170;
  const outputPhase = 180 + 180 / teeth;

  return (
    <figure
      className="engineering-study"
      aria-label="Explore a simple gear ratio"
    >
      <div className="study-heading">
        <span>ENGINEERING, EXPLAINED</span>
        <span>01 — MOTION</span>
      </div>
      <svg
        className="gear-study"
        viewBox="0 0 600 400"
        role="img"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
      >
        <title id={`${id}-title`}>An interactive pair of meshing gears</title>
        <desc id={`${id}-description`}>
          A yellow 12-tooth input gear drives a blue {teeth}-tooth output gear.
          The output rotates in the opposite direction at one{" "}
          {ratio === 2 ? "half" : "third"} of the input angle.
        </desc>
        <path
          d={`M55 ${centreY}H545`}
          stroke="var(--line)"
          strokeDasharray="4 6"
        />
        <g transform={`translate(${firstX} ${centreY}) rotate(${angle})`}>
          <polygon
            points={outlines.input}
            fill="var(--accent)"
            stroke="var(--navy)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle r="20" fill="white" stroke="var(--navy)" strokeWidth="1.5" />
          <path
            d="M0 -20V-35M0 20V35M20 0H35M-20 0H-35"
            stroke="var(--navy)"
            strokeWidth="1.5"
          />
          <circle r="4" fill="var(--navy)" />
        </g>
        <g
          transform={`translate(${secondX} ${centreY}) rotate(${output + outputPhase})`}
        >
          <polygon
            points={outlines[teeth]}
            fill="var(--navy)"
            stroke="var(--navy)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle r={radius - 23} fill="white" />
          {[0, 120, 240].map((rotation) => (
            <path
              key={rotation}
              d={`M0 0L-9 ${-(radius - 22)}H9L0 0Z`}
              fill="var(--navy)"
              transform={`rotate(${rotation})`}
            />
          ))}
          <circle r="23" fill="var(--navy)" />
          <circle r="9" fill="white" />
          <circle cx={radius - 12} cy="0" r="3" fill="var(--accent)" />
        </g>
        <path
          d={`M${firstX} 239V345H${secondX}V${centreY + radius + 12}M${firstX - 5} 339L${firstX + 5} 351M${secondX - 5} 339L${secondX + 5} 351`}
          stroke="var(--navy)"
          strokeWidth="1"
          fill="none"
        />
        <text x={firstX} y="379" textAnchor="middle">
          12 TEETH / INPUT
        </text>
        <text x={secondX} y="379" textAnchor="middle">
          {teeth} TEETH / OUTPUT
        </text>
      </svg>
      <div className="study-controls">
        <div className="study-angle">
          <label htmlFor={`${id}-angle`}>
            Turn the input gear{" "}
            <output htmlFor={`${id}-angle`}>{angle}°</output>
          </label>
          <input
            id={`${id}-angle`}
            type="range"
            min="0"
            max="360"
            step="1"
            value={angle}
            onChange={(event) => setAngle(Number(event.target.value))}
          />
        </div>
        <fieldset className="study-ratio">
          <legend>Gear ratio</legend>
          {([24, 36] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={teeth === value}
              onClick={() => setTeeth(value)}
            >
              {value / 12}:1
            </button>
          ))}
        </fieldset>
      </div>
      <figcaption id={`${id}-caption`}>
        <strong aria-live="polite">
          Output rotation: {Number(output.toFixed(1))}°
        </strong>
        <p>
          A larger gear turns more slowly, in the opposite direction. Try a
          different ratio.
        </p>
        <span>Illustration of a principle. Simplified tooth profiles.</span>
        <a href="https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt7.html">
          Read about gear mechanisms at Carnegie Mellon ↗
        </a>
        <noscript>
          <p>
            The controls need JavaScript. This example shows a 90° input
            producing a 45° turn in the opposite direction.
          </p>
        </noscript>
      </figcaption>
    </figure>
  );
}
