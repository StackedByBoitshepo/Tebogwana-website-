"use client";
import { useState } from "react";
export function RegistrationForm({
  enabled,
  shared = false,
  email,
}: {
  enabled: boolean;
  shared?: boolean;
  email?: string;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = e.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch("/api/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(shared ? {} : { email: values.get("email") }),
          code: values.get("code"),
          acknowledged: values.get("acknowledged") === "on",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage(data.message);
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to send request.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form community-form" onSubmit={submit}>
      <label>
        School-issued access code
        <input
          name="code"
          required
          minLength={37}
          maxLength={37}
          autoComplete="off"
          spellCheck={false}
          placeholder="TESS-…"
        />
      </label>
      {shared ? (
        <p>
          Signed in as {email}. School approval applies only to this school;
          your other Braintiq access stays separate.
        </p>
      ) : (
        <label>
          Email for your invitation
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
          />
        </label>
      )}
      <p>
        The code identifies a school-approved learner or parent role and grade.
        Do not share it. An administrator assigns educator access separately.
      </p>
      <label>
        <input type="checkbox" name="acknowledged" required /> I understand that
        the school will verify eligibility before approval. Where required, a
        parent or guardian must authorise a learner account.
      </label>
      <p>
        Only your email and school access details are stored for this request.
        See <a href="/privacy">privacy information</a>. Speak Up does not
        require registration.
      </p>
      {!enabled && (
        <p role="status">
          {shared
            ? "Verify your account email before requesting school access."
            : "Online registration is awaiting the school’s database setup."}
        </p>
      )}
      <button className="button button-navy" disabled={!enabled || busy}>
        {busy ? "Sending…" : "Request approval"}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
