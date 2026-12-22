"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AccountForm({ name, shown }: { name: string; shown: string }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const router = useRouter();
  return (
    <form
      className="form account-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("name");
        setBusy(true);
        setError("");
        setSaved(false);
        try {
          const response = await fetch("/api/portal/account", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: value }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok)
            throw new Error(data.error || "Your name was not saved.");
          setSaved(true);
          router.refresh();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Your name was not saved.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Your name
        <input
          name="name"
          defaultValue={name}
          minLength={2}
          maxLength={120}
          autoComplete="name"
          required
        />
        {shown && <small>{shown}</small>}
      </label>
      <button className="button button-navy" disabled={busy}>
        {busy ? "Saving…" : "Save name"}
      </button>
      <div aria-live="polite">
        {saved && <p className="form-status">Name saved.</p>}
        {error && <p className="form-error">{error}</p>}
      </div>
    </form>
  );
}
