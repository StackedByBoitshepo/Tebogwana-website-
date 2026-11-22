import { sanitiseEvidence } from "@/lib/evidence-image";
import { sameOrigin, HttpError } from "@/lib/access";
import { configured, serviceClient } from "@/lib/supabase/server";
import { reportSchema, referenceSchema } from "@/lib/community";
import {
  hashCode,
  secretCode,
  boundedForm,
  boundedJson,
  privateHeaders,
} from "@/lib/community-server";
export const runtime = "nodejs";
function ready() {
  if (
    !configured() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SPEAK_UP_ENABLED !== "true"
  )
    throw new HttpError(
      503,
      "Online reporting is not open yet. Tell a trusted adult or use the help numbers on this page.",
    );
}
// No identity/session lookup, network identifier, logging, email, tracker or query token.
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    ready();
    const form = await boundedForm(request, 3 * 1024 * 1024);
    const { photo, ...fields } = Object.fromEntries(form);
    const value = reportSchema.parse(fields);
    let evidence: string | null = null;
    if (photo instanceof File && photo.size) {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(photo.type) ||
        photo.size > 2 * 1024 * 1024
      )
        throw new HttpError(400, "Choose a JPG, PNG or WebP image under 2 MB.");
      // Decode and re-encode: strip EXIF, location, filenames and other metadata.
      const image = await sanitiseEvidence(
        Buffer.from(await photo.arrayBuffer()),
      );
      if (image.length > 1024 * 1024)
        throw new HttpError(400, "Please use a smaller image.");
      evidence = image.toString("base64");
    }
    const reference = secretCode();
    const { error } = await serviceClient().rpc("submit_safety_report", {
      p_hash: hashCode(reference),
      p_type: value.incident_type,
      p_location: value.location,
      p_happened: value.happened,
      p_involved: value.involved,
      p_description: value.description,
      p_evidence: evidence,
    });
    if (error)
      throw new HttpError(
        503,
        "The report was not saved. Please try again later or speak to a trusted adult.",
      );
    return Response.json(
      { reference },
      { status: 201, headers: privateHeaders },
    );
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof HttpError
            ? e.message
            : "Check the form and image. Your report was not saved.",
      },
      {
        status: e instanceof HttpError ? e.status : 400,
        headers: privateHeaders,
      },
    );
  }
}
export async function PUT(request: Request) {
  try {
    sameOrigin(request);
    ready();
    const body = await boundedJson(request, 200);
    const reference = referenceSchema.parse(body.reference);
    const { data, error } = await serviceClient().rpc("check_safety_reply", {
      p_hash: hashCode(reference),
    });
    if (error) throw new HttpError(503, "Replies are temporarily unavailable.");
    if (!data)
      throw new HttpError(
        404,
        "No report found with that code. Check the complete code.",
      );
    return Response.json(data, { headers: privateHeaders });
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof HttpError
            ? e.message
            : "Enter your complete reference code.",
      },
      {
        status: e instanceof HttpError ? e.status : 400,
        headers: privateHeaders,
      },
    );
  }
}
