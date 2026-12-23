"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { askFirst } from "@/lib/ask-first";
import { askServer } from "@/lib/send-file";
import { MaterialForm, type Material } from "./material-form";

// Change or remove something already shared. Shown to whoever shared it and to
// administrators; the server and the database check that again.
export function MaterialActions({ item }: { item: Material }) {
  const [busy, setBusy] = useState(false),
    [editing, setEditing] = useState(false),
    [error, setError] = useState("");
  const router = useRouter();
  async function remove() {
    if (
      !(await askFirst(
        `Remove "${item.title}"? Learners and parents will no longer see it. This cannot be undone.`,
        "Remove",
      ))
    )
      return;
    setBusy(true);
    setError("");
    try {
      await askServer(`/api/portal/materials/${item.id}`, "DELETE", {});
      router.push("/portal?removed=1");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "It was not removed.");
      setBusy(false);
    }
  }
  if (editing)
    return (
      <div className="material-edit">
        <MaterialForm item={item} onDone={() => setEditing(false)} />
      </div>
    );
  return (
    <>
      <button
        type="button"
        className="button button-outline"
        disabled={busy}
        onClick={() => setEditing(true)}
      >
        Edit<span className="sr-only"> {item.title}</span>
      </button>
      <button
        type="button"
        className="button button-outline"
        disabled={busy}
        onClick={remove}
      >
        {busy ? "Removing…" : "Remove"}
        <span className="sr-only"> {item.title}</span>
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
