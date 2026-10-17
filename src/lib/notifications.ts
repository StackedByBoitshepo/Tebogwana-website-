import "server-only";
import { serviceClient } from "./supabase/server";
export async function deliverNotifications() {
  const url = process.env.ADMIN_NOTIFICATION_WEBHOOK_URL,
    secret = process.env.ADMIN_NOTIFICATION_WEBHOOK_SECRET;
  if (!url || !secret || new URL(url).protocol !== "https:")
    throw new Error("Notification provider is not configured");
  const db = serviceClient();
  const { data: items, error } = await db
    .from("notification_outbox")
    .select("id,enquiry_id,attempts")
    .is("delivered_at", null)
    .lte("next_attempt_at", new Date().toISOString())
    .limit(20);
  if (error) throw error;
  let delivered = 0;
  for (const item of items || []) {
    try {
      const res = await fetch(url, {
        method: "POST",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`,
          "Idempotency-Key": item.id,
        },
        body: JSON.stringify({
          type: "school.contact_enquiry",
          enquiry_id: item.enquiry_id,
          admin_url: `${process.env.NEXT_PUBLIC_SITE_URL}/admin/contact_enquiries`,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error("Delivery rejected");
      const { error } = await db
        .from("notification_outbox")
        .update({
          delivered_at: new Date().toISOString(),
          attempts: item.attempts + 1,
          last_error: null,
        })
        .eq("id", item.id);
      if (error) throw error;
      delivered++;
    } catch {
      await db
        .from("notification_outbox")
        .update({
          attempts: item.attempts + 1,
          last_error: "Provider delivery failed",
          next_attempt_at: new Date(
            Date.now() +
              Math.min(3600000, 60000 * 2 ** Math.min(item.attempts, 6)),
          ).toISOString(),
        })
        .eq("id", item.id);
    }
  }
  return { delivered, checked: items?.length || 0 };
}
