import { sameOrigin, HttpError } from "@/lib/access";
import { configured, serviceClient } from "@/lib/supabase/server";
import { requestAccessSchema } from "@/lib/community";
import {
  boundedJson,
  hashCode,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    if (!configured() || !process.env.SUPABASE_SERVICE_ROLE_KEY)
      throw new HttpError(
        503,
        "Account requests are not connected yet. Ask the school office for help.",
      );
    const value = requestAccessSchema.parse(await boundedJson(request, 2000));
    const { error } = await serviceClient().rpc("request_school_access", {
      p_hash: hashCode(value.code),
      p_email: value.email.toLowerCase(),
    });
    if (error)
      throw new HttpError(
        400,
        "The request could not be accepted. Check your code with the school office, or ask whether you already have a request.",
      );
    return Response.json(
      {
        message:
          "Your request is awaiting school approval. If approved, an invitation will be sent to this email. You cannot access materials until approval and email verification are complete.",
      },
      { status: 201, headers: privateHeaders },
    );
  } catch (e) {
    return privateError(e);
  }
}
