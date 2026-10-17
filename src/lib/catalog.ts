export const school = {
  name: "Tebogwana Engineering School of Specialisation",
  shortName: "Tebogwana",
  motto: "Embracing our tomorrow",
};
export const pages = [
  {
    slug: "about",
    title: "About our school",
    group: "Our school",
    intro:
      "A school identity rooted in education, engineering and the possibilities of tomorrow.",
  },
  {
    slug: "history",
    title: "Our history",
    group: "Our school",
    intro: "The story of Tebogwana, preserved for the next generation.",
  },
  {
    slug: "vision-and-mission",
    title: "Vision & mission",
    group: "Our school",
    intro: "Embracing our tomorrow.",
  },
  {
    slug: "leadership",
    title: "School leadership",
    group: "Our school",
    intro: "Meet the people entrusted with guiding our school.",
  },
  {
    slug: "departments",
    title: "Academic departments",
    group: "Learning",
    intro:
      "Explore the disciplines that connect knowledge with practical understanding.",
    collection: "departments",
  },
  {
    slug: "curriculum",
    title: "Our curriculum",
    group: "Learning",
    intro: "Information for learners and families about teaching and learning.",
  },
  {
    slug: "engineering",
    title: "Engineering specialisation",
    group: "Learning",
    intro: "Where curiosity meets the discipline of engineering.",
  },
  {
    slug: "projects",
    title: "Ideas into action",
    group: "Innovation",
    intro:
      "Explore approved engineering projects and the thinking behind them.",
    collection: "school_projects",
  },
  {
    slug: "innovation",
    title: "Science & innovation",
    group: "Innovation",
    intro:
      "A space for scientific thinking, creative exploration and new possibilities.",
  },
  {
    slug: "news",
    title: "News & announcements",
    group: "School life",
    intro: "The latest published updates from our school.",
    collection: "announcements",
  },
  {
    slug: "events",
    title: "School calendar",
    group: "School life",
    intro: "Keep up with published school activities and important dates.",
    collection: "events",
  },
  {
    slug: "gallery",
    title: "Life at Tebogwana",
    group: "School life",
    intro: "Approved moments from our school community.",
    collection: "gallery_items",
  },
  {
    slug: "admissions",
    title: "Your next chapter",
    group: "Admissions",
    intro:
      "Find school-approved admissions guidance and application documents.",
  },
  {
    slug: "policies",
    title: "School policies",
    group: "Information",
    intro: "Published policies and guidance for our school community.",
    collection: "documents",
  },
  {
    slug: "educators",
    title: "Our educators",
    group: "Our school",
    intro: "Meet our educators through their approved public profiles.",
    collection: "educators",
  },
  {
    slug: "achievements",
    title: "School achievements",
    group: "School life",
    intro: "Celebrating verified achievements, published by the school.",
  },
  {
    slug: "resources",
    title: "Resources & downloads",
    group: "Information",
    intro: "School documents, forms and resources in one place.",
    collection: "documents",
  },
  {
    slug: "contact",
    title: "Let’s connect",
    group: "Contact",
    intro: "Get in touch with the school administration.",
  },
  {
    slug: "privacy",
    title: "Privacy notice",
    group: "Information",
    intro: "How this platform is designed to handle your personal information.",
  },
] as const;
export const categories = [
  "Mechanical Engineering",
  "Electrical Engineering",
  "Robotics",
  "Artificial Intelligence",
  "Renewable Energy",
  "Science and Technology",
];
export const navigation = [
  {
    label: "Our school",
    href: "/about",
    items: [
      "about",
      "history",
      "vision-and-mission",
      "leadership",
      "educators",
    ],
  },
  {
    label: "Academics",
    href: "/departments",
    items: ["departments", "curriculum", "engineering"],
  },
  { label: "Innovation", href: "/projects", items: ["projects", "innovation"] },
  {
    label: "School life",
    href: "/news",
    items: ["news", "events", "gallery", "achievements"],
  },
  {
    label: "Admissions",
    href: "/admissions",
    items: ["admissions", "policies", "resources"],
  },
];
export function dateZA(value: string, time = false) {
  return new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(value));
}
