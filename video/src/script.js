// The words on screen and how long each part lasts, in frames (30 a second).
// Every part starts on a beat of the music, so keep lengths a multiple of 30.
// The transcript on the website says the same things: src/lib/portal-guide.ts.
const parts = [
  {
    id: "intro",
    frames: 150,
    title: "The staff portal",
    line: "How to get in, and what it does",
  },
  {
    id: "invitation",
    frames: 210,
    step: 1,
    title: "Open your invitation",
    line: "The school invites you by email. Tap Open your account.",
  },
  {
    id: "address",
    frames: 240,
    step: 2,
    title: "Enter your email",
    line: "Use the address the school invited, then tap Email me a code.",
  },
  {
    id: "email",
    frames: 210,
    step: 3,
    title: "Check your email",
    line: "A six-digit code arrives. It works once, for 15 minutes.",
  },
  {
    id: "code",
    frames: 240,
    step: 4,
    title: "Enter the code",
    line: "You are in. There is no password to remember.",
    note: "Administrators also confirm with an authenticator app.",
  },
  {
    id: "next",
    frames: 180,
    title: "Next time",
    line: "Start on the school website and tap School portal.",
  },
  {
    id: "home",
    frames: 180,
    title: "Your home page",
    line: "Start anything from here, on a phone or a computer.",
  },
  {
    id: "staffroom",
    frames: 240,
    title: "Staffroom",
    line: "Talk to all staff. Learners and parents cannot see it.",
  },
  {
    id: "announcements",
    frames: 300,
    title: "Announcements",
    line: "Write one here. An administrator checks it before it goes on the website.",
  },
  {
    id: "library",
    frames: 270,
    title: "Learning library",
    line: "Share notes and past papers. Learners see only the work for their grade.",
  },
  {
    id: "safe",
    frames: 210,
    title: "Stay safe",
    line: "Never share your code. Sign out on a shared phone or computer.",
  },
  {
    id: "outro",
    frames: 180,
    title: "Sign in and have a look around.",
    line: "Need help? Ask the school office.",
  },
];

let from = 0;
export const PARTS = parts.map((part) => {
  const placed = { ...part, from };
  from += part.frames;
  return placed;
});
export const LENGTH = from;
export const at = (id) => PARTS.find((part) => part.id === id).from;
