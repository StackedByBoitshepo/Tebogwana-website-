import { z } from "zod";
import { access, sameOrigin, HttpError } from "@/lib/access";
import { serviceClient } from "@/lib/supabase/server";
import { sharedAuth } from "@/lib/supabase/school";
import {
  boundedJson,
  privateError,
  privateHeaders,
  secretCode,
  hashCode,
} from "@/lib/community-server";
const schema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("code"),
      role: z.enum(["learner", "parent"]),
      grade: z.number().int().min(8).max(12),
    })
    .strict(),
  z.object({ action: z.enum(["approve", "decline"]), id: z.uuid() }).strict(),
  z
    .object({ action: z.enum(["appoint", "remove-member"]), user_id: z.uuid() })
    .strict(),
]);
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, role } = await access();
    if (role !== "super_admin")
      throw new HttpError(403, "Super administrator access required.");
    const v = schema.parse(await boundedJson(request));
    if (v.action === "code") {
      const code = secretCode();
      const { error } = await db
        .from("school_access_codes")
        .insert({ code_hash: hashCode(code), role: v.role, grade: v.grade });
      if (error) throw error;
      return Response.json({ code }, { headers: privateHeaders });
    }
    if (v.action === "appoint" || v.action === "remove-member") {
      if (v.action === "appoint") {
        const { data, error } = await db
          .from("user_roles")
          .select("role")
          .eq("user_id", v.user_id)
          .maybeSingle();
        if (error) throw error;
        if (
          !data ||
          !["super_admin", "school_admin", "educator"].includes(data.role)
        )
          throw new HttpError(
            400,
            "Choose an active staff member, not a learner or parent.",
          );
        const { error: save } = await db
          .from("safety_members")
          .insert({ user_id: v.user_id });
        if (save && save.code !== "23505") throw save;
      } else {
        const { error } = await db
          .from("safety_members")
          .delete()
          .eq("user_id", v.user_id);
        if (error) throw error;
      }
    } else if (v.action === "decline") {
      const { error } = await db.rpc("decline_school_access", {
        p_request: v.id,
      });
      if (error) throw error;
    } else if (v.action === "approve") {
      const { data: r, error: load } = await db
        .from("registration_requests")
        .select("email,status,user_id")
        .eq("id", v.id)
        .single();
      if (load) throw load;
      if (r.status !== "Pending")
        throw new HttpError(409, "This request has already been reviewed.");
      let userId = r.user_id;
      if (!userId) {
        if (sharedAuth())
          throw new HttpError(
            409,
            "The applicant must sign in and verify their Braintiq email before requesting access.",
          );
        const { data, error } =
          await serviceClient().auth.admin.inviteUserByEmail(r.email, {
            redirectTo: new URL(
              "/auth/recovery",
              process.env.NEXT_PUBLIC_SITE_URL || request.url,
            ).href,
          });
        if (error || !data.user)
          throw new HttpError(
            503,
            "Invitation failed. Check the Auth email configuration or whether this account already exists. No access was granted.",
          );
        userId = data.user.id;
        const { error: stage } = await db.rpc("stage_school_invitation", {
          p_request: v.id,
          p_user: userId,
        });
        if (stage) throw stage;
      }
      const { error } = await db.rpc("approve_school_access", {
        p_request: v.id,
        p_user: userId,
      });
      if (error) throw error;
    }
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return privateError(e);
  }
}
