"use client";
import { useEffect, useRef } from "react";
import { findCode, nextDigits } from "@/lib/six-digits";

/** One box for a six-digit code, used by both sign-in steps. */
export function CodeField({
  label,
  value,
  onChange,
  onComplete,
  busy,
  focus = false,
  describedBy,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onComplete: (value: string) => void;
  busy: boolean;
  focus?: boolean;
  describedBy?: string;
}) {
  const field = useRef<HTMLInputElement>(null);

  // Ready to type in when it appears, and again once a refused code is cleared.
  useEffect(() => {
    if (focus && !busy && !value) field.current?.focus();
  }, [focus, busy, value]);

  function accept(digits: string) {
    if (busy) return;
    onChange(digits);
    // Go straight in once all six are there.
    if (digits.length === 6 && digits !== value) onComplete(digits);
  }

  return (
    <label>
      {label}
      <input
        ref={field}
        className="invite-code"
        name="one-time-code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        // Password managers must not put a saved address in here.
        data-1p-ignore
        data-bwignore
        data-lpignore="true"
        value={value}
        // A pasted code replaces whatever is in the box, wherever the cursor is.
        onPaste={(event) => {
          const pasted = findCode(event.clipboardData.getData("text"));
          if (!pasted) return;
          event.preventDefault();
          accept(pasted);
        }}
        onChange={(event) => accept(nextDigits(event.target.value, value))}
        aria-describedby={describedBy}
        required
      />
    </label>
  );
}
