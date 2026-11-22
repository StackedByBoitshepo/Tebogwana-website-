import { type EmailOtpType } from "@supabase/supabase-js";
import { serverClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const hash = url.searchParams.get("token_hash"),
    type = url.searchParams.get("type");
  if (hash && type && ["invite", "recovery", "email"].includes(type)) {
    const db = await serverClient();
    const { error } = await db.auth.verifyOtp({
      token_hash: hash,
      type: type as EmailOtpType,
    });
    if (!error)
      return NextResponse.redirect(
        new URL(type === "email" ? "/portal" : "/auth/recovery", url.origin),
      );
  }
  return NextResponse.redirect(
    new URL("/login?error=invalid-link", url.origin),
  );
}
