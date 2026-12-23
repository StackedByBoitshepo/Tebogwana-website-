import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { gearPath, meshed } from "../../src/lib/gear";
import boxes from "./screens.json";
import { LENGTH, PARTS, at } from "./script";

// The school's own typefaces, from the same files the website uses.
const waiting = delayRender("fonts", {
  timeoutInMilliseconds: 20000,
  retries: 4,
});
Promise.all(
  [
    ["Inter", "inter-latin-wght-normal", "normal"],
    ["Source Serif", "source-serif-4-latin-wght-normal", "normal"],
    ["Source Serif", "source-serif-4-latin-wght-italic", "italic"],
  ].map(async ([family, file, style]) => {
    const face = new FontFace(
      family,
      `url(${staticFile(`fonts/${file}.woff2`)})`,
      { weight: "100 900", style },
    );
    document.fonts.add(await face.load());
  }),
)
  .then(() => continueRender(waiting))
  .catch(cancelRender);

const BLUE = "#153dc4";
const YELLOW = "#ffd42a";
const LIGHT = "#f3f6fd";
const INK = "#182238";
const sans = "Inter, sans-serif";
const serif = "'Source Serif', serif";

const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const ease = (f, a, b, from = 0, to = 1, easing = out) =>
  interpolate(f, [a, b], [from, to], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/* ------------------------------------------------------------- Background */

// Each angle below is where the first gear has a tooth, so the next one meshes.
// Gears turn slowly all the time, and one tooth on at the start of each part.
const turning = (f) =>
  PARTS.reduce(
    (sum, part) => sum + ease(f, part.from - 6, part.from + 26, 0, 18, inOut),
    f * 0.12,
  );

const Works = ({ x, y, size, teeth, others, turn, color }) => (
  <svg
    style={{ position: "absolute", left: x, top: y, overflow: "visible" }}
    width={1}
    height={1}
  >
    <g transform={`scale(${size})`} fill={color} fillRule="evenodd">
      <path d={gearPath(teeth)} transform={`rotate(${turn})`} />
      {others.map(([count, degrees]) => {
        const place = meshed(teeth, count, degrees);
        return (
          <path
            key={degrees}
            d={gearPath(count)}
            transform={`translate(${place.x} ${place.y}) rotate(${place.turn - (turn * teeth) / count})`}
          />
        );
      })}
    </g>
  </svg>
);

const Ground = ({ color, gears }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: color }}>
      <Works
        x={150}
        y={1120}
        size={9}
        teeth={18}
        turn={turning(f)}
        others={[
          [10, -40],
          [8, -100],
        ]}
        color={gears}
      />
      <Works
        x={1870}
        y={-40}
        size={8}
        teeth={16}
        turn={-turning(f)}
        others={[
          [9, 157.5],
          [12, 90],
        ]}
        color={gears}
      />
    </AbsoluteFill>
  );
};

const grounds = [
  { from: 0, color: BLUE, gears: "rgba(255,255,255,.055)" },
  { from: at("home"), color: LIGHT, gears: "rgba(21,61,196,.045)" },
  { from: at("safe"), color: YELLOW, gears: "rgba(24,34,56,.055)" },
  { from: at("outro"), color: BLUE, gears: "rgba(255,255,255,.055)" },
];
const groundAt = (f) => grounds.filter((g) => f >= g.from).at(-1);

const Grounds = () => {
  const f = useCurrentFrame();
  return grounds.map((ground, i) => {
    const next = grounds[i + 1];
    if (f < ground.from - 1 || (next && f > next.from + 24)) return null;
    const edge = i
      ? ease(f, ground.from - 1, ground.from + 21, 0, 106, inOut)
      : 106;
    return (
      <React.Fragment key={ground.from}>
        {edge < 106 && (
          <AbsoluteFill
            style={{
              background: ground.color === YELLOW ? BLUE : YELLOW,
              clipPath: `inset(0 ${100 - edge}% 0 0)`,
            }}
          />
        )}
        <AbsoluteFill
          style={{ clipPath: `inset(0 ${Math.max(0, 106 - edge)}% 0 0)` }}
        >
          <Ground color={ground.color} gears={ground.gears} />
        </AbsoluteFill>
      </React.Fragment>
    );
  });
};

