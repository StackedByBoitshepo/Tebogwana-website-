// The transcript of the staff portal video. `says` is also the script to read
// aloud if a voice is ever recorded: each part fits the time it is given.
// The pictures are made in the video folder; tests keep the two in step.
export type GuidePart = {
  /** Seconds from the start. */
  at: number;
  title: string;
  says: string;
  shows: string;
};

export const guide = {
  src: "/videos/staff-portal.mp4",
  poster: "/videos/staff-portal.jpg",
  seconds: 87,
};

export const guideParts: GuidePart[] = [
  {
    at: 0,
    title: "The staff portal",
    says: "Here is how to get into the Tebogwana staff portal, and what it does.",
    shows: "The school shield on blue, with gears turning slowly behind it.",
  },
  {
    at: 5,
    title: "1. Open your invitation",
    says: "The school invites you by email. Open the email and tap Open your account.",
    shows:
      "The invitation email on a phone. The Open your account button is tapped.",
  },
  {
    at: 12,
    title: "2. Enter your email",
    says: "Type the email address the school invited, then tap Email me a code.",
    shows:
      "The Accept your invitation page. An example address is typed into the Email address box.",
  },
  {
    at: 20,
    title: "3. Check your email",
    says: "A six-digit code arrives by email. It works once, for 15 minutes.",
    shows:
      "A message drops down from the top of the phone. It opens to an email with the code in a large blue box.",
  },
  {
    at: 27,
    title: "4. Enter the code",
    says: "Enter the code and you are in. There is no password to remember. Administrators also confirm with an authenticator app.",
    shows:
      "The code is typed into the Six-digit code box. The portal opens by itself after the last digit.",
  },
  {
    at: 35,
    title: "Next time",
    says: "Next time, start on the school website and tap School portal.",
    shows:
      "The school website on a phone. School portal is a link at the top right of every page.",
  },
  {
    at: 41,
    title: "Your home page",
    says: "This is your home page. Start anything from here, on a phone or a computer.",
    shows:
      "The home page on a computer and a phone, with three choices: Message the staff, Write an announcement and Share learning material.",
  },
  {
    at: 47,
    title: "Staffroom",
    says: "The Staffroom is for talking to all staff. Learners and parents cannot see it.",
    shows:
      "A message is typed and posted. It appears below the pinned message.",
  },
  {
    at: 55,
    title: "Announcements",
    says: "In Announcements, write your news and save it. An administrator checks it before it goes on the website.",
    shows:
      "A title and a message are typed and saved as a draft. Then the same announcement is shown on the school website.",
  },
  {
    at: 65,
    title: "Learning library",
    says: "In the Learning library, share notes and past papers as PDF files. Learners see only the work for their grade.",
    shows:
      "Grade 9 notes are shared with a title, subject, term and file. Then a Grade 9 learner sees them in their own library.",
  },
  {
    at: 74,
    title: "Stay safe",
    says: "Never share your code, and sign out on a shared phone or computer.",
    shows: "The menu is open. Sign out is the last choice, and it is tapped.",
  },
  {
    at: 81,
    title: "Have a look around",
    says: "Sign in and have a look around. If you need help, ask the school office.",
    shows: "The school shield on blue again.",
  },
];

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
