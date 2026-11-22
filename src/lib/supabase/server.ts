import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { schoolApiSchema, schoolClient } from "./school";
export const configured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
    (process.env.NEXT_PUBLIC_SHARED_AUTH !== "true" ||
      process.env.NEXT_PUBLIC_SCHOOL_SCHEMA === "tebogwana"),
  );
export async function serverClient() {
  if (!configured()) throw new Error("Supabase is not configured");
  const jar = await cookies();
  return schoolClient(
    createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        db: { schema: schoolApiSchema() },
        cookieOptions: {
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
        },
        cookies: {
          getAll: () => jar.getAll(),
          setAll: (values) => {
            try {
              values.forEach(({ name, value, options }) =>
                jar.set(name, value, options),
              );
            } catch {
              /* Server component: proxy refreshes the cookie. */
            }
          },
        },
      },
    ),
  );
}
export function publicClient() {
  if (!configured()) return null;
  return schoolClient(
    createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        db: { schema: schoolApiSchema() },
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (url, options) =>
            fetch(url, { ...options, cache: "no-store" }),
        },
      },
    ),
  );
}
export function serviceClient() {
  if (!configured() || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error("Server credentials have not been configured");
  return schoolClient(
    createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      {
        db: { schema: schoolApiSchema() },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    ),
  );
}