/* ------------------------------------------------------------------ Words */

const Words = ({ text, f, start, style }) => (
  <div style={style}>
    {text.split(" ").map((word, i) => (
      <span
        key={i}
        style={{
          display: "inline-block",
          overflow: "hidden",
          // Room for the tails of g and y, taken back so lines stay close.
          padding: "0.06em 0.05em 0.2em",
          margin: "-0.06em calc(0.22em - 0.05em) -0.2em -0.05em",
          verticalAlign: "bottom",
        }}
      >
        <span
          style={{
            display: "inline-block",
            transform: `translateY(${ease(f, start + i * 3, start + 22 + i * 3, 125, 0)}%)`,
          }}
        >
          {word}
        </span>
      </span>
    ))}
  </div>
);

const Caption = ({ part }) => {
  const f = useCurrentFrame() - part.from;
  const gone = ease(
    f,
    part.frames - 9,
    part.frames,
    0,
    1,
    Easing.in(Easing.cubic),
  );
  const { color } = groundAt(part.from);
  const dark = color === BLUE;
  return (
    <div
      style={{
        position: "absolute",
        left: 120,
        top: 0,
        bottom: 0,
        width: part.id === "home" ? 640 : 850,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        color: dark ? "white" : BLUE,
        opacity: 1 - gone,
        transform: `translateY(${gone * -26}px)`,
      }}
    >
      {part.step ? (
        <div
          style={{
            position: "relative",
            width: 168,
            height: 168,
            marginBottom: 34,
            transform: `scale(${ease(f, 2, 20, 0, 1, Easing.out(Easing.back(1.5)))})`,
          }}
        >
          <svg
            viewBox="-34 -34 68 68"
            width={168}
            height={168}
            style={{ position: "absolute", inset: 0 }}
          >
            <path
              d={gearPath(12)}
              fill={YELLOW}
              fillRule="evenodd"
              transform={`rotate(${ease(f, 0, 40, -90, 0) + f * 0.12})`}
            />
            <circle r={18} fill={YELLOW} />
          </svg>
          <span
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeItems: "center",
              font: `600 84px/1 ${serif}`,
              color: BLUE,
              paddingBottom: 6,
            }}
          >
            {part.step}
          </span>
        </div>
      ) : (
        <div
          style={{
            width: ease(f, 2, 24, 0, 110),
            height: 10,
            marginBottom: 40,
            background: color === YELLOW ? BLUE : YELLOW,
          }}
        />
      )}
      <Words
        text={part.title}
        f={f}
        start={6}
        style={{ font: `400 112px/1.04 ${serif}`, letterSpacing: "-0.025em" }}
      />
      <div
        style={{
          marginTop: 34,
          font: `400 45px/1.42 ${sans}`,
          letterSpacing: "-0.01em",
          color: dark ? "white" : INK,
          maxWidth: 780,
          opacity: ease(f, 20, 36),
          transform: `translateY(${ease(f, 20, 42, 22, 0)}px)`,
        }}
      >
        {part.line}
      </div>
      {part.note && (
        <div
          style={{
            marginTop: 40,
            paddingLeft: 26,
            borderLeft: `6px solid ${YELLOW}`,
            font: `400 34px/1.4 ${sans}`,
            maxWidth: 640,
            opacity: ease(f, 138, 152),
          }}
        >
          {part.note}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ Phone */

const W = 390;
const H = 640;
const BAR = 40;

const Lock = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#57637a"
    strokeWidth={2.6}
  >
    <rect x={4} y={11} width={16} height={10} rx={2} />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

const Shell = ({ scale, place, children, style }) => (
  <div
    style={{
      position: "absolute",
      width: W * scale,
      height: (H + BAR) * scale,
      padding: 15 * (scale / 1.7),
      boxSizing: "content-box",
      background: "#0c1430",
      borderRadius: 62 * (scale / 1.7),
      boxShadow: "0 40px 90px rgba(8,18,64,.34)",
      ...style,
    }}
  >
    <div
      style={{
        position: "relative",
        width: W * scale,
        height: (H + BAR) * scale,
        overflow: "hidden",
        borderRadius: 48 * (scale / 1.7),
        background: "white",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: W,
          height: H + BAR,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: BAR,
            left: 0,
            width: W,
            height: H,
            overflow: "hidden",
            background: "white",
          }}
        >
          {children}
        </div>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: BAR,
            background: "#e6ebf6",
            display: "grid",
            placeItems: "center",
          }}
        >
          <div
            style={{
              minWidth: 210,
              height: 25,
              padding: "0 14px",
              borderRadius: 13,
              background: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              font: `500 12.5px/1 ${sans}`,
              color: "#3c485f",
            }}
          >
            <Lock size={10} />
            {place}
          </div>
        </div>
      </div>
    </div>
  </div>
);

