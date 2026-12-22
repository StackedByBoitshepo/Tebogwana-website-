"use client";
import Script from "next/script";
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { schoolContact } from "@/lib/school-contact";
declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: Record<string, unknown>,
      ) => string;
      reset: (id: string) => void;
    };
  }
}
export function ContactForm() {
  const [token, setToken] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [success, setSuccess] = useState(false);
  const widget = useRef<HTMLDivElement>(null),
    widgetId = useRef("");
  const ready = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  );
  function render() {
    if (widget.current && !widgetId.current && window.turnstile)
      widgetId.current = window.turnstile.render(widget.current, {
        sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
        action: "contact",
        callback: (value: string) => setToken(value),
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
      });
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const form = e.currentTarget;
    const values = new FormData(form);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          email: values.get("email"),
          subject: values.get("subject"),
          message: values.get("message"),
          website: values.get("website"),
          consent: values.get("consent") === "on",
          token,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setSuccess(true);
      setMessage(
        `Your enquiry has been saved. Reference: ${json.reference}. The school administration can review it securely.`,
      );
      form.reset();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit. Please try again.",
      );
    } finally {
      setBusy(false);
      setToken("");
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
    }
  }
  if (!ready)
    return (
      <div className="form contact-direct">
        <h2>Contact us directly</h2>
        <p>
          Phone or email the school office. Sending a message from this page is
          not available yet.
        </p>
        <a
          className="button button-navy"
          href={`tel:${schoolContact.telephoneLink}`}
        >
          Call {schoolContact.telephone}
        </a>
        <a
          className="button button-outline"
          href={`mailto:${schoolContact.email}`}
        >
          Email the school
        </a>
      </div>
    );
  return (
    <form className="form" onSubmit={submit}>
      <label>
        Full name
        <input
          name="name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={120}
        />
      </label>
      <label>
        Email address
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </label>
      <label>
        Subject
        <input name="subject" required minLength={3} maxLength={200} />
      </label>
      <label>
        Your message
        <textarea name="message" required minLength={10} maxLength={5000} />
      </label>
      <label className="honeypot" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label className="check-label">
        <input type="checkbox" name="consent" required />
        <span>
          I agree that the school may use these details to respond to this
          enquiry. I have read the{" "}
          <a className="underline" href="/privacy">
            privacy notice
          </a>
          .
        </span>
      </label>
      {ready && (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            onReady={render}
          />
          <div ref={widget} />
        </>
      )}
      {message && (
        <p role="status" className={success ? "form-status" : "form-error"}>
          {message}
        </p>
      )}
      <button
        className="button button-navy"
        disabled={!ready || busy || !token}
      >
        {busy ? "Sending…" : "Send enquiry"}
        <ArrowUpRight size={17} />
      </button>
    </form>
  );
}
