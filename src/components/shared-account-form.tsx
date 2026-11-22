"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
export function SharedAccountForm({ enabled }: { enabled: boolean }) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="community-form">
      <h2>One account. School access by approval.</h2>
      <p>
        Already use Braintiq?{" "}
        <a href="/login">Sign in with your existing account</a>, then enter your
        school code here. An account on its own does not unlock school records.
      </p>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          const form = e.currentTarget,
            values = new FormData(form);
          try {
            const db = browserClient();
            const { data, error } = await db.auth.signUp({
              email: String(values.get("email")),
              password: String(values.get("password")),
            });
            if (error)
              throw new Error(
                "Account creation is unavailable. If you already have an account, sign in or recover your password.",
              );
            if (data.session) {
              window.location.reload();
              return;
            }
            setMessage(
              "Check your email to verify your account using Braintiq’s confirmation message. Then return here, sign in and enter your school-issued code. Verification does not grant school access.",
            );
            form.reset();
          } catch (error) {
            setMessage(
              error instanceof Error
                ? error.message
                : "Unable to create account.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <h3>New to Braintiq?</h3>
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
        </label>
        <p>
          Use an email approved by the school. Parent or guardian authorisation
          is required where applicable.{" "}
          <a href="/privacy">How personal data is handled</a>.
        </p>
        <button className="button button-navy" disabled={!enabled || busy}>
          {busy ? "Creating account…" : "Create account & verify email"}
        </button>
        {message && <p role="status">{message}</p>}
      </form>
    </div>
  );
}
