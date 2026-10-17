import { access, apiError, sameOrigin, HttpError } from "@/lib/access";
import { deliverNotifications } from "@/lib/notifications";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { role } = await access();
    if (role === "educator")
      throw new HttpError(403, "Administrator access is required.");
    return Response.json(await deliverNotifications());
  } catch (e) {
    return apiError(e);
  }
}
