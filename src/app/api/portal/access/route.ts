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
import { inviteConnected, inviteCall } from "@/lib/invite-service";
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
  z
    .object({
      action: z.literal("invite-staff"),
      email: z.string().trim().toLowerCase().email().max(254),
      name: z.string().trim().min(2).max(120),
      role: z.enum(["super_admin", "school_admin", "educator"]),
    })
    .strict(),
  z.object({ action: z.literal("withdraw-invitation"), id: z.uuid() }).strict(),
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
    if (v.action === "invite-staff") {
      if (!inviteConnected())
        throw new HttpError(503, "Staff invitations are not available yet.");
      // Records the address on the allowlist; the function refuses any address
      // that is not there, so the order matters.
      const lastSent = async () =>
        (
          await db
            .from("staff_invitations")
            .select("sent_at")
            .eq("email", v.email)
            .maybeSingle()
        ).data?.sent_at ?? null;
      const before = await lastSent();
      const { error } = await db.rpc("invite_staff", {
        p_email: v.email,
        p_name: v.name,
        p_role: v.role,
      });
      if (error)
        throw error.message?.includes("already accepted")
          ? new HttpError(409, `${v.email} has already joined.`)
          : error;
      const reply = await inviteCall("request", { email: v.email, wait: true });
      // The time is recorded only when the email provider accepts the message,
      // so a changed time is the proof that it went.
      const sent = reply.ok && (await lastSent()) !== before;
      return Response.json(
        {
          message: sent
            ? `Invitation sent to ${v.email}.`
            : `${v.email} is on the list, but no new code was sent. If you sent one in the last minute, wait and try again. Each person can get ten codes a day.`,
          warning: !sent,
        },
        { headers: privateHeaders },
      );
    }
    if (v.action === "withdraw-invitation") {
      const { error } = await db.rpc("revoke_staff_invitation", { p_id: v.id });
      if (error) throw error;
      return Response.json(
        { message: "Invitation cancelled." },
        { headers: privateHeaders },
      );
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
