import { type EmailOtpType } from "@supabase/supabase-js";
import { serverClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const hash = url.searchParams.get("token_hash"),
    type = url.searchParams.get("type");
  // magiclink is how accepting an invitation ends: the token is exchanged
  // here, on the server, so signing in needs neither a captcha token nor a
  // return address on the auth project's allow-list.
  if (
    hash &&
    type &&
    ["invite", "recovery", "email", "magiclink"].includes(type)
  ) {
    const db = await serverClient();
    const { error } = await db.auth.verifyOtp({
      token_hash: hash,
      type: type as EmailOtpType,
    });
    if (!error)
      return NextResponse.redirect(
        new URL(
          type === "email" || type === "magiclink"
            ? "/portal"
            : "/auth/recovery",
          url.origin,
        ),
      );
  }
  return NextResponse.redirect(
    new URL("/login?error=invalid-link", url.origin),
  );
}
