export const school = {
  name: "Tebogwana Engineering School of Specialisation",
  shortName: "Tebogwana",
  motto: "Embracing our tomorrow",
};
export const pages = [
  {
    slug: "careers-in-engineering",
    title: "Careers in Engineering",
    group: "After matric",
    intro:
      "Explore engineering pathways, university programmes and funding resources.",
  },
  {
    slug: "opportunities",
    title: "Bursaries & applications",
    group: "After matric",
    intro:
      "NSFAS, bursaries, university applications, learnerships and internships, in one place.",
    collection: "opportunities",
  },
  {
    slug: "fees-and-uniform",
    title: "Fees & uniform",
    group: "Information",
    intro: "School-approved fee schedules, uniform guidance and suppliers.",
  },
  {
    slug: "lost-property",
    title: "Lost property",
    group: "School life",
    intro: "Published lost-property notices and collection arrangements.",
  },
  {
    slug: "about",
    title: "About our school",
    group: "Our school",
    intro: "Get to know Tebogwana Engineering School of Specialisation.",
  },
  {
    slug: "history",
    title: "Our history",
    group: "Our school",
    intro: "The history and development of our school.",
  },
  {
    slug: "vision-and-mission",
    title: "Vision & mission",
    group: "Our school",
    intro:
      "Innovating Today, Empowering Tomorrow. Our motto, mission and vision.",
  },
  {
    slug: "leadership",
    title: "School leadership",
    group: "Our school",
    intro: "Meet the people entrusted with guiding our school.",
  },
  {
    slug: "departments",
    title: "Subjects & learning",
    group: "Learning",
    intro:
      "Subject and learning information from our engineering-focused school.",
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
    intro: "Explore the engineering focus behind our school's name.",
  },
  {
    slug: "projects",
    title: "Engineering projects",
    group: "Innovation",
    intro: "Projects and their development, shared by the school.",
    collection: "school_projects",
  },
  {
    slug: "innovation",
    title: "Science & innovation",
    group: "Innovation",
    intro: "Science and innovation at Tebogwana.",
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
    title: "School gallery",
    group: "School life",
    intro: "Photographs and moments shared by our school community.",
    collection: "gallery_items",
  },
  {
    slug: "admissions",
    title: "Admissions",
    group: "Admissions",
    intro: "Admissions guidance and application information for families.",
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
    intro: "Meet our educators and find information about their subjects.",
    collection: "educators",
  },
  {
    slug: "achievements",
    title: "School achievements",
    group: "School life",
    intro: "Achievements and milestones from our school community.",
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
    title: "Contact the school",
    group: "Contact",
    intro: "Get in touch with the school administration.",
  },
  {
    slug: "privacy",
    title: "Privacy notice",
    group: "Legal",
    intro: "What we collect, why, who can see it and what you can ask for.",
  },
  {
    slug: "cookies",
    title: "Cookie policy",
    group: "Legal",
    intro: "The few things this website keeps in your browser.",
  },
  {
    slug: "terms",
    title: "Terms of use",
    group: "Legal",
    intro: "The rules for using this website and the school portal.",
  },
  {
    slug: "access-to-information",
    title: "Access to information",
    group: "Legal",
    intro: "How to ask the school for a record it holds.",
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
    items: ["news", "events", "gallery", "achievements", "lost-property"],
  },
  {
    label: "After matric",
    href: "/opportunities",
    items: ["opportunities", "careers-in-engineering"],
  },
  {
    label: "Admissions",
    href: "/admissions",
    items: ["admissions", "policies", "resources", "fees-and-uniform"],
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
