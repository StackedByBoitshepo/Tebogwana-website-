// Bursaries, applications and programmes for learners leaving school.
export const opportunityKinds = [
  "NSFAS",
  "Bursary",
  "Scholarship",
  "University application",
  "College application",
  "Learnership",
  "Internship",
  "Apprenticeship",
  "Other",
] as const;
export const audiences = [
  "Everyone",
  "Matric candidates",
  "Grade 10 to 12 learners",
  "Out of school",
] as const;

export const todayZA = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
  }).format(now);
const longDate = (day: string) =>
  new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${day}T12:00:00+02:00`));

// One plain sentence about the dates, and how urgent it is.
export function deadline(
  record: { opens_on?: string | null; closes_on?: string | null },
  today = todayZA(),
): { state: "soon" | "open" | "waiting" | "closed"; text: string } {
  const { opens_on: opens, closes_on: closes } = record;
  if (closes && closes < today)
    return { state: "closed", text: `Closed on ${longDate(closes)}` };
  if (opens && opens > today)
    return { state: "waiting", text: `Opens on ${longDate(opens)}` };
  if (!closes)
    return { state: "open", text: "Check the closing date on their website" };
  const days = Math.round((Date.parse(closes) - Date.parse(today)) / 864e5);
  if (days === 0) return { state: "soon", text: "Closes today" };
  if (days <= 14)
    return {
      state: "soon",
      text: `Closes in ${days} ${days === 1 ? "day" : "days"}, on ${longDate(closes)}`,
    };
  return { state: "open", text: `Closes on ${longDate(closes)}` };
}

// Official websites only, each opened and checked on 23 December 2026. No
// closing dates here: they change every year, and a wrong one costs somebody
// their place.
export const officialLinks = [
  {
    title: "NSFAS funding",
    note: "Government funding for public universities and TVET colleges. Applying is free.",
    links: [
      { label: "Apply on myNSFAS", href: "https://my.nsfas.org.za/" },
      { label: "NSFAS website", href: "https://www.nsfas.org.za/" },
    ],
  },
  {
    title: "Universities",
    note: "Each university has its own form and its own closing date.",
    links: [
      {
        label: "Wits University",
        href: "https://www.wits.ac.za/undergraduate/apply-to-wits/",
      },
      { label: "University of Pretoria", href: "https://www.up.ac.za/" },
      { label: "University of Johannesburg", href: "https://www.uj.ac.za/" },
      {
        label: "Tshwane University of Technology",
        href: "https://www.tut.ac.za/",
      },
      {
        label: "Sefako Makgatho Health Sciences University",
        href: "https://www.smu.ac.za/",
      },
      { label: "Unisa", href: "https://www.unisa.ac.za/" },
      {
        label: "KwaZulu-Natal applications (CAO)",
        href: "https://www.cao.ac.za/",
      },
    ],
  },
  {
    title: "Bursaries and careers",
    note: "Government pages that list real bursaries and explain careers.",
    links: [
      {
        label: "Funza Lushaka teaching bursary",
        href: "https://www.funzalushaka.doe.gov.za/",
      },
      {
        label: "National Career Advice Portal",
        href: "https://ncap.careerhelp.org.za/",
      },
      {
        label: "Department of Higher Education and Training",
        href: "https://www.dhet.gov.za/",
      },
    ],
  },
  {
    title: "Learnerships, internships and first jobs",
    note: "Employers choose the candidates. Registering costs nothing.",
    links: [
      { label: "SA Youth", href: "https://sayouth.mobi/" },
      {
        label: "merSETA, for engineering trades",
        href: "https://www.merseta.org.za/",
      },
      {
        label: "Employment Services of South Africa",
        href: "https://essa.labour.gov.za/",
      },
    ],
  },
];
