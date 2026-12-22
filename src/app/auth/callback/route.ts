import { homeFor } from "@/lib/portal-home";
import { serverClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// Where Google returns a member of staff after they approve the sign-in. The
// browser client starts the PKCE flow and keeps the verifier in a cookie, so
// the exchange has to happen here on the server, where that cookie is readable
// and the session cookies can be written back.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const failed = NextResponse.redirect(
    new URL("/login?error=sign-in-failed", url.origin),
  );
  if (!code) return failed;
  try {
    const db = await serverClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return failed;
    // Signing in with Google proves who someone is, never what they may see.
    // Someone the school does not know goes to the page that asks for a school
    // code; everyone else is still checked by the guard on every page.
    const { data: role, error: unknown } = await db.rpc("my_role");
    if (unknown) return failed;
    return NextResponse.redirect(new URL(homeFor(role), url.origin));
  } catch {
    return failed;
  }
}
