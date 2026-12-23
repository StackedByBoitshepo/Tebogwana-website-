import { z } from "zod";
import { sameOrigin, HttpError } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
import { inviteConnected, inviteCall } from "@/lib/invite-service";
import { homeFor } from "@/lib/portal-home";
import { serverClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), email }),
  z.object({
    action: z.literal("redeem"),
    email,
    // The email groups the digits as "123 456", so a pasted code may carry a
    // space. Strip to digits first, or a correct code is refused as wrong.
    code: z
      .string()
      .max(40)
      .transform((value) => value.replace(/\D/g, ""))
      .pipe(z.string().regex(/^\d{6}$/)),
  }),
]);

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (!inviteConnected())
      throw new HttpError(503, "Email sign-in is not available yet.");
    const value = schema.parse(await boundedJson(request, 4000));

    if (value.action === "request") {
      // The school asked for a plain answer when an address is not on its
      // list. The service limits how often it gives one to the same place, so
      // the page cannot be used to find out who works here. Only the header
      // the host sets itself is trusted to say where a request came from.
      const source = process.env.VERCEL
        ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
        : "local";
      const sent = await inviteCall("request", {
        email: value.email,
        source: source || "unknown",
      });
      if (!sent.ok)
        throw new HttpError(
          503,
          "We could not send a code just now. Please try again in a minute.",
        );
      return Response.json(
        { unlisted: sent.data?.unlisted === true },
        { status: 202, headers: privateHeaders },
      );
    }

    const result = await inviteCall("redeem", {
      email: value.email,
      code: value.code,
    });
    if (!result.ok || !result.data?.token)
      throw new HttpError(
        400,
        result.error || "That code is not right or has expired.",
      );
    // Exchanged here rather than in the browser, so the token is never in a
    // page, a link or the history, and the session cookies are set directly.
    const db = await serverClient();
    const { error } = await db.auth.verifyOtp({
      token_hash: result.data.token,
      type: "magiclink",
    });
    if (error)
      throw new HttpError(
        503,
        "Your code was right, but we could not sign you in. Please send a new code and try again.",
      );
    return Response.json(
      { next: homeFor(result.data.role) },
      { headers: privateHeaders },
    );
  } catch (error) {
    return privateError(error);
  }
}
