"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * A cross-section of an inline-four engine that assembles itself and then runs.
 * Geometry is a real slider-crank: the piston follows the crank pin through a
 * connecting rod of fixed length, and the valves are lifted by cams turning at
 * half crank speed. Dimensions are drawing units, not millimetres.
 */
const CYLINDERS = [0, 1, 2, 3];
const CX = [92, 237, 382, 527];
// Firing order 1-3-4-2 places each cylinder in the 720 degree four-stroke cycle.
const CYCLE_OFFSET = [0, 540, 180, 360];
const CRANK_Y = 354;
const CRANK_R = 34;
const ROD = 112;
const DECK = 178;
const BORE = 34;
const VALVE_DX = 21;
const CAM_Y = 121;
const MAX_LIFT = 10;
const INTAKE_WINDOW = [0, 195];
const EXHAUST_WINDOW = [525, 720];
const IGNITION = [352, 430];
const SPEEDS = { slow: 55, steady: 150, fast: 330 };
const STROKES = ["Intake", "Compression", "Power", "Exhaust"];
const ASSEMBLY_SECONDS = 4.2;

// name, start, end, travelled x, travelled y
const ASSEMBLY: [string, number, number, number, number][] = [
  ["block", 0, 0.16, 0, 130],
  ["crank", 0.13, 0.33, 0, 150],
  ["rods", 0.3, 0.48, -210, 40],
  ["pistons", 0.44, 0.63, 0, -190],
  ["charge", 0.46, 0.66, 0, 0],
  ["head", 0.58, 0.75, 0, -160],
  ["valves", 0.71, 0.86, 210, 0],
  ["cams", 0.81, 0.93, 0, -130],
  ["plugs", 0.89, 1, 0, -100],
];

function valveLift(phase: number, [open, shut]: number[]) {
  if (phase < open || phase > shut) return 0;
  return MAX_LIFT * Math.sin((Math.PI * (phase - open)) / (shut - open));
}

/** Slider-crank positions for one cylinder at a given crank angle. */
function geometry(cylinder: number, cycle: number) {
  const phase = (cycle + CYCLE_OFFSET[cylinder]) % 720;
  const theta = phase % 360;
  const radians = (theta * Math.PI) / 180;
  const sin = Math.sin(radians);
  const cos = Math.cos(radians);
  const pinX = CX[cylinder] + CRANK_R * sin;
  const pinY = CRANK_Y - CRANK_R * cos;
  const reach =
    CRANK_R * cos + Math.sqrt(ROD * ROD - CRANK_R * CRANK_R * sin * sin);
  const wristY = CRANK_Y - reach;
  const rodAngle =
    (Math.atan2(CX[cylinder] - pinX, pinY - wristY) * 180) / Math.PI;
  const intake = valveLift(phase, INTAKE_WINDOW);
  const exhaust = valveLift(phase, EXHAUST_WINDOW);
  const burning =
    phase >= IGNITION[0] && phase <= IGNITION[1]
      ? 1 - (phase - IGNITION[0]) / (IGNITION[1] - IGNITION[0])
      : 0;
  return {
    phase,
    theta,
    pinX,
    pinY,
    wristY,
    rodAngle,
    intake,
    exhaust,
    burning,
  };
}

const CHARGE = ["intake", "compression", "power", "exhaust"];

/** How strongly the gas column reads, stroke by stroke. */
function chargeOpacity(phase: number) {
  if (phase < 180) return 0.14;
  if (phase < 360) return 0.14 + 0.22 * ((phase - 180) / 180);
  if (phase < 540) return 0.62 - 0.34 * ((phase - 360) / 180);
  return 0.2;
}

function easeOut(value: number) {
  const clamped = Math.min(1, Math.max(0, value));
  return 1 - Math.pow(1 - clamped, 3);
}

