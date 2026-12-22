import { z } from "zod";
import { accountAccess, sameOrigin } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";

const schema = z.object({ name: z.string().trim().min(2).max(120) }).strict();

export async function PATCH(request: Request) {
  try {
    sameOrigin(request);
    const { db } = await accountAccess();
    const { name } = schema.parse(await boundedJson(request, 2000));
    const { error } = await db.rpc("set_my_name", { p_name: name });
    if (error) throw error;
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
