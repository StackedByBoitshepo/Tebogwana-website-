"use client";
import { useEffect, useRef, useState } from "react";
type Reply = { status: string; reply: string; updated_at: string };
export function SpeakUpForm({ enabled }: { enabled: boolean }) {
  const [mode, setMode] = useState<"report" | "check">("report"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [reference, setReference] = useState(""),
    [reply, setReply] = useState<Reply | null>(null);
  const pending = useRef<AbortController | null>(null),
    form = useRef<HTMLFormElement>(null);
  function exit() {
    pending.current?.abort();
    form.current?.reset();
    setReference("");
    setReply(null);
    window.location.replace("https://www.google.com/");
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") exit();
    }
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      pending.current?.abort();
    };
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setReply(null);
    setBusy(true);
    const data = new FormData(e.currentTarget);
    const controller = new AbortController();
    pending.current = controller;
    try {
      const response = await fetch("/api/speak-up", {
        method: mode === "report" ? "POST" : "PUT",
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
        headers:
          mode === "check" ? { "Content-Type": "application/json" } : undefined,
        body:
          mode === "report"
            ? data
            : JSON.stringify({ reference: data.get("reference") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (mode === "report") {
        setReference(result.reference);
        form.current?.reset();
      } else setReply(result);
    } catch (error) {
      if (!controller.signal.aborted)
        setMessage(
          error instanceof Error
            ? error.message
            : "The service is unavailable. Speak to a trusted adult.",
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="button quick-exit" type="button" onClick={exit}>
        Quick exit ↗ <span className="sr-only">Leave this page for Google</span>
      </button>
      <p className="safety-warning">
        <strong>If you&apos;re in danger, tell a trusted adult now.</strong>
        <br />
        This form is not an emergency service. Do not wait for an online reply.
      </p>
      <div className="safety-contacts">
        <a href="tel:112">Emergency · 112</a>
        <a href="tel:10111">Police · 10111</a>
        <a href="tel:116">Childline · 116</a>
      </div>
      <p className="caption">
        Quick exit (or Escape) leaves this page, but does not erase browser
        history. Use a safe device if someone may monitor yours.
      </p>
      <div className="community-columns">
        <div>
          {!enabled && (
            <section className="community-form">
              <h2>Talk to someone today.</h2>
              <p>
                Reporting on this page is not open yet, so please do not wait
                for it. You can:
              </p>
              <ul className="speak-options">
                <li>Tell a teacher, parent or another adult you trust.</li>
                <li>
                  Call Childline on <a href="tel:116">116</a>. It is free, day
                  and night, and you do not have to give your name.
                </li>
                <li>
                  In danger now? Call <a href="tel:112">112</a>.
                </li>
              </ul>
            </section>
          )}
          {enabled && (
            <div className="segmented" aria-label="Speak Up options">
              <button
                type="button"
                aria-pressed={mode === "report"}
                onClick={() => {
                  setMode("report");
                  setMessage("");
                  setReply(null);
                }}
              >
                Make a report
              </button>
              <button
                type="button"
                aria-pressed={mode === "check"}
                onClick={() => {
                  setMode("check");
                  setMessage("");
                }}
              >
                Check for a reply
              </button>
            </div>
          )}
          {reference && (
            <section className="reference-receipt" role="status">
              <h2>Your report has been saved.</h2>
              <p>
                Keep this code somewhere safe. Anyone with it can read the
                school&apos;s reply. We cannot recover a lost code.
              </p>
              <code>{reference}</code>
              <button
                type="button"
                className="button button-outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(reference);
                    setMessage(
                      "Reference copied. Clear your clipboard after storing it safely.",
                    );
                  } catch {
                    setMessage("Select the code and copy it manually.");
                  }
                }}
              >
                Copy reference
              </button>
            </section>
          )}
          {enabled && (
            <form
              className="form community-form"
              ref={form}
              onSubmit={submit}
              autoComplete="off"
            >
              {mode === "report" ? (
                <>
                  <label>
                    Type of incident
                    <select name="incident_type" required>
                      <option value="">Choose an incident type</option>
                      <option value="physical">Physical bullying</option>
                      <option value="verbal">Verbal bullying</option>
                      <option value="cyberbullying">Cyberbullying</option>
                      <option value="other">Other concern</option>
                    </select>
                  </label>
                  <label>
                    Where did it happen?
                    <input name="location" required maxLength={300} />
                  </label>
                  <label>
                    When did it happen?
                    <input
                      name="happened"
                      required
                      maxLength={200}
                      placeholder="Approximate date or time is OK"
                    />
                  </label>
                  <label>
                    Who was involved? (optional)
                    <textarea
                      name="involved"
                      maxLength={1000}
                      rows={2}
                      aria-describedby="involved-help"
                    />
                  </label>
                  <p id="involved-help" className="caption">
                    Use roles or descriptions where possible. Include
                    identifying details only if necessary to explain the
                    concern.
                  </p>
                  <label>
                    What happened?
                    <textarea
                      name="description"
                      required
                      minLength={10}
                      maxLength={6000}
                      rows={7}
                    />
                  </label>
                  <label>
                    Photo or screenshot (optional)
                    <input
                      name="photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-describedby="photo-help"
                    />
                  </label>
                  <p id="photo-help" className="caption">
                    JPG, PNG or WebP, up to 2 MB. Avoid images showing your
                    name, account, face or other unnecessary identifying
                    details. Image metadata is removed before saving.
                  </p>
                  <div hidden aria-hidden="true">
                    <label>
                      Leave blank
                      <input name="website" tabIndex={-1} />
                    </label>
                  </div>
                </>
              ) : (
                <label>
                  Your private reference code
                  <input
                    name="reference"
                    required
                    minLength={37}
                    maxLength={37}
                    spellCheck={false}
                    autoCapitalize="none"
                    placeholder="TESS-…"
                  />
                </label>
              )}
              <button className="button button-navy" disabled={busy}>
                {busy
                  ? "Please wait…"
                  : mode === "report"
                    ? "Send report"
                    : "Check for a reply"}
              </button>
              {message && <p role="status">{message}</p>}
            </form>
          )}
          {reply && (
            <section className="reference-receipt" role="status">
              <h2>{reply.status}</h2>
              <p className="preserve-lines">
                {reply.reply ||
                  "No reply has been posted yet. If you need help now, tell a trusted adult."}
              </p>
            </section>
          )}
        </div>
        {enabled && (
          <aside className="prose">
            <h2>A space to speak.</h2>
            <p>
              You do not need an account. This form does not ask for your name,
              email or contact details. The application does not record your IP
              address or attach your signed-in account to a report.
            </p>
            <p>
              A small, designated school safety team can read reports. Only the
              status and their reply can be retrieved with your private code.
            </p>
            <p>
              What you write or upload may still identify you or someone else.
              Share only what is needed. The companies that run the internet
              connection and website may keep technical records of visits.
            </p>
            <p>
              <a href="/policies">School policies</a> ·{" "}
              <a href="/privacy">Privacy information</a>
            </p>
            <p className="caption">
              A report does not guarantee an immediate response.
            </p>
          </aside>
        )}
      </div>
    </>
  );
}
