import { z } from "zod";
import { sameOrigin, HttpError, apiError } from "@/lib/access";
import { boundedJson, privateHeaders } from "@/lib/community-server";
import { inviteConnected, inviteCall } from "@/lib/invite-service";

export const runtime = "nodejs";

const email = z.string().trim().toLowerCase().email().max(254);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), email }),
  z.object({
    action: z.literal("redeem"),
    email,
    // The email groups the digits as "123 456" so they can be read aloud, so a
    // pasted code arrives with a space. Strip to digits before checking the
    // shape, or a correct code is turned away as a wrong one.
    code: z
      .string()
      .transform((value) => value.replace(/\D/g, ""))
      .pipe(z.string().regex(/^\d{6}$/)),
    // Only used when the address has no account yet; the function ignores it
    // for anyone who already signs in to Braintiq.
    password: z.string().max(128).optional().default(""),
  }),
]);

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (!inviteConnected())
      throw new HttpError(503, "Staff invitations are not available yet.");
    const value = schema.parse(await boundedJson(request, 4000));

    if (value.action === "request") {
      // The reply is identical whether or not the address is invited.
      await inviteCall("request", { email: value.email });
      return Response.json(
        { sent: true },
        { status: 202, headers: privateHeaders },
      );
    }

    const result = await inviteCall("redeem", {
      email: value.email,
      code: value.code,
      password: value.password,
    });
    if (!result.ok || !result.data)
      throw new HttpError(400, result.error || "That code is not correct.");
    return Response.json(result.data, { status: 200, headers: privateHeaders });
  } catch (error) {
    return apiError(error);
  }
}
