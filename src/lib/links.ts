import { z } from "zod";
// People paste "www.nsfas.org.za" as often as the full address. Both work, and
// anything that is not a web address is refused.
export const webLink = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value, ctx) => {
    const typed = (value ?? "").trim();
    if (!typed) return null;
    const link = typed.replace(/^http:\/\//i, "https://");
    const full = /^[a-z][a-z0-9+.-]*:/i.test(link) ? link : `https://${link}`;
    try {
      const url = new URL(full);
      if (
        url.protocol === "https:" &&
        !url.username &&
        /\.[a-z]{2,}$/i.test(url.hostname) &&
        url.href.length <= 2000
      )
        return url.href;
    } catch {
      /* Falls through to the message below. */
    }
    ctx.addIssue({
      code: "custom",
      message: "That link does not look right. Copy it from the website again.",
    });
    return z.NEVER;
  });
export const linkHost = (link: string) => {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
};