const picture = (name) => (
  <Img
    key={name}
    src={staticFile(`screens/${name}.png`)}
    style={{ position: "absolute", inset: 0, width: W, height: H }}
  />
);

// How a screen arrives. `next` is a new page, `down` the same page scrolled.
const arrive = {
  next: (p) => `translateX(${(1 - p) * 100}%)`,
  down: (p) => `translateY(${(1 - p) * 100}%)`,
};
const leave = {
  next: (p) => `translateX(${p * -28}%)`,
  down: (p) => `translateY(${p * -100}%)`,
};

function Screens({ list, f }) {
  const i = Math.max(
    0,
    list.findLastIndex((s) => f >= s.at),
  );
  const now = list[i];
  const before = list[i - 1];
  const p = now.how ? ease(f, now.at, now.at + 15, 0, 1, inOut) : 1;
  const name = (s) => {
    if (!s.typed) return s.name;
    const n = Math.floor(
      (Math.min(f, now === s ? f : now.at) - s.at) / s.every,
    );
    return `${s.name}-${String(Math.min(boxes[s.name].frames, Math.max(0, n))).padStart(2, "0")}`;
  };
  if (p >= 1 || !before) return picture(name(now));
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: leave[now.how]?.(p),
        }}
      >
        {picture(name(before))}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "white",
          transform: arrive[now.how]?.(p),
          opacity: now.how === "fade" ? p : 1,
        }}
      >
        {picture(name(now))}
      </div>
    </>
  );
}

