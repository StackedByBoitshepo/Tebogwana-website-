import { createHmac } from "node:crypto";
import { after } from "next/server";
import { enquirySchema } from "@/lib/modules";
import { sameOrigin, apiError, HttpError } from "@/lib/access";
import { serviceClient } from "@/lib/supabase/server";
import { deliverNotifications } from "@/lib/notifications";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (Number(request.headers.get("content-length") || 0) > 12000)
      throw new HttpError(413, "Message is too large.");
    const value = enquirySchema.parse(await request.json());
    if (
      !process.env.TURNSTILE_SECRET_KEY ||
      !process.env.CONTACT_RATE_LIMIT_SECRET ||
      !process.env.ADMIN_NOTIFICATION_WEBHOOK_URL ||
      !process.env.ADMIN_NOTIFICATION_WEBHOOK_SECRET
    )
      throw new HttpError(
        503,
        "The school contact service is not connected yet. Please check back later.",
      );
    const verification = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: process.env.TURNSTILE_SECRET_KEY,
          response: value.token,
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
    const checked = await verification.json();
    const expectedHost = new URL(
      process.env.NEXT_PUBLIC_SITE_URL || request.url,
    ).hostname;
    if (
      !checked.success ||
      checked.hostname !== expectedHost ||
      checked.action !== "contact"
    )
      throw new HttpError(400, "Please complete the security check again.");
    // Use only the hosting proxy's trusted header. Do not accept an arbitrary client-supplied forwarding chain.
    const ip = process.env.VERCEL
      ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown"
      : "local";
    const hash = (v: string) =>
      createHmac("sha256", process.env.CONTACT_RATE_LIMIT_SECRET!)
        .update(v)
        .digest("hex");
    const db = serviceClient();
    const { data, error } = await db.rpc("submit_enquiry", {
      p_name: value.name,
      p_email: value.email,
      p_subject: value.subject,
      p_message: value.message,
      p_rate_key: hash(ip),
    });
    if (error) {
      if (error.message.includes("RATE_LIMIT"))
        throw new HttpError(
          429,
          "Too many enquiries. Please try again in an hour.",
        );
      throw error;
    }
    after(async () => {
      try {
        await deliverNotifications();
      } catch {
        console.error("Notification delivery pending in outbox");
      }
    });
    return Response.json({ ok: true, reference: data });
  } catch (e) {
    return apiError(e);
  }
}
