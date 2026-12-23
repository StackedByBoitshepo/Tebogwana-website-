"use client";
import { useRef, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { accept } from "@/lib/files";
import { dataUrl, readyFile } from "@/lib/photo";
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
  const [preview, setPreview] = useState("");
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  function choose(next: File | null) {
    setFile(next);
    setPreview("");
    setProblem("");
    onPick?.(next);
    if (!next) {
      if (input.current) input.current.value = "";
      return;
    }
    void readyFile(next, mimes)
      .catch(() => ({
        problem: "That file could not be read. Choose it again.",
      }))
      .then(async (found) => {
        const shown =
          !("problem" in found) && found.mime.startsWith("image/")
            ? await dataUrl(found.content).catch(() => "")
            : "";
        // Something else may have been chosen in the meantime.
        const now = input.current?.files?.[0];
        if (now?.name !== next.name || now.size !== next.size) return;
        if (!("problem" in found)) return setPreview(shown);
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
        {preview ? (
          <img src={preview} alt="The photo you chose" />
        ) : (
          <Paperclip size={18} aria-hidden="true" />
        )}
        <span>
          <strong>{file ? file.name : label}</strong>
          <small>
            {file
              ? `${fileSize(file.size)}. Tap to choose another.`
              : mimes.includes("application/pdf")
                ? "PDF, Word, PowerPoint, Excel or a photo, up to 20 MB"
                : mimes.includes("video/mp4")
                  ? "A photo or an MP4 video, up to 20 MB"
                  : "A photo from your phone or computer (JPG, PNG or WebP)"}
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
