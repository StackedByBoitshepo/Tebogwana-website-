"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { documentMimes } from "@/lib/files";
import { askServer, sendFile } from "@/lib/send-file";
import { FilePicker } from "./file-picker";

export type Material = {
  id: string;
  title: string;
  description: string;
  grade: number;
  subject: string;
  term: number;
  kind: string;
  link_url: string | null;
  path: string | null;
};
const kinds = ["Notes", "Past paper", "Assignment", "Homework", "Timetable"];

// The same form shares something new and corrects something already shared.
export function MaterialForm({
  item,
  onDone,
}: {
  item?: Material;
  onDone?: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [round, setRound] = useState(0);
  const sent = useRef({ key: "", path: "" });
  const router = useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { file, ...value } = Object.fromEntries(data);
      let path: string | undefined;
      if (file instanceof File && file.name) {
        const key = [file.name, file.size, file.lastModified].join("|");
        if (sent.current.key !== key)
          sent.current = {
            key,
            path: (
              await sendFile(file, documentMimes, {
                url: "/api/portal/files",
                value: { place: "library" },
              })
            ).path,
          };
        path = sent.current.path;
      }
      if (!path && !item?.path && !value.link_url)
        throw new Error("Add a file or a link.");
      await askServer(
        item ? `/api/portal/materials/${item.id}` : "/api/portal/materials",
        item ? "PATCH" : "POST",
        { ...value, path },
      );
      sent.current = { key: "", path: "" };
      setMessage("Shared. Learners and parents in that grade can see it now.");
      setRound((n) => n + 1);
      router.refresh();
      onDone?.();
    } catch (e) {
      // The server throws an upload away when it refuses it, so the next try
      // has to send the file again.
      sent.current = { key: "", path: "" };
      setError(e instanceof Error ? e.message : "That did not save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form material-form" onSubmit={submit} key={round}>
      <label className="full">
        Title
        <input
          name="title"
          required
          maxLength={200}
          defaultValue={item?.title}
          placeholder="Forces and motion notes"
        />
      </label>
      <label>
        Grade
        <select name="grade" required defaultValue={item?.grade}>
          {[8, 9, 10, 11, 12].map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </label>
      <label>
        Term
        <select name="term" defaultValue={item?.term}>
          {[1, 2, 3, 4].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Subject
        <input
          name="subject"
          required
          maxLength={120}
          defaultValue={item?.subject}
        />
      </label>
      <label>
        What is it?
        <select name="kind" defaultValue={item?.kind}>
          {kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <div className="full">
        <FilePicker
          name="file"
          label={item?.path ? "Replace the file" : "Choose a file"}
          mimes={documentMimes}
        />
      </div>
      <label className="full">
        {item ? "Link" : "Or share a link"}
        <input
          name="link_url"
          inputMode="url"
          autoCapitalize="none"
          maxLength={2000}
          defaultValue={item?.link_url || ""}
          placeholder="www.example.co.za"
        />
      </label>
      <label className="full">
        Instructions or due date (optional)
        <textarea
          name="description"
          rows={3}
          maxLength={4000}
          defaultValue={item?.description}
        />
      </label>
      {error && (
        <p role="alert" className="form-error full">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="form-status full">
          {message}
        </p>
      )}
      <div className="form-actions full">
        {item && (
          <button
            type="button"
            className="button button-outline"
            disabled={busy}
            onClick={onDone}
          >
            Cancel
          </button>
        )}
        <button className="button button-navy" disabled={busy}>
          {busy ? "Saving…" : item ? "Save changes" : "Share with the grade"}
        </button>
      </div>
    </form>
  );
}
