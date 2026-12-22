"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function MaterialUpload() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/portal/materials", {
        method: "POST",
        body: new FormData(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage("Shared. Learners and parents in that grade can see it now.");
      form.reset();
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Upload unavailable.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="community-note" id="upload">
      <h2>Share learning material</h2>
      <p>
        PDF only, up to 3 MB. Materials are available to approved accounts for
        the selected grade. Upload only school-authorised documents without
        unnecessary learner information.
      </p>
      <form className="form community-form" onSubmit={submit}>
        <label>
          Title
          <input name="title" required maxLength={200} />
        </label>
        <label>
          Grade
          <select name="grade" required>
            {[8, 9, 10, 11, 12].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <input name="subject" required maxLength={120} />
        </label>
        <label>
          Term
          <select name="term">
            {[1, 2, 3, 4].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Material type
          <select name="kind">
            {["Notes", "Past paper", "Assignment", "Homework", "Timetable"].map(
              (k) => (
                <option key={k}>{k}</option>
              ),
            )}
          </select>
        </label>
        <label>
          Instructions / due date
          <textarea name="description" rows={3} maxLength={4000} />
        </label>
        <label>
          PDF document
          <input name="file" type="file" accept="application/pdf" required />
        </label>
        <button className="button button-navy" disabled={busy}>
          {busy ? "Uploading…" : "Share with the grade"}
        </button>
        {message && <p role="status">{message}</p>}
      </form>
    </section>
  );
}
