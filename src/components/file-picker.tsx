"use client";
import { useRef, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { accept, inspectFile } from "@/lib/files";
import { fileSize } from "@/lib/portal-words";

// One box for choosing a file, used wherever something can be attached. It
// checks the file as soon as it is chosen, so a wrong one is caught before
// the rest of the form has been filled in.
export function FilePicker({
  name,
  label,
  mimes,
  onPick,
}: {
  name: string;
  label: string;
  mimes: string[];
  onPick?: (file: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  function choose(next: File | null) {
    setFile(next);
    setProblem("");
    onPick?.(next);
    if (!next) {
      if (input.current) input.current.value = "";
      return;
    }
    void inspectFile(next, mimes)
      .catch(() => ({
        problem: "That file could not be read. Choose it again.",
      }))
      .then((found) => {
        if (
          !("problem" in found) ||
          input.current?.files?.[0]?.name !== next.name
        )
          return;
        choose(null);
        setProblem(found.problem);
      });
  }
  return (
    <div className="file-pick-wrap">
      <label
        className={`file-pick${over ? " over" : ""}${file ? " chosen" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          if (!input.current || !event.dataTransfer.files.length) return;
          input.current.files = event.dataTransfer.files;
          choose(input.current.files?.[0] || null);
        }}
      >
        <Paperclip size={18} aria-hidden="true" />
        <span>
          <strong>{file ? file.name : label}</strong>
          <small>
            {file
              ? `${fileSize(file.size)}. Tap to choose another.`
              : mimes.includes("application/pdf")
                ? "PDF, Word, PowerPoint, Excel or a photo, up to 20 MB"
                : "A photo or an MP4 video, up to 20 MB"}
          </small>
        </span>
        <input
          ref={input}
          type="file"
          name={name}
          accept={accept(mimes)}
          onChange={(event) => choose(event.target.files?.[0] || null)}
        />
      </label>
      {file && (
        <button
          type="button"
          className="file-pick-clear"
          onClick={() => choose(null)}
        >
          <X size={16} aria-hidden="true" />
          <span className="sr-only">Take off {file.name}</span>
        </button>
      )}
      {problem && (
        <p className="form-error" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
