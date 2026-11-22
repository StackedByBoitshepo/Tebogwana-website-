import { z } from "zod";
import { accountAccess, sameOrigin, HttpError } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
const schema = z
  .object({
    id: z.uuid(),
    version: z.number().int().positive(),
    status: z.enum(["New", "In progress", "Closed"]),
    reply: z.string().trim().max(4000),
  })
  .strict();
export async function PATCH(request: Request) {
  try {
    sameOrigin(request);
    const { db } = await accountAccess();
    const v = schema.parse(await boundedJson(request));
    const { error } = await db.rpc("safety_update", {
      p_id: v.id,
      p_version: v.version,
      p_status: v.status,
      p_reply: v.reply,
    });
    if (error?.code === "40001")
      throw new HttpError(
        409,
        "Someone else updated this report. Refresh before saving again.",
      );
    if (error) throw error;
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
