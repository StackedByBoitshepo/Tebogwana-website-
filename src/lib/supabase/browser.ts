"use client";
import { createBrowserClient } from "@supabase/ssr";
import { schoolApiSchema, schoolClient } from "./school";
export function browserClient() {
  return schoolClient(
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        db: { schema: schoolApiSchema() },
        cookieOptions: {
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        },
      },
    ),
  );
}