const Tap = ({ f, at: hit, box, from = [70, 150] }) => {
  if (f < hit - 26 || f > hit + 20) return null;
  const [x, y] = [box[0] + box[2] / 2, box[1] + box[3] / 2];
  const move = ease(f, hit - 26, hit - 4, 1, 0, inOut);
  const ripple = ease(f, hit, hit + 18);
  return (
    <>
      {f >= hit && (
        <div
          style={{
            position: "absolute",
            left: x - 34 * ripple,
            top: y - 34 * ripple,
            width: 68 * ripple,
            height: 68 * ripple,
            borderRadius: "50%",
            border: `3px solid ${YELLOW}`,
            boxSizing: "border-box",
            opacity: 1 - ripple,
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          left: x + from[0] * move - 17,
          top: y + from[1] * move - 17,
          width: 34,
          height: 34,
          borderRadius: "50%",
          background: "rgba(255,212,42,.72)",
          border: "2.5px solid white",
          boxSizing: "border-box",
          boxShadow: "0 5px 16px rgba(8,18,64,.4)",
          transform: `scale(${f >= hit - 2 && f < hit + 4 ? 0.78 : 1})`,
          opacity: Math.min(
            ease(f, hit - 26, hit - 18),
            ease(f, hit + 8, hit + 18, 1, 0),
          ),
        }}
      />
    </>
  );
};

const Ring = ({ f, from, to, box, pad = 7 }) => {
  if (f < from || f > to) return null;
  const grow = ease(f, from, from + 14, 16, 0);
  return (
    <div
      style={{
        position: "absolute",
        left: box[0] - pad - grow,
        top: box[1] - pad - grow,
        width: box[2] + 2 * (pad + grow),
        height: box[3] + 2 * (pad + grow),
        boxSizing: "border-box",
        border: `4px solid ${YELLOW}`,
        opacity: Math.min(ease(f, from, from + 8), ease(f, to - 8, to, 1, 0)),
      }}
    />
  );
};

const Alert = ({ f, from, to }) => {
  if (f < from || f > to) return null;
  const y =
    ease(f, from, from + 16, -90, 0) +
    ease(f, to - 10, to, 0, -90, Easing.in(Easing.cubic));
  return (
    <div
      style={{
        position: "absolute",
        left: 10,
        right: 10,
        top: 10,
        padding: "12px 14px",
        borderRadius: 16,
        background: "white",
        boxShadow: "0 10px 34px rgba(8,18,64,.32)",
        display: "flex",
        gap: 12,
        alignItems: "center",
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: BLUE,
          display: "grid",
          placeItems: "center",
          flex: "none",
        }}
      >
        <Img src={staticFile("shield.svg")} style={{ height: 31 }} />
      </div>
      <div style={{ font: `400 13.5px/1.4 ${sans}`, color: INK }}>
        <b style={{ fontWeight: 650 }}>Tebogwana School Portal</b>
        <br />
        {boxes["code-email"].digits} is your Tebogwana sign-in code
      </div>
    </div>
  );
};

const Tag = ({ f, from, to, children }) => {
  if (f < from || f > to) return null;
  return (
    <div
      style={{
        position: "absolute",
        right: 1920 - 1140,
        top: 250,
        padding: "18px 26px",
        background: YELLOW,
        color: BLUE,
        font: `600 32px/1.2 ${sans}`,
        whiteSpace: "nowrap",
        clipPath: `inset(0 0 0 ${ease(f, from, from + 16, 100, 0)}%)`,
        opacity: ease(f, to - 8, to, 1, 0),
        boxShadow: "0 14px 34px rgba(8,18,64,.18)",
      }}
    >
      {children}
    </div>
  );
};

const t = {
  one: at("invitation"),
  two: at("address"),
  three: at("email"),
  four: at("code"),
  next: at("next"),
  staff: at("staffroom"),
  news: at("announcements"),
  library: at("library"),
  safe: at("safe"),
};
const TYPE = {
  address: t.two + 40,
  code: t.four + 40,
  message: t.staff + 40,
  title: t.news + 26,
  content: t.news + 64,
};

const screens = [
  { at: t.one, name: "invitation" },
  { at: t.one + 184, name: "address-00", how: "next" },
  { at: TYPE.address, name: "address", typed: true, every: 4 },
  { at: t.two + 186, name: "code-00", how: "next" },
  { at: t.three + 88, name: "code-email", how: "next" },
  { at: t.four, name: "code-00", how: "next" },
  { at: TYPE.code, name: "code", typed: true, every: 8 },
  { at: TYPE.code + 48, name: "code-06" },
  { at: t.four + 126, name: "home", how: "next" },
  { at: t.next, name: "site", how: "next" },
  { at: t.next + 100, name: "login", how: "next" },
];
const later = [
  { at: t.staff - 20, name: "staffroom-00" },
  { at: TYPE.message, name: "staffroom", typed: true, every: 3 },
  { at: t.staff + 148, name: "staffroom-posted", how: "down" },
  { at: t.news, name: "title-00", how: "next" },
  { at: TYPE.title, name: "title", typed: true, every: 2 },
  { at: TYPE.content, name: "content", typed: true, every: 2 },
  { at: t.news + 108, name: "announce-save", how: "down" },
  { at: t.news + 148, name: "announce-saved", how: "next" },
  { at: t.news + 206, name: "announce-live", how: "next" },
  { at: t.library, name: "library-filled", how: "next" },
  { at: t.library + 66, name: "library-button", how: "down" },
  { at: t.library + 116, name: "library-shared", how: "next" },
  { at: t.library + 180, name: "library-learner", how: "next" },
  { at: t.safe, name: "menu", how: "next" },
  { at: t.safe + 138, name: "login", how: "next" },
];
const taps = [
  { at: t.one + 172, box: boxes.invitation.button },
  { at: t.two + 172, box: boxes["address-00"].button },
  { at: t.three + 78, box: [40, 12, 310, 62], from: [40, 190] },
  { at: t.next + 90, box: boxes.site.portal, from: [-90, 170] },
  { at: t.staff + 136, box: boxes["staffroom-00"].button },
  { at: t.news + 138, box: boxes["announce-save"].button, from: [-60, -150] },
  {
    at: t.library + 106,
    box: boxes["library-button"].button,
    from: [60, -150],
  },
  { at: t.safe + 126, box: boxes.menu.out, from: [60, -170] },
];
const typing = [
  [TYPE.address, boxes.address.frames, 4],
  [TYPE.code, 6, 8],
  [TYPE.message, boxes.staffroom.frames, 3],
  [TYPE.title, boxes.title.frames, 2],
  [TYPE.content, boxes.content.frames, 2],
];
// Not a click for every letter: past about ten a second it is only a buzz.
const presses = typing.flatMap(([start, count, every]) =>
  Array.from({ length: count }, (_, i) => start + (i + 1) * every).filter(
    (_, i) => every > 2 || i % 2 === 0,
  ),
);

const places = [
  [0, "Email"],
  [t.one + 190, "Staff portal"],
  [t.three + 92, "Email"],
  [t.four + 6, "Staff portal"],
  [t.next, "School website"],
  [t.next + 106, "Staff portal"],
  [t.news + 212, "School website"],
  [t.library + 6, "Staff portal"],
];

const Phone = ({ from, to, list }) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const come = ease(f, from + 4, from + 34);
  const go = ease(f, to - 16, to, 0, 1, Easing.in(Easing.cubic));
  // Lean in when the thing to tap is small, or sits low on the page.
  const near =
    ease(f, t.next + 24, t.next + 50, 0, 1, inOut) -
    ease(f, t.next + 100, t.next + 122, 0, 1, inOut);
  const lift =
    ease(f, t.safe + 40, t.safe + 70, 0, 130, inOut) -
    ease(f, t.safe + 138, t.safe + 156, 0, 130, inOut);
  return (
    <Shell
      scale={1.7}
      place={places.filter(([n]) => f >= n).at(-1)[1]}
      style={{
        left: 1130,
        top: 74,
        transformOrigin: "100% 6%",
        transform: `translateY(${(1 - come) * 1050 + go * 1050 - lift + Math.sin(f / 40) * 4}px) translateX(${near * 48}px) scale(${1 + near * 0.24})`,
      }}
    >
      <Screens list={list} f={f} />
      <Ring
        f={f}
        from={t.three + 112}
        to={t.four}
        box={boxes["code-email"].code}
        pad={0}
      />
      <Ring
        f={f}
        from={t.next + 34}
        to={t.next + 88}
        box={[282, 1, 92, 28]}
        pad={0}
      />
      <Ring
        f={f}
        from={t.staff + 168}
        to={t.news}
        box={[14, 354, 362, 194]}
        pad={2}
      />
      <Ring
        f={f}
        from={t.news + 166}
        to={t.news + 206}
        box={boxes["announce-saved"].note}
        pad={2}
      />
      <Ring
        f={f}
        from={t.news + 226}
        to={t.library}
        box={[22, 239, 346, 196]}
        pad={0}
      />
      <Ring
        f={f}
        from={t.library + 134}
        to={t.library + 180}
        box={[14, 206, 362, 184]}
        pad={2}
      />
      <Ring
        f={f}
        from={t.library + 200}
        to={t.safe}
        box={[22, 206, 346, 204]}
        pad={0}
      />
      <Alert f={f} from={t.three + 22} to={t.three + 96} />
      {taps.map((tap) => (
        <Tap key={tap.at} f={f} {...tap} />
      ))}
    </Shell>
  );
};

/* ------------------------------------------------------- Phone or computer */

const Computer = () => {
  const start = at("home");
  const f = useCurrentFrame() - start;
  if (f < 0 || f > 180) return null;
  const go = ease(f, 164, 180, 0, 1, Easing.in(Easing.cubic));
  const size = 0.94;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translateY(${go * 1050}px)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 800,
          top: 170,
          width: 1180 * size,
          background: "white",
          border: "10px solid #0c1430",
          borderRadius: 20,
          overflow: "hidden",
          boxShadow: "0 40px 90px rgba(8,18,64,.26)",
          transform: `translateY(${ease(f, 6, 38, 980, 0)}px) scale(${ease(f, 30, 180, 1, 1.035, Easing.linear)})`,
        }}
      >
        <Img
          src={staticFile("screens/home-computer.png")}
          style={{ display: "block", width: "100%" }}
        />
      </div>
      <Shell
        scale={0.92}
        place="Staff portal"
        style={{
          left: 1490,
          top: 392,
          transform: `translateY(${ease(f, 20, 54, 760, 0)}px)`,
        }}
      >
        {picture("home")}
      </Shell>
    </div>
  );
};

