"use client";

import Link from "next/link";
import { useState } from "react";

type Stage = "email" | "code" | "done";

export function InviteForm() {
  const [stage, setStage] = useState<Stage>("email");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [existing, setExisting] = useState(false);
  const [passwordSet, setPasswordSet] = useState(false);
  const [code, setCode] = useState("");

  async function send(body: Record<string, unknown>) {
    const response = await fetch("/api/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new Error(result.error || "That did not work. Please try again.");
    return result;
  }

  async function requestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const mail = String(new FormData(event.currentTarget).get("email") || "")
      .trim()
      .toLowerCase();
    try {
      await send({ action: "request", email: mail });
      setAddress(mail);
      setCode("");
      setStage("code");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function redeem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") || "");
    const confirm = String(data.get("confirm") || "");
    if (password && password !== confirm) {
      setError("The passwords do not match.");
      setBusy(false);
      return;
    }
    try {
      const result = await send({
        action: "redeem",
        email: address,
        code,
        password,
      });
      // The code has just been proved, so there is no reason to ask for a
      // password on the next page as well. Spend the token and land in the
      // workspace signed in.
      if (typeof result.signIn === "string" && result.signIn) {
        window.location.assign(
          `/auth/confirm?type=magiclink&token_hash=${encodeURIComponent(result.signIn)}`,
        );
        return;
      }
      setExisting(Boolean(result.existingAccount));
      setPasswordSet(Boolean(result.passwordSet));
      setStage("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (stage === "done")
    return (
      <div className="form">
        <h2>You are set up.</h2>
        <p className="form-status" role="status">
          {existing && !passwordSet
            ? "School access has been added to your existing account. Sign in with the password you already use."
            : "Your account is ready. Sign in with the password you just chose."}
        </p>
        <p className="admin-hint">
          Administrators are asked to enrol an authenticator app the first time
          they sign in.
        </p>
        <Link className="button button-navy" href="/login">
          Go to sign-in
        </Link>
      </div>
    );

  if (stage === "code")
    return (
      <form className="form" onSubmit={redeem}>
        <h2>Enter your code</h2>
        {/* The browser looks for somewhere to put the account name, and
            without this it picks the first text box it sees, which is the
            code. Giving it a real username field keeps the code box clear. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={address}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            border: 0,
            overflow: "hidden",
            clipPath: "inset(50%)",
            whiteSpace: "nowrap",
          }}
        />
        <p className="admin-hint">
          If <strong>{address}</strong> is on the school&apos;s invitation list,
          a six-digit code is on its way from OmnitechWorks. It lasts fifteen
          minutes.
        </p>
        <label>
          Six-digit code
          <input
            className="invite-code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            // The code is shown spaced in the email, so a paste arrives as
            // "899 255". Holding the value here keeps the digits and drops
            // anything else, including whatever the browser tries to fill in.
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            autoFocus
            required
          />
        </label>
        <label>
          Choose a password
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
          />
          <small>
            At least 12 characters. If you already sign in to Braintiq with a
            password, leave both boxes empty and keep the one you have. If you
            sign in with Google, choose a password here for the portal.
          </small>
        </label>
        <label>
          Confirm password
          <input
            type="password"
            name="confirm"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-navy" disabled={busy}>
          {busy ? "Checking…" : "Activate my account"}
        </button>
        <button
          type="button"
          className="text-link"
          onClick={() => {
            setStage("email");
            setError("");
          }}
        >
          Use a different address
        </button>
      </form>
    );

  return (
    <form className="form" onSubmit={requestCode}>
      <h2>Accept your invitation</h2>
      <p className="admin-hint">
        Enter the address the school invited. We will email you a one-time code.
      </p>
      <label>
        School account email
        <input type="email" name="email" autoComplete="username" required />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-navy" disabled={busy}>
        {busy ? "Sending…" : "Email me a code"}
      </button>
    </form>
  );
}
