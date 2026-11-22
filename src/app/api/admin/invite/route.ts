import { z } from "zod";
import { access, apiError, HttpError, sameOrigin } from "@/lib/access";
import { serviceClient } from "@/lib/supabase/server";
import { sharedAuth } from "@/lib/supabase/school";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, role } = await access();
    if (role !== "super_admin")
      throw new HttpError(403, "Super administrator access is required.");
    const value = z
      .object({
        email: z.email().max(254),
        display_name: z.string().trim().min(2).max(120),
        role: z.enum(["super_admin", "school_admin", "educator"]),
      })
      .strict()
      .parse(await request.json());
    if (sharedAuth()) {
      const { error } = await db.rpc("assign_shared_staff", {
        p_email: value.email,
        p_name: value.display_name,
        p_role: value.role,
      });
      if (error)
        throw new HttpError(
          400,
          "School access could not be assigned. The staff member must first create and verify their Braintiq account, and must not already have a school role.",
        );
      return Response.json({ ok: true });
    }
    const service = serviceClient();
    const { data, error } = await service.auth.admin.inviteUserByEmail(
      value.email,
      {
        data: { display_name: value.display_name },
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/recovery`,
      },
    );
    if (error) throw error;
    const { error: roleError } = await db
      .from("user_roles")
      .insert({ user_id: data.user.id, role: value.role });
    if (roleError) {
      await service.auth.admin.deleteUser(data.user.id);
      throw roleError;
    }
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