/* ----------------------------------------------------------- Start and end */

const Cover = ({ part }) => {
  const f = useCurrentFrame() - part.from;
  const last = part.id === "outro";
  const gone = last
    ? 0
    : ease(f, part.frames - 12, part.frames, 0, 1, Easing.in(Easing.cubic));
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        textAlign: "center",
        opacity: 1 - gone,
        transform: `translateY(${gone * -40}px)`,
      }}
    >
      <Img
        src={staticFile("shield.svg")}
        style={{
          height: 330,
          marginBottom: 46,
          transform: `translateY(${ease(f, 6, 40, 70, 0)}px) scale(${ease(f, 6, 40, 0.86, 1)})`,
          opacity: ease(f, 6, 22),
        }}
      />
      <Words
        text={part.title}
        f={f}
        start={20}
        style={{
          font: `400 ${last ? 112 : 148}px/1.06 ${serif}`,
          letterSpacing: "-0.028em",
        }}
      />
      <div
        style={{
          marginTop: 34,
          font: `400 48px/1.4 ${sans}`,
          opacity: ease(f, 44, 62),
          transform: `translateY(${ease(f, 44, 66, 20, 0)}px)`,
        }}
      >
        {part.line}
      </div>
      <div
        style={{
          position: "absolute",
          top: 96,
          font: `700 30px/1 ${sans}`,
          letterSpacing: "0.12em",
          opacity: ease(f, 30, 50),
        }}
      >
        TEBOGWANA
        <span style={{ fontWeight: 400, letterSpacing: 0 }}>
          &ensp;Engineering School of Specialisation
        </span>
      </div>
    </AbsoluteFill>
  );
};

