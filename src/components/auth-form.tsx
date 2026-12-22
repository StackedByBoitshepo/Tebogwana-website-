"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { sharedAuth } from "@/lib/supabase/school";
export function AuthForm({
  initial = "login",
}: {
  initial?: "login" | "mfa" | "password";
}) {
  const [mode, setMode] = useState<string>(initial),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [qr, setQr] = useState(""),
    [factor, setFactor] = useState("");
  const router = useRouter();
  async function action(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setBusy(true);
    const data = new FormData(e.currentTarget);
    const db = browserClient();
    try {
      if (mode === "login") {
        const { error } = await db.auth.signInWithPassword({
          email: String(data.get("email")),
          password: String(data.get("password")),
        });
        if (error)
          // Saying "check your credentials" for every failure sends people to
          // look at the one thing that may be fine. A refused captcha and an
          // address that has only ever signed in through Google are both
          // common here, and neither is a wrong password.
          throw new Error(
            error.code === "captcha_failed"
              ? "Sign-in with a password is not available on this site yet. Use Continue with Google, or accept your invitation again to be signed in."
              : error.code === "invalid_credentials"
                ? "That email and password do not match. If you normally sign in with Google, use Continue with Google."
                : error.message ||
                  "Sign-in failed. Please try again in a moment.",
          );
        const { data: role } = await db.rpc("my_role");
        if (!role) {
          if (sharedAuth()) {
            router.replace("/register");
            router.refresh();
            return;
          }
          await db.auth.signOut({ scope: "local" });
          throw new Error("This account does not have active platform access.");
        }
        if (["educator", "learner", "parent"].includes(role)) {
          router.replace(role === "educator" ? "/admin" : "/portal");
          router.refresh();
        } else setMode("mfa");
      } else if (mode === "recovery") {
        const { error } = await db.auth.resetPasswordForEmail(
          String(data.get("email")),
          { redirectTo: `${window.location.origin}/auth/recovery` },
        );
        if (error) throw error;
        setMessage(
          "If an authorised account exists, a password recovery email will be sent.",
        );
      } else if (mode === "password") {
        const password = String(data.get("password"));
        if (password !== data.get("confirm"))
          throw new Error("The passwords do not match.");
        const { error } = await db.auth.updateUser({ password });
        if (error) throw error;
        router.replace("/portal");
        router.refresh();
      } else {
        let id = factor;
        if (!id) {
          const { data, error } = await db.auth.mfa.listFactors();
          if (error) throw error;
          id = data.totp.find((f) => f.status === "verified")?.id || "";
        }
        if (!id) throw new Error("Set up your authenticator first.");
        const { error } = await db.auth.mfa.challengeAndVerify({
          factorId: id,
          code: String(data.get("code")),
        });
        if (error)
          throw new Error(
            "Verification failed. Please use a current six-digit code.",
          );
        router.replace("/admin");
        router.refresh();
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Authentication is unavailable.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function withGoogle() {
    setMessage("");
    setBusy(true);
    try {
      const { error } = await browserClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      // The browser is on its way to Google, so leave the button disabled
      // rather than letting a second click start the flow again.
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Google sign-in is unavailable. Use your email and password.",
      );
      setBusy(false);
    }
  }

  async function enroll() {
    setBusy(true);
    setMessage("");
    try {
      const db = browserClient();
      const { data: factors, error: listError } =
        await db.auth.mfa.listFactors();
      if (listError) throw listError;
      if (factors.totp.some((f) => f.status === "verified")) {
        setMessage(
          "An authenticator is already enrolled. Enter its current code below.",
        );
        return;
      }
      for (const pending of factors.all.filter(
        (f) => f.factor_type === "totp" && f.status === "unverified",
      ))
        await db.auth.mfa.unenroll({ factorId: pending.id });
      const { data, error } = await db.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Tebogwana staff",
        issuer: "Tebogwana",
      });
      if (error) throw error;
      setFactor(data.id);
      setQr(data.totp.qr_code);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to enrol.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={action}>
      <h2>
        {mode === "login"
          ? "School portal sign-in"
          : mode === "recovery"
            ? "Recover your account"
            : mode === "password"
              ? "Set your password"
              : "Two-factor verification"}
      </h2>
      {mode === "mfa" ? (
        <>
          <p className="admin-hint">
            Administrators must verify with an authenticator app before
            accessing school records.
          </p>
          {qr ? (
            <img
              className="mfa-qr"
              src={qr}
              alt="Scan this QR code with your authenticator app"
            />
          ) : (
            <button
              type="button"
              className="button button-outline"
              disabled={busy}
              onClick={enroll}
            >
              Set up an authenticator
            </button>
          )}
          <label>
            Six-digit authentication code
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              minLength={6}
              maxLength={6}
              required
            />
          </label>
        </>
      ) : (
        <>
          {mode !== "password" && (
            <label>
              School account email
              <input
                type="email"
                name="email"
                autoComplete="username"
                required
              />
            </label>
          )}
          {mode !== "recovery" && (
            <label>
              {mode === "password" ? "New password" : "Password"}
              <input
                type="password"
                name="password"
                autoComplete={
                  mode === "password" ? "new-password" : "current-password"
                }
                required
                minLength={mode === "password" ? 12 : 1}
                maxLength={128}
              />
            </label>
          )}
          {mode === "password" && (
            <label>
              Confirm password
              <input
                type="password"
                name="confirm"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
              />
            </label>
          )}
        </>
      )}
      {message && (
        <div
          className={mode === "recovery" ? "form-status" : "form-error"}
          role="status"
        >
          {message}
        </div>
      )}
      <button className="button button-navy" disabled={busy}>
        {busy
          ? "Please wait…"
          : mode === "login"
            ? "Sign in securely"
            : mode === "recovery"
              ? "Send recovery link"
              : mode === "password"
                ? "Save password"
                : "Verify & continue"}
      </button>
      {mode === "login" && (
        <>
          <div className="auth-divider">
            <span>or</span>
          </div>
          <button
            className="button button-google"
            type="button"
            onClick={withGoogle}
            disabled={busy}
          >
            <svg viewBox="0 0 18 18" aria-hidden="true" focusable="false">
              <path
                fill="#4285F4"
                d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
              />
              <path
                fill="#34A853"
                d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
              />
              <path
                fill="#FBBC05"
                d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"
              />
              <path
                fill="#EA4335"
                d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
              />
            </svg>
            Continue with Google
          </button>
          <button
            className="text-link"
            type="button"
            onClick={() => {
              setMode("recovery");
              setMessage("");
            }}
          >
            Forgot your password?
          </button>
        </>
      )}
      {mode === "recovery" && (
        <button
          className="text-link"
          type="button"
          onClick={() => {
            setMode("login");
            setMessage("");
          }}
        >
          ← Back to sign-in
        </button>
      )}
      {mode === "mfa" && (
        <button
          className="text-link"
          type="button"
          onClick={async () => {
            await browserClient().auth.signOut({ scope: "local" });
            setMode("login");
          }}
        >
          Sign out
        </button>
      )}
    </form>
  );
}
