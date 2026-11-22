import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-origin";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/portal",
        "/register",
        "/speak-up",
        "/login",
        "/auth",
        "/api",
      ],
    },
    ...(!siteOrigin().includes("localhost")
      ? { sitemap: `${siteOrigin()}/sitemap.xml` }
      : {}),
  };
}
