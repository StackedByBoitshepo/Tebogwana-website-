import { z } from "zod";
import { access, HttpError } from "@/lib/access";
import { openFile, privateError } from "@/lib/community-server";
import { bucketOf } from "@/lib/stored-file";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { db } = await access();
    const { data, error } = await db
      .from("staff_posts")
      .select("file_path,file_name")
      .eq("id", z.uuid().parse((await params).id))
      .maybeSingle();
    if (error) throw error;
    if (!data?.file_path) throw new HttpError(404, "File unavailable.");
    return await openFile(
      db,
      bucketOf("staffroom"),
      data.file_path,
      new URL(request.url).searchParams.has("view")
        ? undefined
        : data.file_name,
    );
  } catch (e) {
    return privateError(e);
  }
}
