"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function MaterialRemove({ id, title }: { id: string; title: string }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const router = useRouter();
  return (
    <>
      <button
        type="button"
        className="button button-outline"
        disabled={busy}
        onClick={async () => {
          if (
            !window.confirm(
              `Remove "${title}"? Learners and parents will no longer see it. This cannot be undone.`,
            )
          )
            return;
          setBusy(true);
          setError("");
          try {
            const response = await fetch(`/api/portal/materials/${id}`, {
              method: "DELETE",
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok)
              throw new Error(data.error || "It was not removed.");
            router.push("/portal?removed=1");
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "It was not removed.");
            setBusy(false);
          }
        }}
      >
        {busy ? "Removing…" : "Remove"}
        <span className="sr-only"> {title}</span>
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
