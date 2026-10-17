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
    if (role === "super_admin") {
      const { data, error } = await db
        .from("profiles")
        .select("id,display_name,active")
        .order("display_name")
        .limit(1000);
      if (error) throw error;
      results.push([
        "profiles",
        data.map((profile) => ({
          id: profile.id,
          title: `${profile.display_name || "Unnamed account"}${profile.active ? "" : " (disabled)"}`,
        })),
      ]);
    }
    return Response.json(Object.fromEntries(results), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return apiError(e);
  }
}
