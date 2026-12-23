import { z } from "zod";
import { access, sameOrigin } from "@/lib/access";
import {
  boundedJson,
  privateError,
  privateHeaders,
} from "@/lib/community-server";
import { startUpload } from "@/lib/stored-file";
const schema = z
  .object({
    place: z.enum(["library", "staffroom"]),
    mime: z.string().max(100),
  })
  .strict();
// Hands out a place to put one file. It is checked again once it has arrived.
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await access();
    const { place, mime } = schema.parse(await boundedJson(request, 1000));
    return Response.json(await startUpload(db, user.id, place, mime), {
      headers: privateHeaders,
    });
  } catch (e) {
    return privateError(e);
  }
}
