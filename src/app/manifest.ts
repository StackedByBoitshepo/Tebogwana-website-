import type { MetadataRoute } from "next";
import { school } from "@/lib/catalog";
import { defaultTheme } from "@/lib/theme";

// Gives Android the right icon and name when somebody saves the site to their
// home screen. There is no start_url on purpose: the icon then opens the page
// that was saved, so staff can keep the portal and parents the calendar.
export default function manifest(): MetadataRoute.Manifest {
  const icon = (name: string, size: number) => ({
    src: `/icons/${name}.png`,
    sizes: `${size}x${size}`,
    type: "image/png",
  });
  return {
    name: school.name,
    short_name: school.shortName,
    lang: "en-ZA",
    display: "browser",
    background_color: defaultTheme.navy,
    icons: [
      { ...icon("icon-192", 192), purpose: "any" },
      { ...icon("icon-512", 512), purpose: "any" },
      { ...icon("icon-maskable-512", 512), purpose: "maskable" },
    ],
  };
}
