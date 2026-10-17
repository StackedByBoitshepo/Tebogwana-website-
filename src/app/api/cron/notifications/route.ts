import { timingSafeEqual } from "node:crypto";
import { deliverNotifications } from "@/lib/notifications";
import { serviceClient } from "@/lib/supabase/server";
export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET
    ? `Bearer ${process.env.CRON_SECRET}`
    : "";
  const actual = request.headers.get("authorization") || "";
  const expectedBytes = Buffer.from(expected),
    actualBytes = Buffer.from(actual);
  if (
    !expected ||
    expectedBytes.length !== actualBytes.length ||
    !timingSafeEqual(expectedBytes, actualBytes)
  )
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await deliverNotifications();
    await serviceClient().rpc("cleanup_rate_limits");
    return Response.json(result);
  } catch {
    return Response.json(
      { error: "Notification delivery is unavailable" },
      { status: 503 },
    );
  }
}
