import type { MetadataRoute } from "next";
import { pages } from "@/lib/catalog";
import { siteOrigin } from "@/lib/site-origin";
import { schoolStories } from "@/lib/school-research";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteOrigin();
  return [
    { url: base },
    ...pages.map((p) => ({ url: `${base}/${p.slug}` })),
    ...schoolStories.map((story) => ({
      url: `${base}/${story.id === "solar-powered-smart-ambulance" ? "projects" : "news"}/${story.id}`,
    })),
  ];
}
