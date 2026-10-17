import { access, apiError } from "@/lib/access";
export async function GET() {
  try {
    const { db, role } = await access();
    const names =
      role === "educator"
        ? ["media_assets"]
        : [
            "media_assets",
            "departments",
            "project_categories",
            "school_projects",
            "educators",
          ];
    const results = await Promise.all(
      names.map(async (name) => {
        const { data, error } = await db
          .from(name)
          .select("id,title")
          .order("title")
          .limit(1000);
        if (error) throw error;
        return [name, data];
      }),
    );
    return Response.json(Object.fromEntries(results), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return apiError(e);
  }
}
