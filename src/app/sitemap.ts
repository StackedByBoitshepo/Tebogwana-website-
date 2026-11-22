import type { MetadataRoute } from "next";
import { pages } from "@/lib/catalog";
import { siteOrigin } from "@/lib/site-origin";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteOrigin();
  return [{ url: base }, ...pages.map((p) => ({ url: `${base}/${p.slug}` }))];
}
