import "server-only";
import { configured } from "./supabase/server";

// The staff invitation function holds the Resend key and the service
// credentials. Vercel only ever forwards the public Edge gateway token.
export function inviteConnected() {
  return configured() && Boolean(process.env.SCHOOL_EDGE_ANON_TOKEN);
}

export async function inviteCall(
  action: "request" | "invite" | "redeem",
  payload: Record<string, unknown>,
) {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/tebogwana-staff-invite`,
      {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
          Authorization: `Bearer ${process.env.SCHOOL_EDGE_ANON_TOKEN}`,
        },
        body: JSON.stringify({ action, ...payload }),
      },
    );
    const body = await response.json().catch(() => ({}));
    return {
      ok: response.ok,
      data: (body.data ?? null) as {
        token?: string;
        role?: string;
        unlisted?: boolean;
      } | null,
      error: typeof body.error === "string" ? body.error : null,
    };
  } catch {
    return {
      ok: false,
      data: null,
      error: "The invitation service is unavailable. Please try again shortly.",
    };
  }
}
