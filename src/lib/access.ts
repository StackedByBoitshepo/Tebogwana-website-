import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { serverClient, configured } from "./supabase/server";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    // Lets a form tell this refusal apart from the others.
    public code?: string,
  ) {
    super(message);
  }
}
async function resolveAccess() {
  if (!configured())
    throw new HttpError(503, "The staff service has not been connected.");
  const db = await serverClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) throw new HttpError(401, "Please sign in.");
  const { data: role, error: roleError } = await db.rpc("my_role");
  if (roleError || !role)
    throw new HttpError(
      403,
      "This account does not have active platform access.",
    );
  const { data: assurance, error: assuranceError } =
    await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assuranceError) throw new HttpError(401, "Session verification failed.");
  if (
    ["super_admin", "school_admin"].includes(role) &&
    assurance?.currentLevel !== "aal2"
  )
    throw new HttpError(428, "Complete two-factor authentication.");
  return {
    db,
    user,
    role: role as
      "super_admin" | "school_admin" | "educator" | "learner" | "parent",
  };
}
export const accountAccess = cache(resolveAccess);
export const access = cache(async () => {
  const session = await accountAccess();
  if (!["super_admin", "school_admin", "educator"].includes(session.role))
    throw new HttpError(403, "Staff access is required.");
  return {
    ...session,
    role: session.role as "super_admin" | "school_admin" | "educator",
  };
});
export async function portalAccess() {
  try {
    return await accountAccess();
  } catch (e) {
    if (e instanceof HttpError && e.status === 428) redirect("/auth/mfa");
    if (e instanceof HttpError && e.status === 401) redirect("/login");
    if (e instanceof HttpError && e.status === 403) redirect("/auth/denied");
    throw e;
  }
}
export async function pageAccess() {
  try {
    return await access();
  } catch (e) {
    if (e instanceof HttpError && e.status === 428) redirect("/auth/mfa");
    if (e instanceof HttpError && e.status === 403) redirect("/auth/denied");
    if (e instanceof HttpError && e.status === 401) redirect("/login");
    throw e;
  }
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  // A page on another site cannot set this header, so what guards against a
  // forged request is that the origin matches the host the request arrived
  // at. Pinning to one configured address instead would turn every address
  // the site is reachable on, each preview deployment included, into a
  // refusal. The configured address is accepted as well, for a proxy that
  // rewrites the host on the way through.
  const allowed = new Set([new URL(request.url).origin]);
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) allowed.add(new URL(configured).origin);
  if (!origin || !allowed.has(origin))
    throw new HttpError(403, "Request origin is not permitted.");
}
export function apiError(error: unknown) {
  if (error instanceof HttpError)
    return Response.json(
      { error: error.message, code: error.code },
      { status: error.status },
    );
  if (error && typeof error === "object" && "issues" in error)
    return Response.json(
      {
        error: "Please check the form fields.",
        details: (error as { issues: unknown }).issues,
      },
      { status: 400 },
    );
  if (error && typeof error === "object" && "code" in error) {
    const known: Record<string, { status: number; message: string }> = {
      "23505": {
        status: 409,
        message: "A record with these unique details already exists.",
      },
      "23503": {
        status: 409,
        message: "Check linked records, or remove references before deleting.",
      },
      "23514": {
        status: 400,
        message:
          "This change does not meet the publication or record requirements.",
      },
      "42501": {
        status: 403,
        message: "Your account is not permitted to make this change.",
      },
    };
    // The database's own refusals, in words that say what to do next.
    const refusals: Record<string, string> = {
      "Public content requires authorised public media":
        "The file attached to this is private. Upload it again and tick that it may be shown on the website.",
      "Educator submissions require review":
        "An administrator has to publish this for you.",
      "Educators may update only their biography and subjects":
        "You can change your biography and subjects. An administrator changes the rest.",
      "Keep at least one active super administrator":
        "This is the only super administrator, so it has to stay.",
    };
    const refusal =
      "message" in error && Object.hasOwn(refusals, String(error.message))
        ? refusals[String(error.message)]
        : undefined;
    if (refusal) return Response.json({ error: refusal }, { status: 400 });
    const info = known[String(error.code)];
    if (info)
      return Response.json({ error: info.message }, { status: info.status });
  }
  if (error instanceof SyntaxError)
    return Response.json(
      { error: "That request could not be read. Refresh and try again." },
      { status: 400 },
    );
  console.error(
    "Request failed",
    error instanceof Error ? error.name : "Database or provider error",
  );
  return Response.json(
    {
      error:
        "The request could not be completed. Please try again or contact your administrator.",
    },
    { status: 500 },
  );
}