export function EngineeringStudy() {
  const id = useId();
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>("steady");
  const [labelled, setLabelled] = useState(false);

  const parts = useRef<Record<string, SVGGraphicsElement | null>>({});
  const svgRef = useRef<SVGSVGElement>(null);
  const readoutRef = useRef<HTMLOutputElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const cycleRef = useRef(0);
  const buildRef = useRef(1);
  const runningRef = useRef(running);
  const speedRef = useRef(speed);

  runningRef.current = running;
  speedRef.current = speed;

  const register = useCallback(
    (name: string) => (element: SVGGraphicsElement | null) => {
      parts.current[name] = element;
    },
    [],
  );

  const paint = useCallback((withReadout: boolean) => {
    const cycle = cycleRef.current;
    const build = buildRef.current;
    for (const [name, start, end, dx, dy] of ASSEMBLY) {
      const group = parts.current[`build-${name}`];
      if (!group) continue;
      const progress = easeOut((build - start) / (end - start));
      group.setAttribute("opacity", progress.toFixed(3));
      group.setAttribute(
        "transform",
        `translate(${(dx * (1 - progress)).toFixed(2)} ${(dy * (1 - progress)).toFixed(2)})`,
      );
    }
    for (const cylinder of CYLINDERS) {
      const g = geometry(cylinder, cycle);
      parts.current[`crank-${cylinder}`]?.setAttribute(
        "transform",
        `translate(${CX[cylinder]} ${CRANK_Y}) rotate(${g.theta.toFixed(2)})`,
      );
      parts.current[`rod-${cylinder}`]?.setAttribute(
        "transform",
        `translate(${g.pinX.toFixed(2)} ${g.pinY.toFixed(2)}) rotate(${g.rodAngle.toFixed(2)})`,
      );
      parts.current[`piston-${cylinder}`]?.setAttribute(
        "transform",
        `translate(${CX[cylinder]} ${g.wristY.toFixed(2)})`,
      );
      parts.current[`intake-${cylinder}`]?.setAttribute(
        "transform",
        `translate(0 ${g.intake.toFixed(2)})`,
      );
      parts.current[`exhaust-${cylinder}`]?.setAttribute(
        "transform",
        `translate(0 ${g.exhaust.toFixed(2)})`,
      );
      parts.current[`intake-spring-${cylinder}`]?.setAttribute(
        "transform",
        `translate(${CX[cylinder] - VALVE_DX} 171) scale(1 ${((21 - g.intake) / 21).toFixed(3)})`,
      );
      parts.current[`exhaust-spring-${cylinder}`]?.setAttribute(
        "transform",
        `translate(${CX[cylinder] + VALVE_DX} 171) scale(1 ${((21 - g.exhaust) / 21).toFixed(3)})`,
      );
      parts.current[`intake-cam-${cylinder}`]?.setAttribute(
        "transform",
        `translate(${CX[cylinder] - VALVE_DX} ${CAM_Y}) rotate(${((g.phase - 97.5) / 2).toFixed(2)})`,
      );
      parts.current[`exhaust-cam-${cylinder}`]?.setAttribute(
        "transform",
        `translate(${CX[cylinder] + VALVE_DX} ${CAM_Y}) rotate(${((g.phase - 622.5) / 2).toFixed(2)})`,
      );
      const charge = parts.current[`charge-${cylinder}`];
      if (charge) {
        const crown = g.wristY - 24;
        charge.setAttribute("height", Math.max(0, crown - DECK).toFixed(2));
        charge.setAttribute("opacity", chargeOpacity(g.phase).toFixed(3));
        charge.setAttribute(
          "class",
          `engine-charge engine-charge-${CHARGE[Math.floor(g.phase / 180)]}`,
        );
      }
      parts.current[`burn-${cylinder}`]?.setAttribute(
        "opacity",
        (g.burning * build).toFixed(3),
      );
    }
    if (withReadout) {
      const lead = geometry(0, cycle);
      if (readoutRef.current)
        readoutRef.current.textContent = `${STROKES[Math.floor(lead.phase / 180)]} · ${Math.round(lead.theta)}°`;
      if (sliderRef.current && document.activeElement !== sliderRef.current)
        sliderRef.current.value = String(Math.round(cycle));
    }
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let readoutDue = 0;
    let building = false;

    if (reduced.matches) {
      // Hold still and let the slider do the work instead.
      setRunning(false);
    } else {
      buildRef.current = 0;
      paint(true);
    }

    function step(now: number) {
      const delta = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (building) {
        buildRef.current = Math.min(
          1,
          buildRef.current + delta / ASSEMBLY_SECONDS,
        );
        if (buildRef.current === 1) building = false;
      } else if (runningRef.current) {
        cycleRef.current =
          (cycleRef.current + SPEEDS[speedRef.current] * delta) % 720;
      } else {
        // Nothing is moving, so there is nothing to repaint.
        frame = requestAnimationFrame(step);
        return;
      }
      readoutDue += delta;
      const withReadout = readoutDue > 0.12;
      if (withReadout) readoutDue = 0;
      paint(withReadout);
      frame = requestAnimationFrame(step);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        if (!reduced.matches) building = true;
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.35 },
    );
    if (svgRef.current) observer.observe(svgRef.current);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paint]);

  function scrub(value: number) {
    cycleRef.current = value;
    setRunning(false);
    paint(true);
  }

  const initial = CYLINDERS.map((cylinder) => geometry(cylinder, 0));

  return (
    <figure className="engineering-study" aria-labelledby={`${id}-title`}>
      <div className="study-heading">
        <span>ENGINEERING, EXPLAINED</span>
        <span>01 / THE FOUR-STROKE ENGINE</span>
      </div>
      <svg
        ref={svgRef}
        className="engine-study"
        viewBox="0 0 790 446"
        role="img"
        aria-labelledby={`${id}-title ${id}-description`}
      >
        <title id={`${id}-title`}>
          An inline-four engine that builds itself and runs
        </title>
        <desc id={`${id}-description`}>
          A cut-away of a four-cylinder engine. The crankshaft turns, connecting
          rods drive four pistons up and down their bores, and an overhead
          camshaft opens the intake and exhaust valves in turn. Each cylinder
          fires once every two turns of the crankshaft, in the order one, three,
          four, two.
        </desc>

        <g className="engine-block" ref={register("build-block")}>
          <path d="M44 178H575V414Q575 432 557 432H62Q44 432 44 414Z" />
          <path className="engine-hatch" d="M44 178H575" />
          {CYLINDERS.map((cylinder) => (
            <g key={cylinder}>
              <path
                className="engine-cavity"
                d={`M${CX[cylinder] - BORE} ${DECK}H${CX[cylinder] + BORE}V310H${CX[cylinder] - BORE}Z`}
              />
              <path
                d={`M${CX[cylinder] - BORE} ${DECK}V310`}
                className="engine-bore"
              />
              <path
                d={`M${CX[cylinder] + BORE} ${DECK}V310`}
                className="engine-bore"
              />
            </g>
          ))}
          <path className="engine-centre" d={`M52 ${CRANK_Y}H567`} />
        </g>

        <g ref={register("build-charge")}>
          {CYLINDERS.map((cylinder) => (
            <rect
              key={cylinder}
              ref={register(`charge-${cylinder}`)}
              className="engine-charge engine-charge-intake"
              x={CX[cylinder] - BORE}
              y={DECK}
              width={BORE * 2}
              height={Math.max(0, initial[cylinder].wristY - 24 - DECK).toFixed(
                2,
              )}
              opacity={chargeOpacity(initial[cylinder].phase).toFixed(3)}
            />
          ))}
        </g>

        <g className="engine-crank" ref={register("build-crank")}>
          {[60, 165, 310, 455, 560].map((x) => (
            <circle key={x} cx={x} cy={CRANK_Y} r="13" />
          ))}
          {CYLINDERS.map((cylinder) => (
            <g
              key={cylinder}
              ref={register(`crank-${cylinder}`)}
              transform={`translate(${CX[cylinder]} ${CRANK_Y}) rotate(${initial[cylinder].theta})`}
            >
              <path className="engine-weight" d="M-30 0A30 30 0 0 0 30 0Z" />
              <path d={`M-9 0L-9 ${-CRANK_R}H9L9 0Z`} className="engine-web" />
              <circle cy={-CRANK_R} r="10" className="engine-pin" />
              <circle r="6" />
            </g>
          ))}
        </g>

        <g className="engine-rods" ref={register("build-rods")}>
          {CYLINDERS.map((cylinder) => (
            <g
              key={cylinder}
              ref={register(`rod-${cylinder}`)}
              transform={`translate(${initial[cylinder].pinX.toFixed(2)} ${initial[cylinder].pinY.toFixed(2)}) rotate(${initial[cylinder].rodAngle.toFixed(2)})`}
            >
              <path d={`M-9 0L-5 ${-ROD}H5L9 0Z`} className="engine-beam" />
              <circle r="15" />
              <circle cy={-ROD} r="9" />
              <path d={`M0 -14V${-ROD + 12}`} className="engine-hatch" />
            </g>
          ))}
        </g>

        <g className="engine-pistons" ref={register("build-pistons")}>
          {CYLINDERS.map((cylinder) => (
            <g
              key={cylinder}
              ref={register(`piston-${cylinder}`)}
              transform={`translate(${CX[cylinder]} ${initial[cylinder].wristY.toFixed(2)})`}
            >
              <path d="M-32 -24H32V14Q32 22 24 22H-24Q-32 22 -32 14Z" />
              {[-19, -15, -11].map((y) => (
                <path key={y} d={`M-32 ${y}H32`} className="engine-ring" />
              ))}
              <circle r="7" className="engine-pin" />
            </g>
          ))}
        </g>

        <g className="engine-head" ref={register("build-head")}>
          <path d="M44 98Q44 86 56 86H563Q575 86 575 98V178H44Z" />
          {CYLINDERS.map((cylinder) => (
            <g
              key={cylinder}
              ref={register(`burn-${cylinder}`)}
              className="engine-burn"
              opacity="0"
            >
              <circle cx={CX[cylinder]} cy="190" r="19" />
              <path
                d={`M${CX[cylinder] - 30} 190H${CX[cylinder] + 30}M${CX[cylinder]} 178V204`}
              />
            </g>
          ))}
        </g>

        <g className="engine-valves" ref={register("build-valves")}>
          {CYLINDERS.map((cylinder) =>
            (["intake", "exhaust"] as const).map((kind) => {
              const vx =
                CX[cylinder] + (kind === "intake" ? -VALVE_DX : VALVE_DX);
              const lift =
                kind === "intake"
                  ? initial[cylinder].intake
                  : initial[cylinder].exhaust;
              return (
                <g key={`${cylinder}-${kind}`}>
                  <g
                    ref={register(`${kind}-spring-${cylinder}`)}
                    className="engine-spring"
                    transform={`translate(${vx} 171) scale(1 ${((21 - lift) / 21).toFixed(3)})`}
                  >
                    {[-3.5, -9.5, -15.5, -21].map((cy) => (
                      <ellipse key={cy} cy={cy} rx="9" ry="2.6" />
                    ))}
                  </g>
                  <g
                    ref={register(`${kind}-${cylinder}`)}
                    transform={`translate(0 ${lift.toFixed(2)})`}
                    className={`engine-valve engine-valve-${kind}`}
                  >
                    <path d={`M${vx - 3} 139H${vx + 3}V173H${vx - 3}Z`} />
                    <path
                      d={`M${vx - 13} 178L${vx - 5} 171H${vx + 5}L${vx + 13} 178Z`}
                    />
                    <path d={`M${vx - 10} 131H${vx + 10}V139H${vx - 10}Z`} />
                  </g>
                </g>
              );
            }),
          )}
        </g>

        <g className="engine-cams" ref={register("build-cams")}>
          <path className="engine-camshaft" d={`M52 ${CAM_Y}H567`} />
          {CYLINDERS.map((cylinder) =>
            (["intake", "exhaust"] as const).map((kind) => {
              const vx =
                CX[cylinder] + (kind === "intake" ? -VALVE_DX : VALVE_DX);
              const nose = kind === "intake" ? -97.5 : -622.5;
              return (
                <g
                  key={`${cylinder}-${kind}`}
                  ref={register(`${kind}-cam-${cylinder}`)}
                  transform={`translate(${vx} ${CAM_Y}) rotate(${(initial[cylinder].phase + nose) / 2})`}
                >
                  <path d="M-10 0A10 10 0 0 1 10 0L0 20Z" />
                  <circle r="4" className="engine-pin" />
                </g>
              );
            }),
          )}
        </g>

        <g className="engine-plugs" ref={register("build-plugs")}>
          {CYLINDERS.map((cylinder) => (
            <g key={cylinder}>
              <path
                d={`M${CX[cylinder] - 6} 131H${CX[cylinder] + 6}V152H${CX[cylinder] - 6}Z`}
              />
              <path
                className="engine-electrode"
                d={`M${CX[cylinder] - 3.5} 152H${CX[cylinder] + 3.5}V176H${CX[cylinder] - 3.5}Z`}
              />
            </g>
          ))}
        </g>

        <g className="engine-key" opacity={labelled ? 1 : 0}>
          {[
            [CAM_Y, "CAMSHAFT"],
            [DECK, "VALVE"],
            [240, "PISTON"],
            [300, "CONNECTING ROD"],
            [CRANK_Y, "CRANKSHAFT"],
          ].map(([y, label]) => (
            <g key={label}>
              <path d={`M583 ${y}H596`} />
              <circle cx="598" cy={y as number} r="2.5" />
              <text x="604" y={(y as number) + 3.5}>
                {label}
              </text>
            </g>
          ))}
        </g>
      </svg>

      <div className="study-controls engine-controls">
        <div className="study-angle">
          <label htmlFor={`${id}-cycle`}>
            <span>Scrub the four-stroke cycle</span>
            <output htmlFor={`${id}-cycle`} ref={readoutRef}>
              Intake · 0°
            </output>
          </label>
          <input
            id={`${id}-cycle`}
            ref={sliderRef}
            type="range"
            min="0"
            max="719"
            step="1"
            defaultValue="0"
            onChange={(event) => scrub(Number(event.target.value))}
          />
        </div>
        <div className="engine-buttons">
          <button
            type="button"
            className="engine-play"
            onClick={() => setRunning((was) => !was)}
          >
            {running ? "Pause" : "Run"}
          </button>
          <fieldset className="study-ratio">
            <legend>Speed</legend>
            {(Object.keys(SPEEDS) as (keyof typeof SPEEDS)[]).map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={speed === option}
                onClick={() => {
                  setSpeed(option);
                  setRunning(true);
                }}
              >
                {option === "slow"
                  ? "Slow"
                  : option === "steady"
                    ? "Steady"
                    : "Fast"}
              </button>
            ))}
          </fieldset>
          <button
            type="button"
            className="engine-play"
            aria-pressed={labelled}
            onClick={() => setLabelled((was) => !was)}
          >
            {labelled ? "Hide names" : "Name the parts"}
          </button>
        </div>
      </div>

      <figcaption>
        <strong>Four strokes, two turns of the crank.</strong>
        <p>
          The piston draws in air and fuel, squeezes it, is pushed down by the
          burn, then clears the gases out. Each cylinder does this once every
          two crankshaft turns, a third of a turn apart, which is why the engine
          pulls smoothly instead of in one lurch.
        </p>
        <span>
          A cut-away drawing of the principle. Proportions are simplified and
          the motion is slowed so the strokes stay readable.
        </span>
      </figcaption>
    </figure>
  );
}
