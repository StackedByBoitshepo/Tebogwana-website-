import "server-only";
import { configured, serviceClient } from "./supabase/server";
import { sharedAuth } from "./supabase/school";
export function safetyConnected() {
  return (
    configured() &&
    Boolean(
      sharedAuth()
        ? process.env.SCHOOL_EDGE_ANON_TOKEN
        : process.env.SUPABASE_SERVICE_ROLE_KEY,
    )
  );
}
export async function safetyRpc(
  name: "submit_safety_report" | "check_safety_reply",
  args: Record<string, unknown>,
) {
  if (!sharedAuth()) return serviceClient().rpc(name, args);
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/tebogwana-community`,
      {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
          Authorization: `Bearer ${process.env.SCHOOL_EDGE_ANON_TOKEN}`,
        },
        body: JSON.stringify({
          action: name === "submit_safety_report" ? "submit" : "check",
          args,
        }),
      },
    );
    if (!response.ok)
      return { data: null, error: new Error("Safety service unavailable") };
    const result = await response.json();
    return { data: result.data, error: null };
  } catch {
    return { data: null, error: new Error("Safety service unavailable") };
  }
}
