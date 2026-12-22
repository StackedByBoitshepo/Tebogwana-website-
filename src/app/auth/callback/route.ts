import { serverClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// Where Google returns a member of staff after they approve the sign-in. The
// browser client starts the PKCE flow and keeps the verifier in a cookie, so
// the exchange has to happen here on the server, where that cookie is readable
// and the session cookies can be written back.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") || "/portal";
  // Only a path on this site. Without this check a crafted link could carry a
  // freshly signed-in member of staff straight to someone else's host.
  const target =
    next.startsWith("/") && !next.startsWith("//") ? next : "/portal";
  const failed = NextResponse.redirect(
    new URL("/login?error=sign-in-failed", url.origin),
  );
  if (!code) return failed;
  try {
    const db = await serverClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return failed;
  } catch {
    return failed;
  }
  // Whether this account has school access is decided by the portal guard, not
  // here: signing in with Google proves who you are, never what you may see.
  return NextResponse.redirect(new URL(target, url.origin));
}
