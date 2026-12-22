import { z } from "zod";
import { schoolBucket } from "@/lib/supabase/school";
import { access, accountAccess, sameOrigin, HttpError } from "@/lib/access";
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
      .select("path,title,grade")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Material unavailable.");
    const { data: file, error: downloadError } = await db.storage
      .from(schoolBucket("teaching-materials"))
      .download(data.path);
    if (downloadError) throw downloadError;
    const name = `Grade ${data.grade} ${data.title}`;
    const plain = name.replace(/[^A-Za-z0-9 ._-]+/g, "").trim() || "material";
    return new Response(file, {
      headers: {
        ...privateHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${plain}.pdf"; filename*=UTF-8''${encodeURIComponent(`${name}.pdf`).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return privateError(e);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(request);
    const { db } = await access();
    const id = z.uuid().parse((await params).id);
    // Row security decides who may: administrators, or the teacher who shared it.
    const { data, error } = await db
      .from("teaching_materials")
      .delete()
      .eq("id", id)
      .select("path");
    if (error) throw error;
    if (!data?.length)
      throw new HttpError(404, "That is gone already, or is not yours.");
    // Nobody can reach the file once its record is gone, so a failure here
    // leaves an orphan to tidy, not something still shared.
    const { error: left } = await db.storage
      .from(schoolBucket("teaching-materials"))
      .remove([data[0].path]);
    if (left) console.error("Removed material left its file behind");
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
