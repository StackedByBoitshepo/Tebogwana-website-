import { z } from "zod";
import { schoolBucket } from "@/lib/supabase/school";
import { publicClient } from "@/lib/supabase/server";
import { access, apiError, HttpError } from "@/lib/access";
// Without its ending a phone does not know what to open a file with.
const named = (file: { title: string; path: string }) => {
  const ending = `.${file.path.split(".").pop()}`;
  return file.title.toLowerCase().endsWith(ending)
    ? file.title
    : file.title + ending;
};
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = z
      .string()
      .uuid()
      .parse((await params).id);
    const anon = publicClient();
    if (!anon) throw new HttpError(503, "File storage has not been connected.");
    const { data: publicAsset } = await anon
      .from("public_media")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (publicAsset) {
      const { data } = anon.storage
        .from(schoolBucket("public-media"))
        .getPublicUrl(publicAsset.path, {
          download: new URL(request.url).searchParams.has("download")
            ? named(publicAsset)
            : undefined,
        });
      return Response.redirect(data.publicUrl, 302);
    }
    const { db } = await access();
    const { data, error } = await db
      .from("media_assets")
      .select("bucket,path,title")
      .eq("id", id)
      .single();
    if (error || !data) throw new HttpError(404, "File not found.");
    const { data: signed, error: signedError } = await db.storage
      .from(data.bucket)
      .createSignedUrl(data.path, 60, {
        download: new URL(request.url).searchParams.has("download")
          ? named(data)
          : undefined,
      });
    if (signedError) throw signedError;
    return new Response(null, {
      status: 302,
      headers: {
        Location: signed.signedUrl,
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (e) {
    return apiError(e);
  }
}
