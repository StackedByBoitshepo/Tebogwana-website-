"use client";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

type Setup = { id: string; qr: string; secret: string; uri: string };

export function MfaForm() {
  const [factor, setFactor] = useState<string | null>(null),
    [setup, setSetup] = useState<Setup | null>(null),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false),
    [error, setError] = useState("");

  // Ask first whether this person already has an authenticator, so nobody who
  // has one is offered the set-up steps, and nobody without one is asked for a
  // code they cannot have.
  useEffect(() => {
    let active = true;
    void browserClient()
      .auth.mfa.listFactors()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) window.location.replace("/login");
        else
          setFactor(
            data.totp.find((item) => item.status === "verified")?.id || "",
          );
      })
      .catch(() => {
        if (active)
          setError("We could not reach the sign-in service. Reload the page.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function begin() {
    setBusy(true);
    setError("");
    try {
      const db = browserClient();
      const { data: found, error: listError } = await db.auth.mfa.listFactors();
      if (listError) throw listError;
      for (const pending of found.all.filter(
        (item) =>
          item.factor_type === "totp" &&
          item.status === "unverified" &&
          item.friendly_name === "Tebogwana staff",
      ))
        await db.auth.mfa.unenroll({ factorId: pending.id });
      const { data, error } = await db.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Tebogwana staff",
        issuer: "Tebogwana",
      });
      if (error) throw error;
      setSetup({
        id: data.id,
        qr: data.totp.qr_code,
        secret: data.totp.secret,
        uri: data.totp.uri,
      });
    } catch {
      setError("We could not start the set-up. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(value: string) {
    const id = factor || setup?.id;
    if (!id) return;
    setBusy(true);
    setError("");
    const { error } = await browserClient()
      .auth.mfa.challengeAndVerify({ factorId: id, code: value })
      .catch(() => ({ error: true }));
    if (error) {
      setError(
        "That code did not work. Wait for the app to show a new one, then try again.",
      );
      setCode("");
      setBusy(false);
      return;
    }
    window.location.assign("/admin");
  }

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void verify(code);
      }}
    >
      <h2>{factor ? "One more step" : "Protect your account"}</h2>
      <p className="admin-hint">
        {factor
          ? "Open your authenticator app and enter the six-digit code for Tebogwana."
          : "Your role can publish and see private records, so it needs a second step. You set this up once, and it takes about two minutes."}
      </p>

      {factor === "" && !setup && (
        <>
          <ol className="mfa-steps">
            <li>
              Install an authenticator app on your phone, such as Google
              Authenticator or Microsoft Authenticator.
            </li>
            <li>Come back here and choose the button below.</li>
          </ol>
          <button
            type="button"
            className="button button-navy"
            disabled={busy}
            onClick={begin}
          >
            {busy ? "Preparing…" : "I have the app, continue"}
          </button>
        </>
      )}

      {setup && (
        <div className="mfa-setup">
          <p>
            <strong>On a computer?</strong> In the app, add an account and scan
            this square.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="mfa-qr"
            src={setup.qr}
            alt="QR code for your authenticator app"
          />
          <p>
            <strong>On your phone?</strong>{" "}
            <a href={setup.uri}>Open it in your authenticator app</a>, or add an
            account by hand with this key:
          </p>
          <div className="mfa-key">
            <code>{setup.secret}</code>
            <button
              type="button"
              className="button button-outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(setup.secret);
                  setCopied(true);
                } catch {
                  setError("Copying is blocked here. Select the key instead.");
                }
              }}
            >
              {copied ? "Copied" : "Copy key"}
            </button>
          </div>
        </div>
      )}

      {(factor || setup) && (
        <>
          <label>
            Six-digit code from the app
            <input
              className="invite-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => {
                const digits = event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 6);
                setCode(digits);
                if (digits.length === 6 && digits !== code && !busy)
                  void verify(digits);
              }}
              autoFocus={Boolean(factor)}
              required
            />
          </label>
          <button
            className="button button-navy"
            disabled={busy || code.length !== 6}
          >
            {busy ? "Checking…" : "Continue"}
          </button>
        </>
      )}
      {factor === null && !error && <p role="status">Checking your account…</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="auth-choices">
        <button
          className="text-link"
          type="button"
          onClick={async () => {
            await browserClient().auth.signOut({ scope: "local" });
            window.location.assign("/login");
          }}
        >
          Sign out
        </button>
      </div>
    </form>
  );
}
