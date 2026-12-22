"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { homeFor } from "@/lib/portal-home";
export function AuthForm({
  initial = "login",
  notice = "",
}: {
  initial?: "login" | "password";
  notice?: string;
}) {
  const [mode, setMode] = useState<string>(initial),
    [message, setMessage] = useState(notice),
    [busy, setBusy] = useState(false);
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
          throw new Error(
            error.code === "invalid_credentials"
              ? "That email and password do not match."
              : "Sign-in is unavailable right now. Please try again in a moment.",
          );
        const { data: role } = await db.rpc("my_role");
        if (!role) {
          await db.auth.signOut({ scope: "local" });
          throw new Error("This account does not have active platform access.");
        }
        router.replace(homeFor(role));
        router.refresh();
      } else if (mode === "recovery") {
        const { error } = await db.auth.resetPasswordForEmail(
          String(data.get("email")),
          { redirectTo: `${window.location.origin}/auth/recovery` },
        );
        if (error) throw error;
        setMessage(
          "If an authorised account exists, a password recovery email will be sent.",
        );
      } else {
        const password = String(data.get("password"));
        if (password !== data.get("confirm"))
          throw new Error("The passwords do not match.");
        const { error } = await db.auth.updateUser({ password });
        if (error) throw error;
        const { data: role } = await db.rpc("my_role");
        router.replace(homeFor(role));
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
  return (
    <form className="form" onSubmit={action}>
      <h2>
        {mode === "login"
          ? "School portal sign-in"
          : mode === "recovery"
            ? "Recover your account"
            : "Set your password"}
      </h2>
      <>
        {mode !== "password" && (
          <label>
            School account email
            <input type="email" name="email" autoComplete="username" required />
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
              : "Save password"}
      </button>
      {mode === "login" && (
        <>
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
    </form>
  );
}
