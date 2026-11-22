import { z } from "zod";
import { accountAccess, HttpError } from "@/lib/access";
import { privateError, privateHeaders } from "@/lib/community-server";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { db } = await accountAccess();
    const { id } = await params;
    z.uuid().parse(id);
    const { data, error } = await db.rpc("safety_evidence", { p_id: id });
    if (error) throw error;
    if (!data) throw new HttpError(404, "Evidence unavailable.");
    return new Response(Buffer.from(data, "base64"), {
      headers: {
        ...privateHeaders,
        "Content-Type": "image/png",
        "Content-Disposition": 'attachment; filename="private-evidence.png"',
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return privateError(e);
  }
}