const Progress = () => {
  const f = useCurrentFrame();
  const { color } = groundAt(Math.max(0, f - 12));
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 12,
        background:
          color === BLUE ? "rgba(255,255,255,.16)" : "rgba(21,61,196,.14)",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${(f / (LENGTH - 1)) * 100}%`,
          background: color === YELLOW ? BLUE : YELLOW,
        }}
      />
    </div>
  );
};

const Sound = ({ from, name, volume }) => (
  <Sequence from={from} durationInFrames={50} layout="none">
    <Audio src={staticFile(`audio/${name}.wav`)} volume={volume} />
  </Sequence>
);

export const StaffPortal = () => {
  const f = useCurrentFrame();
  const examples = Math.min(
    ease(f, t.one + 40, t.one + 56),
    ease(f, t.three - 12, t.three, 1, 0),
  );
  return (
    <AbsoluteFill style={{ background: BLUE }}>
      <Grounds />
      {PARTS.filter((p) => f >= p.from && f < p.from + p.frames).map((part) =>
        ["intro", "outro"].includes(part.id) ? (
          <Cover key={part.id} part={part} />
        ) : (
          <Caption key={part.id} part={part} />
        ),
      )}
      <div
        style={{
          position: "absolute",
          left: 120,
          bottom: 62,
          font: `400 27px/1.3 ${sans}`,
          color: "white",
          opacity: examples,
        }}
      >
        The names, codes and messages here are examples.
      </div>
      <Phone from={t.one} to={at("home") + 4} list={screens} />
      <Computer />
      <Phone from={t.staff - 6} to={at("outro") + 4} list={later} />
      <Tag f={f} from={t.news + 222} to={t.library}>
        On the school website
      </Tag>
      <Tag f={f} from={t.library + 196} to={t.safe}>
        What a Grade 9 learner sees
      </Tag>
      <Progress />

      <Audio src={staticFile("audio/music.wav")} volume={0.6} />
      {PARTS.slice(1).map((p) => (
        <Sound key={p.id} from={p.from - 4} name="turn" volume={0.3} />
      ))}
      {taps.map((tap) => (
        <Sound key={tap.at} from={tap.at} name="tap" volume={0.6} />
      ))}
      {presses.map((n) => (
        <Sound key={n} from={n} name="key" volume={0.16} />
      ))}
      <Sound from={t.three + 24} name="ding" volume={0.6} />
      <Sound from={t.four + 132} name="done" volume={0.55} />
      <Sound from={t.news + 226} name="done" volume={0.4} />
    </AbsoluteFill>
  );
};
