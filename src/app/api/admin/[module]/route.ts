import { z } from "zod";
import { access, sameOrigin, apiError, HttpError } from "@/lib/access";
import { modules, validateRecord } from "@/lib/modules";
type Context = { params: Promise<{ module: string }> };
async function authorize(context: Context) {
  const { module } = await context.params;
  const config = Object.hasOwn(modules, module) ? modules[module] : undefined;
  if (!config) throw new HttpError(404, "Module not found.");
  const session = await access();
  if (config.superOnly && session.role !== "super_admin")
    throw new HttpError(403, "Super administrator access is required.");
  if (session.role === "educator" && !config.educator)
    throw new HttpError(403, "This module is not available to your role.");
  return { module, config, ...session };
}
export async function GET(request: Request, context: Context) {
  try {
    const { module, db } = await authorize(context);
    const page = Math.max(
      0,
      Math.min(
        10000,
        Number(new URL(request.url).searchParams.get("page")) || 0,
      ),
    );
    const { data, error, count } = await db
      .from(module)
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(page * 30, page * 30 + 29);
    if (error) throw error;
    return Response.json(
      { records: data, count, page },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return apiError(e);
  }
}
export async function POST(request: Request, context: Context) {
  return mutate(request, context, "create");
}
export async function PATCH(request: Request, context: Context) {
  return mutate(request, context, "update");
}
export async function DELETE(request: Request, context: Context) {
  return mutate(request, context, "delete");
}
async function mutate(request: Request, context: Context, action: string) {
  try {
    sameOrigin(request);
    const { module, config, db, user, role } = await authorize(context);
    if (config.readonly) throw new HttpError(405, "This module is read-only.");
    const payload = await request.json();
    const id = action !== "create" ? z.string().uuid().parse(payload.id) : null;
    if (
      ["profiles", "contact_enquiries"].includes(module) &&
      action === "create"
    )
      throw new HttpError(
        405,
        "Use the designated account or contact workflow.",
      );
    if (module === "profiles" && action === "delete")
      throw new HttpError(
        405,
        "Disable platform access instead of deleting an account.",
      );
    if (action === "delete") {
      const { error, data } = await db
        .from(module)
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      if (!data?.length)
        throw new HttpError(404, "Record not found or access denied.");
      return Response.json({ ok: true });
    }
    let value: Record<string, unknown>;
    if (role === "educator" && module === "educators") {
      if (action !== "update")
        throw new HttpError(403, "Only your existing profile may be edited.");
      value = z
        .object({ body: z.string().max(30000), subjects: z.string().max(300) })
        .strict()
        .parse(payload.value);
    } else value = validateRecord(module, payload.value);
    if (role === "educator" && "status" in value && value.status !== "draft")
      throw new HttpError(
        403,
        "Educator submissions must be saved as drafts for review.",
      );
    if (action === "create" && config.publish) value.author_id = user.id;
    const result =
      action === "create"
        ? await db.from(module).insert(value).select("id").single()
        : await db
            .from(module)
            .update(value)
            .eq("id", id)
            .select("id")
            .single();
    if (result.error) throw result.error;
    return Response.json({ ok: true, id: result.data.id });
  } catch (e) {
    return apiError(e);
  }
}
