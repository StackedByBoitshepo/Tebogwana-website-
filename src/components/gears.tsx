import { gearPath, meshed } from "@/lib/gear";

const small = meshed(12, 8, -30),
  tiny = meshed(12, 6, 90);

/** Three meshed gears, from the school crest. Turning, or stuck. */
export function Gears({ stuck = false }: { stuck?: boolean }) {
  return (
    <svg
      className={`gears${stuck ? " stuck" : ""}`}
      viewBox="-37 -52 104 106"
      aria-hidden="true"
      focusable="false"
    >
      <g className="gear gear-12">
        <path d={gearPath(12)} />
      </g>
      <g transform={`translate(${small.x} ${small.y}) rotate(${small.turn})`}>
        <g className="gear gear-8">
          <path d={gearPath(8)} />
        </g>
      </g>
      <g transform={`translate(${tiny.x} ${tiny.y}) rotate(${tiny.turn})`}>
        <g className="gear gear-6">
          <path d={gearPath(6)} />
        </g>
      </g>
    </svg>
  );
}

/** One gear that has lost a tooth, standing in for the zero in 404. */
export function BrokenGear() {
  return (
    <svg viewBox="-34 -34 68 68" aria-hidden="true" focusable="false">
      <g className="gear gear-lost">
        <path d={gearPath(12, [2])} />
      </g>
    </svg>
  );
}
