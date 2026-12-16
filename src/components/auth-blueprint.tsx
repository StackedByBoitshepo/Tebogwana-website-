// Quiet blueprint behind the sign-in panel: the crest's gears, drawn as a
// drawing-office sketch. Server rendered, animated in CSS, still under
// prefers-reduced-motion.
function gearPoints(teeth: number, pitchRadius: number) {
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

export function AuthBlueprint() {
  return (
    <svg
      className="auth-blueprint"
      viewBox="0 0 520 620"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern
          id="auth-grid"
          width="26"
          height="26"
          patternUnits="userSpaceOnUse"
        >
          <path d="M26 0H0V26" />
        </pattern>
      </defs>
      <rect width="520" height="620" fill="url(#auth-grid)" />
      <g className="auth-gear auth-gear-large">
        <polygon points={gearPoints(30, 132)} />
        <circle r="44" />
        <circle r="13" />
        <path d="M0 -44V-96M0 44V96M-44 0H-96M44 0H96" />
      </g>
      <g className="auth-gear auth-gear-small">
        <polygon points={gearPoints(18, 79)} />
        <circle r="27" />
        <circle r="9" />
        <path d="M0 -27V-58M0 27V58M-27 0H-58M27 0H58" />
      </g>
      <g className="auth-marks">
        <path d="M44 72H146M44 72V58M146 72V58" />
        <path d="M44 548H476" />
        <circle cx="44" cy="548" r="3.5" />
        <circle cx="476" cy="548" r="3.5" />
      </g>
    </svg>
  );
}
