"use client";
import { useEffect, useState } from "react";
import { CodeField } from "@/components/code-field";
import { GoogleButton } from "@/components/google-button";
import { googleEnabled } from "@/lib/google";

const RESEND_SECONDS = 60;
const HELP = "hello@omnitechworks.com";

async function send(body: Record<string, unknown>) {
  let response: Response;
  try {
    response = await fetch("/api/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("You seem to be offline. Check your connection.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(result.error || "That did not work. Please try again.");
  return result;
}

export function SignIn({
  title,
  intro,
  notice = "",
}: {
  title: string;
  intro: string;
  notice?: string;
}) {
  const [address, setAddress] = useState(""),
    [sent, setSent] = useState(false),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(notice),
    [status, setStatus] = useState(""),
    [unlisted, setUnlisted] = useState(""),
    [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function request(mail: string, again = false) {
    setBusy(true);
    setError("");
    setStatus("");
    setUnlisted("");
    try {
      const reply = await send({ action: "request", email: mail });
      if (reply.unlisted) {
        setSent(false);
        setUnlisted(mail);
        return;
      }
      setSent(true);
      setCode("");
      setWait(RESEND_SECONDS);
      if (again)
        setStatus("If that address is known, a new code is on its way.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function redeem(value: string) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const { next } = await send({
        action: "redeem",
        email: address,
        code: value,
      });
      // A full load, so the first page is built with the new session. The
      // button stays busy until it arrives.
      window.location.assign(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      // Emptied, so the next code cannot be mixed up with the refused one.
      setCode("");
      setBusy(false);
    }
  }

  if (sent)
    return (
      <form
        // Its own form, not the address form with new words in it. Sharing one
        // left the browser believing this box still wanted an email address.
        key="code"
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) void redeem(code);
        }}
      >
        <h2>Check your email</h2>
        <p className="admin-hint">
          If the school knows <strong>{address}</strong>, a six-digit code is on
          its way from OmnitechWorks. It lasts 15 minutes. If you have more than
          one, use the newest. Look in your spam folder if it does not arrive.
        </p>
        <CodeField
          label="Six-digit code"
          value={code}
          onChange={setCode}
          onComplete={(digits) => void redeem(digits)}
          busy={busy}
          focus
          describedBy="code-problem"
        />
        <div id="code-problem" aria-live="polite">
          {error && <p className="form-error">{error}</p>}
          {status && <p className="form-status">{status}</p>}
        </div>
        <button
          className="button button-navy"
          disabled={busy || code.length !== 6}
        >
          {busy ? "Signing you in…" : "Sign in"}
        </button>
        <div className="auth-choices">
          <button
            type="button"
            className="text-link"
            disabled={busy || wait > 0}
            onClick={() => void request(address, true)}
          >
            {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
          </button>
          <button
            type="button"
            className="text-link"
            disabled={busy}
            onClick={() => {
              setSent(false);
              setError("");
              setStatus("");
            }}
          >
            Use a different email
          </button>
        </div>
      </form>
    );

  return (
    <form
      key="address"
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        const mail = address.trim().toLowerCase();
        setAddress(mail);
        void request(mail);
      }}
    >
      <h2>{title}</h2>
      <p className="admin-hint">{intro}</p>
      <label>
        Email address
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          aria-describedby={unlisted ? "not-listed" : undefined}
          required
        />
      </label>
      {unlisted && (
        <div className="form-error" id="not-listed" role="alert">
          <strong>You are not on the invite list</strong>
          <p>
            <span className="not-listed-address">{unlisted}</span> was never
            added, so no code was sent. Check the spelling, or contact the IT
            admin at <a href={`mailto:${HELP}`}>{HELP}</a>.
          </p>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-navy" disabled={busy}>
        {busy ? "Sending…" : "Email me a code"}
      </button>
      {googleEnabled() && (
        <>
          <div className="auth-divider">
            <span>or</span>
          </div>
          <GoogleButton />
        </>
      )}
    </form>
  );
}
