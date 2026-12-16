// Transcribed from the school's "Current Subject Stream" poster, supplied by the school.
export type StreamOption = {
  id: "option-1" | "option-2";
  name: string;
  title: string;
  subjects: readonly string[];
  summary: string;
};
export type StreamTechnology = {
  id: "mechanical" | "civil" | "electrical";
  name: string;
  summary: string;
};

export const streamName = "Stream 1";

// Subjects 1–4 are taken by every learner in the stream.
export const coreSubjects = [
  "Setswana Home Language",
  "English First Additional Language",
  "Life Orientation",
  "Engineering Graphics and Design (EGD)",
] as const;

// Subjects 5 and 6: one option, not both.
export const streamOptions: readonly StreamOption[] = [
  {
    id: "option-1",
    name: "Option 1",
    title: "Mathematics and Physical Sciences",
    subjects: ["Mathematics", "Physical Sciences"],
    summary:
      "The pure mathematics and science pairing, taken by learners aiming at university engineering and science degrees.",
  },
  {
    id: "option-2",
    name: "Option 2",
    title: "Technical Mathematics and Technical Sciences",
    subjects: ["Technical Mathematics", "Technical Science"],
    summary:
      "The technical pairing, which teaches the same mathematics and science ideas through workshop and trade applications.",
  },
];

// Subject 7: one technology subject, chosen with either option above.
export const streamTechnologies: readonly StreamTechnology[] = [
  {
    id: "mechanical",
    name: "Mechanical Technology",
    summary:
      "Machines, materials, forces and motion, from fitting and turning to engines and power transmission.",
  },
  {
    id: "civil",
    name: "Civil Technology",
    summary:
      "Built structures and services: construction, materials, plumbing and drawing for buildings.",
  },
  {
    id: "electrical",
    name: "Electrical Technology",
    summary:
      "Circuits, machines and electronics: wiring, measurement, control and electrical installations.",
  },
];

export const totalSubjects = coreSubjects.length + 3;
