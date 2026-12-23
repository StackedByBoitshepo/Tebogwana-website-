"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { askFirst } from "@/lib/ask-first";
import { sharedAuth } from "@/lib/supabase/school";
import { roleNames } from "@/lib/portal-home";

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
};
function invitationState(row: InvitationRow) {
  if (row.accepted_at) return { text: "Joined", good: true };
  if (row.sent_at) return { text: "Invited, not joined yet", good: false };
  return { text: "Added, email not sent yet", good: false };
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
  const [toast, setToast] = useState<{ text: string; bad: boolean } | null>(
      null,
    ),
    [code, setCode] = useState(""),
    [copied, setCopied] = useState(false),
    [busy, setBusy] = useState(false);
  const router = useRouter();

  async function action(payload: Record<string, unknown>, done = "Saved.") {
    setBusy(true);
    setToast(null);
    try {
      const response = await fetch("/api/portal/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.error || "That did not save. Please try again.");
      if (data.code) {
        setCode(data.code);
        setCopied(false);
      }
      setToast({ text: data.message || done, bad: data.warning === true });
      router.refresh();
      return true;
    } catch (error) {
      setToast({
        text: error instanceof Error ? error.message : "That did not save.",
        bad: true,
      });
      return false;
    } finally {
      setBusy(false);
    }
  }
  const pending = requests.filter((r) => r.status === "Pending");
  const reviewed = requests.filter((r) => r.status !== "Pending");

  return (
    <div className="access">
      {/* Fixed on screen: the buttons are spread down a long page, and the
          answer used to appear at the bottom where nobody saw it. */}
      <div className="ws-toast-area" aria-live="polite">
        {toast && (
          <div className={`ws-toast${toast.bad ? " bad" : ""}`}>
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)}>
              Close
            </button>
          </div>
        )}
      </div>

      <section className="home-card">
        <h2>Invite a teacher or staff member</h2>
        <p className="admin-hint">
          We email them an invitation. They open it, confirm their email address
          with a code, and they are in. Only people on this list can join.
        </p>
        <form
          className="form access-form"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const values = new FormData(form);
            void action({
              action: "invite-staff",
              email: values.get("email"),
              name: values.get("name"),
              role: values.get("staff_role"),
            }).then((saved) => {
              if (saved) form.reset();
            });
          }}
        >
          <label>
            Full name
            <input name="name" minLength={2} maxLength={120} required />
          </label>
          <label>
            Email address
            <input type="email" name="email" maxLength={254} required />
          </label>
          <label>
            What can they do?
            <select name="staff_role" defaultValue="educator">
              <option value="educator">
                Educator: post, share material, write drafts
              </option>
              <option value="school_admin">
                School administrator: publish to the website
              </option>
              <option value="super_admin">
                Super administrator: everything, including access
              </option>
            </select>
          </label>
          <button className="button button-navy" disabled={busy}>
            {busy ? "Sending…" : "Send invitation"}
          </button>
        </form>
        {invitations.length > 0 ? (
          <ul className="access-list">
            {invitations.map((row) => {
              const state = invitationState(row);
              return (
                <li key={row.id}>
                  <div>
                    <strong>{row.display_name}</strong>
                    <span>{row.email}</span>
                    <span>{roleNames[row.role] || row.role}</span>
                  </div>
                  <span className={`badge${state.good ? " published" : ""}`}>
                    {state.text}
                  </span>
                  {!row.accepted_at && (
                    <div className="access-buttons">
                      <button
                        type="button"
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
                        Send again
                      </button>
                      <button
                        type="button"
                        className="button button-outline"
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await askFirst(
                              `Cancel the invitation for ${row.email}? Any code they have stops working.`,
                              "Cancel invitation",
                              "Keep it",
                            )
                          )
                            void action({
                              action: "withdraw-invitation",
                              id: row.id,
                            });
                        }}
                      >
                        Cancel invitation
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="admin-hint">Nobody has been invited yet.</p>
        )}
      </section>

      <section className="home-card">
        <h2>Learners and parents waiting for approval</h2>
        {pending.length > 0 ? (
          <ul className="access-list">
            {pending.map((r) => (
              <li key={r.id}>
                <div>
                  <strong>{r.email}</strong>
                  {r.requested_role && (
                    <span>
                      {roleNames[r.requested_role] || r.requested_role}, Grade{" "}
                      {r.grade}
                    </span>
                  )}
                </div>
                <div className="access-buttons">
                  <button
                    type="button"
                    className="button button-navy"
                    disabled={busy}
                    onClick={async () => {
                      if (
                        await askFirst(
                          `Have you checked that ${r.email} belongs to this school and grade, with guardian permission where it is needed?`,
                          "Yes, approve",
                        )
                      )
                        void action(
                          { action: "approve", id: r.id },
                          `${r.email} now has access.`,
                        );
                    }}
                  >
                    {sharedAuth() ? "Approve" : "Approve and invite"}
                  </button>
                  <button
                    type="button"
                    className="button button-outline"
                    disabled={busy}
                    onClick={async () => {
                      if (
                        await askFirst(
                          `Decline the request from ${r.email}?`,
                          "Decline",
                        )
                      )
                        void action(
                          { action: "decline", id: r.id },
                          "Request declined.",
                        );
                    }}
                  >
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-hint">Nobody is waiting.</p>
        )}
        {reviewed.length > 0 && (
          <details className="access-more">
            <summary>Already answered ({reviewed.length} on this page)</summary>
            <ul className="access-list">
              {reviewed.map((r) => (
                <li key={r.id}>
                  <div>
                    <strong>{r.email}</strong>
                  </div>
                  <span className="badge">{r.status}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section className="home-card">
        <h2>Give a learner or parent a code</h2>
        <p className="admin-hint">
          Each code works once, for one grade, and lasts 14 days. You still
          approve the person after they use it.
        </p>
        <form
          className="form access-form"
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            void action(
              {
                action: "code",
                role: values.get("role"),
                grade: Number(values.get("grade")),
              },
              "Code ready. Copy it now, it is shown only once.",
            );
          }}
        >
          <label>
            Who is it for?
            <select name="role">
              <option value="learner">Learner</option>
              <option value="parent">Parent</option>
            </select>
          </label>
          <label>
            Grade
            <select name="grade">
              {[8, 9, 10, 11, 12].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <button className="button button-navy" disabled={busy}>
            Make a code
          </button>
        </form>
        {code && (
          <div className="access-code">
            <code>{code}</code>
            <button
              type="button"
              className="button button-outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  setCopied(true);
                } catch {
                  setToast({
                    text: "Copying is blocked here. Select the code instead.",
                    bad: true,
                  });
                }
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
            <p className="admin-hint">
              Shown only once. Share it privately with the family.
            </p>
          </div>
        )}
      </section>

      <section className="home-card">
        <h2>Safety team</h2>
        <p className="admin-hint">
          These people can read Speak Up reports. Choose only the principal, the
          counsellor or agreed committee members, and remove them when their
          duties change.
        </p>
        {members.length > 0 && (
          <ul className="access-list">
            {members.map((member) => {
              const name =
                profiles.find((p) => p.id === member.user_id)?.display_name ||
                "Account no longer active";
              return (
                <li key={member.user_id}>
                  <div>
                    <strong>{name}</strong>
                  </div>
                  <div className="access-buttons">
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          await askFirst(
                            `Stop ${name} from reading safety reports?`,
                            "Remove",
                          )
                        )
                          void action(
                            {
                              action: "remove-member",
                              user_id: member.user_id,
                            },
                            `${name} was removed from the safety team.`,
                          );
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <form
          className="form access-form"
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            void action(
              { action: "appoint", user_id: values.get("user_id") },
              "Added to the safety team.",
            );
          }}
        >
          <label>
            Staff member
            <select name="user_id" required defaultValue="">
              <option value="">Choose someone</option>
              {profiles
                .filter((p) => !members.some((m) => m.user_id === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name || "Unnamed account"}
                  </option>
                ))}
            </select>
          </label>
          <button className="button button-navy" disabled={busy}>
            Add to safety team
          </button>
        </form>
      </section>
    </div>
  );
}
