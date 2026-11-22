import { z } from "zod";
import { schoolBucket } from "@/lib/supabase/school";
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
    const { data, error } = await db
      .from("teaching_materials")
      .select("path")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Material unavailable.");
    const { data: file, error: downloadError } = await db.storage
      .from(schoolBucket("teaching-materials"))
      .download(data.path);
    if (downloadError) throw downloadError;
    return new Response(file, {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition":
          'attachment; filename="tebogwana-learning-material.pdf"',
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return privateError(e);
  }
}
