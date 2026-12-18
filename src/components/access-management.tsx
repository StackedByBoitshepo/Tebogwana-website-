"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { sharedAuth } from "@/lib/supabase/school";
type RequestRow = {
  id: string;
  email: string;
  status: string;
  requested_role?: string;
  grade?: number;
};
type InvitationRow = {
  id: string;
  email: string;
  display_name: string;
  role: string;
  sent_at: string | null;
  accepted_at: string | null;
  code_expires_at: string | null;
  attempts: number;
};
const roleLabels: Record<string, string> = {
  super_admin: "Super administrator",
  school_admin: "School administrator",
  educator: "Educator",
};
function invitationState(row: InvitationRow) {
  if (row.accepted_at) return "Accepted";
  if (row.attempts >= 5) return "Locked after five wrong codes";
  if (row.code_expires_at && new Date(row.code_expires_at) > new Date())
    return "Code sent, awaiting use";
  if (row.sent_at) return "Code expired, send another";
  return "Invited, no code sent yet";
}
export function AccessManagement({
  requests,
  members,
  profiles,
  invitations,
}: {
  requests: RequestRow[];
  members: { user_id: string }[];
  profiles: { id: string; display_name: string }[];
  invitations: InvitationRow[];
}) {
  const [message, setMessage] = useState(""),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  async function action(payload: Record<string, unknown>) {
    setBusy(true);
    setMessage("");
    setCode("");
    try {
      const response = await fetch("/api/portal/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.code) setCode(data.code);
      setMessage(data.message || "Saved.");
      router.refresh();
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="community-note">
        <h2>Issue an access code</h2>
        <form
          className="form community-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void action({
              action: "code",
              role: f.get("role"),
              grade: Number(f.get("grade")),
            });
          }}
        >
          <label>
            Account role
            <select name="role">
              <option value="learner">Learner</option>
              <option value="parent">Parent</option>
            </select>
          </label>
          <label>
            Approved grade
            <select name="grade">
              {[8, 9, 10, 11, 12].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <button className="button button-navy" disabled={busy}>
            Generate single-use code
          </button>
        </form>
        {code && (
          <div className="reference-receipt">
            <p>
              Share this privately with the intended family. This code is shown
              only once.
            </p>
            <code>{code}</code>
          </div>
        )}
      </section>
      <section className="community-note">
        <h2>Invite a staff member</h2>
        <p>
          Only an address on this list can be sent a code or use one. The
          invitation emails a six-digit code that lasts fifteen minutes and
          works once. Someone who already signs in to Braintiq with this address
          keeps their existing password.
        </p>
        <form
          className="form community-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const target = e.currentTarget;
            void action({
              action: "invite-staff",
              email: f.get("email"),
              name: f.get("name"),
              role: f.get("staff_role"),
            }).then((saved) => {
              if (saved) target.reset();
            });
          }}
        >
          <label>
            Email address
            <input type="email" name="email" maxLength={254} required />
          </label>
          <label>
            Full name
            <input name="name" minLength={2} maxLength={120} required />
          </label>
          <label>
            Role
            <select name="staff_role" defaultValue="educator">
              <option value="educator">Educator</option>
              <option value="school_admin">School administrator</option>
              <option value="super_admin">Super administrator</option>
            </select>
          </label>
          <button className="button button-navy" disabled={busy}>
            Add to the list and send a code
          </button>
        </form>
        {invitations.map((row) => (
          <article className="learning-record" key={row.id}>
            <p>
              {row.email} · {row.display_name} ·{" "}
              {roleLabels[row.role] || row.role}
            </p>
            <p className="admin-hint">{invitationState(row)}</p>
            {!row.accepted_at && (
              <div className="portal-toolbar">
                <button
                  className="button button-outline"
                  disabled={busy}
                  onClick={() =>
                    action({
                      action: "invite-staff",
                      email: row.email,
                      name: row.display_name,
                      role: row.role,
                    })
                  }
                >
                  Resend a code
                </button>
                <button
                  className="text-link"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Withdraw the invitation for ${row.email}? Any unused code stops working.`,
                      )
                    )
                      void action({
                        action: "withdraw-invitation",
                        id: row.id,
                      });
                  }}
                >
                  Withdraw
                </button>
              </div>
            )}
          </article>
        ))}
        {!invitations.length && <p>No staff have been invited yet.</p>}
      </section>
      <section className="community-note">
        <h2>Account requests</h2>
        {requests.map((r) => (
          <article className="learning-record" key={r.id}>
            <p>
              {r.email} · {r.status}
              {r.requested_role && (
                <>
                  {" "}
                  · {r.requested_role} · Grade {r.grade}
                </>
              )}
            </p>
            {r.status === "Pending" && (
              <div className="portal-toolbar">
                <button
                  className="button button-navy"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        sharedAuth()
                          ? "Eligibility, grade and required guardian authorisation verified? Grant school access to this verified account?"
                          : "Eligibility, grade and any required guardian authorisation verified? Approve and send invitation?",
                      )
                    )
                      void action({ action: "approve", id: r.id });
                  }}
                >
                  {sharedAuth() ? "Approve school access" : "Approve & invite"}
                </button>
                <button
                  className="button button-outline"
                  disabled={busy}
                  onClick={() => action({ action: "decline", id: r.id })}
                >
                  Decline
                </button>
              </div>
            )}
          </article>
        ))}
        {!requests.length && <p>No account requests received.</p>}
      </section>
      <section className="community-note">
        <h2>Designated safety team</h2>
        <p>
          Appoint only the principal, counsellor or agreed safety committee
          members. Membership grants access to sensitive reports after MFA.
          Remove membership when responsibilities change.
        </p>
        <form
          className="form community-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void action({ action: "appoint", user_id: f.get("user_id") });
          }}
        >
          <label>
            Active staff account
            <select name="user_id" required>
              <option value="">Choose an account</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name || p.id}
                </option>
              ))}
            </select>
          </label>
          <button className="button button-navy" disabled={busy}>
            Appoint safety member
          </button>
        </form>
        {members.map((member) => (
          <p key={member.user_id}>
            {profiles.find((p) => p.id === member.user_id)?.display_name ||
              member.user_id}{" "}
            <button
              className="text-link"
              disabled={busy}
              onClick={() =>
                action({ action: "remove-member", user_id: member.user_id })
              }
            >
              Remove access
            </button>
          </p>
        ))}
      </section>
      {message && <p role="status">{message}</p>}
    </>
  );
}
