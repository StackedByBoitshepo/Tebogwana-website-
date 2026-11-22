export const researchSources = {
  results: {
    title: "DBE · 2025 NSC School Performance Report, p. 53",
    url: "https://www.education.gov.za/Portals/0/Documents/Reports/2025%20SCHOOL%20PERFORMANCE%20REPORT.pdf?ver=2026-01-12-191404-360#page=55",
  },
  ambulance: {
    title: "Gauteng Department of Education · SOSFest2024",
    url: "https://www.youtube.com/watch?v=UkM6v6G9lMo",
  },
  admissions: {
    title: "SAnews · Gauteng placement update, 16 November 2026",
    url: "https://www.sanews.gov.za/node/85667",
  },
  sos: {
    title: "GDE · Schools of Specialisation assessments and contacts",
    url: "https://www.gdeadmissions.gov.za/sos/",
  },
  calendar2027: {
    title: "DBE · published 2027 public-school calendar",
    url: "https://www.education.gov.za/portals/0/documents/publications/2025/Published%202027%20School%20Calendar.pdf",
  },
  calendar2026: {
    title: "DBE · published 2026 public-school calendar",
    url: "https://www.education.gov.za/portals/0/documents/publications/2025/Published%202026%20School%20Calendar.pdf",
  },
  history: {
    title: "GDE · 2018 feeder-zone gazette, p. 45",
    url: "https://www.gdeadmissions.gov.za/policies-regulations/FeederZonePolicy.pdf",
  },
} as const;
export const matricResults = [
  { year: 2025, wrote: 235, achieved: 233, percentage: 99.1 },
  { year: 2024, wrote: 227, achieved: 216, percentage: 95.2 },
  { year: 2023, wrote: 157, achieved: 142, percentage: 90.4 },
] as const;
export const schoolTerms2027 = [
  {
    term: 1,
    start: "2027-01-13",
    end: "2027-03-19",
    label: "13 January – 19 March",
  },
  {
    term: 2,
    start: "2027-04-06",
    end: "2027-06-25",
    label: "6 April – 25 June",
  },
  {
    term: 3,
    start: "2027-07-20",
    end: "2027-09-22",
    label: "20 July – 22 September",
  },
  {
    term: 4,
    start: "2027-10-05",
    end: "2027-12-08",
    label: "5 October – 8 December",
  },
] as const;
export const admissionWindows = [
  {
    title: "Main 2027 application window",
    start: "2026-08-05",
    end: "2026-09-04",
    label: "5 August – 4 September 2026",
  },
  {
    title: "Incomplete applications",
    start: "2026-11-23",
    end: "2026-12-04",
    label: "23 November – 4 December 2026",
  },
  {
    title: "Late applications",
    start: "2026-12-17",
    end: "2027-01-31",
    label: "17 December 2026 – 31 January 2027",
  },
] as const;
export function dateWindowStatus(start: string, end: string, now = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return today < start
    ? "Upcoming"
    : today > end
      ? "Past window"
      : "Within published window";
}
export const schoolStories = [
  {
    id: "gauteng-2027-admissions",
    title: "2027 admissions: placement and application windows",
    category: "Provincial admissions",
    dateLabel: "16 November 2026",
    summary:
      "Gauteng’s placement phase is under way. Check the published windows for incomplete and late applications, and follow your status on the official portal.",
    paragraphs: [
      "The 2027 main application window ran from 5 August to 4 September 2026. Gauteng’s placement phase began on 15 October 2026.",
      "SAnews reported an incomplete-application window of 23 November–4 December 2026, followed by late applications from 17 December 2026 to 31 January 2027. These are provincial dates; they do not guarantee a place at Tebogwana. Confirm the applicable specialisation assessment process with the school.",
    ],
    sources: [researchSources.admissions, researchSources.sos],
  },
  {
    id: "2025-nsc-results",
    title: "2025 NSC: 99.1% achieved",
    category: "Matric results",
    dateLabel: "2025 examinations",
    summary:
      "The Department of Basic Education records 233 successful candidates out of 235 who wrote at Tebogwana in 2025.",
    paragraphs: [
      "The DBE’s 2025 School Performance Report lists Tebogwana Secondary School under Tshwane West, EMIS 700912064. It records 235 candidates who wrote, 233 who achieved, and a published achievement rate of 99.1%.",
      "The same report records 95.2% in 2024 and 90.4% in 2023. Each year represents a different examination cohort.",
    ],
    sources: [researchSources.results],
  },
  {
    id: "solar-powered-smart-ambulance",
    title: "A solar-powered smart ambulance",
    category: "Engineering showcase",
    dateLabel: "4 March 2024 · GDE feature",
    summary:
      "The Gauteng Department of Education featured Tebogwana’s solar-powered ambulance at SOSFest2024.",
    paragraphs: [
      "Tebogwana’s SOSFest2024 showcase connects engineering with a practical transport concept. In its official feature, the Gauteng Department of Education describes a solar-powered smart ambulance built using lightweight Chromadek.",
      "The feature also identifies a rear-view camera and a digital rear-view display. Watch the department’s 2024 presentation for the original school engineering showcase.",
    ],
    sources: [researchSources.ambulance],
  },
] as const;
export function researchedStories(slug: string, query = "") {
  const selected =
    slug === "projects"
      ? schoolStories.filter((s) => s.id === "solar-powered-smart-ambulance")
      : slug === "news"
        ? schoolStories
        : [];
  const q = query.trim().toLocaleLowerCase("en-ZA");
  return selected.filter(
    (s) =>
      !q ||
      [s.title, s.summary, s.category, ...s.paragraphs]
        .join(" ")
        .toLocaleLowerCase("en-ZA")
        .includes(q),
  );
}
export const learningResources = [
  {
    title: "Grade 12 past papers & marking guidelines",
    kind: "Exam preparation",
    description: "Find official NSC examination papers by year and subject.",
    url: "https://www.education.gov.za/Curriculum/NationalSeniorCertificate(NSC)Examinations/tabid/338/Default.aspx",
  },
  {
    title: "Mind the Gap study guides",
    kind: "Study guides",
    description:
      "DBE revision guides, including Mathematics, Physics and Chemistry.",
    url: "https://www.education.gov.za/Curriculum/LearningandTeachingSupportMaterials(LTSM)/MindtheGapStudyGuides.aspx",
  },
  {
    title: "Mathematics · Grade 12",
    kind: "PDF study guide",
    description: "The DBE’s Mind the Gap Mathematics guide.",
    url: "https://www.education.gov.za/Portals/0/Documents/Manuals/MTG%20Math%20Gr%2012%20Web.pdf",
  },
  {
    title: "Physical Sciences revision",
    kind: "Science support",
    description: "Official revision material for Physical Sciences.",
    url: "https://www.education.gov.za/secondchance/ScienceSubjects/PhysicalSciences.aspx",
  },
  {
    title: "Engineering Graphics and Design CAPS",
    kind: "Curriculum PDF",
    description: "The national Grades 10–12 curriculum document for EGD.",
    url: "https://www.education.gov.za/LinkClick.aspx?fileticket=pqcxCwUTO98%3D&mid=1558&portalid=0&tabid=570",
  },
  {
    title: "FET curriculum documents",
    kind: "Curriculum",
    description:
      "Official subject policy documents, including technical subjects.",
    url: "https://www.education.gov.za/Curriculum/CurriculumAssessmentPolicyStatements(CAPS)/CAPSFET.aspx",
  },
  {
    title: "2027 school calendar",
    kind: "Official calendar PDF",
    description:
      "Published term dates and holidays for South African public schools.",
    url: researchSources.calendar2027.url,
  },
  {
    title: "2026 school calendar",
    kind: "Official calendar PDF",
    description:
      "The current public-school calendar, including the December term end.",
    url: researchSources.calendar2026.url,
  },
  {
    title: "Gauteng admissions",
    kind: "Admissions portal",
    description: "Check application and placement information with GDE.",
    url: "https://www.gdeadmissions.gov.za/",
  },
  {
    title: "NSFAS application guidance",
    kind: "Study funding",
    description:
      "Official funding guidance and account support. Check the provider’s current dates and eligibility.",
    url: "https://www.nsfas.org.za/content/how-to-apply.html",
  },
] as const;
