import "server-only";
import { serviceClient } from "./supabase/server";
export async function deliverNotifications() {
  const url = process.env.ADMIN_NOTIFICATION_WEBHOOK_URL,
    secret = process.env.ADMIN_NOTIFICATION_WEBHOOK_SECRET;
  if (!url || !secret || new URL(url).protocol !== "https:")
    throw new Error("Notification provider is not configured");
  const db = serviceClient();
  const { data: claimed, error } = await db.rpc("claim_notifications", {
    p_limit: 20,
  });
  if (error) throw error;
  const items = claimed as {
    id: string;
    enquiry_id: string;
    attempts: number;
    claim_token: string;
  }[];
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
      const { data: finished, error } = await db.rpc("finish_notification", {
        p_id: item.id,
        p_claim_token: item.claim_token,
        p_delivered: true,
      });
      if (error) throw error;
      if (finished) delivered++;
    } catch {
      const { error: retryError } = await db.rpc("finish_notification", {
        p_id: item.id,
        p_claim_token: item.claim_token,
        p_delivered: false,
      });
      if (retryError)
        console.error("Notification retry update failed; lease will expire.");
    }
  }
  return { delivered, checked: items?.length || 0 };
}
