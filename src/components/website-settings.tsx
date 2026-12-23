"use client";
import { useEffect, useState } from "react";
import { defaultTheme, themeChecks } from "@/lib/theme";
type Setting = { id: string; key: string; value: Record<string, string> };
const sections = [
  {
    key: "homepage",
    title: "Homepage introduction",
    description:
      "Update the main heading and introduction that welcome visitors.",
    fields: [
      { name: "heading", label: "Main heading", max: 180 },
      { name: "principal_name", label: "Principal's approved name", max: 300 },
      {
        name: "principal_message",
        label: "Approved principal's welcome",
        textarea: true,
        max: 2000,
      },
      {
        name: "introduction",
        label: "Introduction",
        textarea: true,
        max: 1500,
      },
    ],
  },
  {
    key: "contact",
    title: "Official contact information",
    description:
      "Publish only school-approved contact details. Leave unconfirmed fields empty.",
    fields: [
      { name: "address", label: "School address", textarea: true, max: 300 },
      { name: "telephone", label: "Official telephone number", max: 300 },
      { name: "office_hours", label: "Office hours", max: 300 },
      {
        name: "map_url",
        label: "Approved map link (HTTPS)",
        type: "url",
        max: 2000,
      },
      {
        name: "facebook_url",
        label: "Official Facebook page",
        type: "url",
        max: 2000,
      },
      {
        name: "instagram_url",
        label: "Official Instagram page",
        type: "url",
        max: 2000,
      },
      {
        name: "whatsapp_url",
        label: "Approved WhatsApp channel sign-up link",
        type: "url",
        max: 2000,
      },
      {
        name: "newsletter_url",
        label: "Newsletter subscription link",
        type: "url",
        max: 2000,
      },
      {
        name: "email",
        label: "Official school email",
        type: "email",
        max: 254,
      },
    ],
  },
  {
    key: "theme",
    title: "Website colours",
    description:
      "These colours apply across the website. Basic text contrast is checked before saving.",
    fields: [
      { name: "navy", label: "Primary royal blue", type: "color", max: 7 },
      { name: "accent", label: "Accent yellow", type: "color", max: 7 },
      { name: "background", label: "Page background", type: "color", max: 7 },
    ],
  },
  {
    key: "email",
    title: "Staff email configuration",
    description:
      "Private information for authorised staff. Mailboxes are administered in your provider’s console.",
    fields: [
      { name: "provider", label: "Provider", select: true },
      { name: "domain", label: "Verified school domain", max: 253 },
      {
        name: "onboarding_guidance",
        label: "Staff onboarding guidance",
        textarea: true,
        max: 5000,
      },
    ],
  },
] as const;
export function WebsiteSettings() {
  const [records, setRecords] = useState<Setting[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/website_settings", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setRecords(data.records);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(
            e instanceof Error ? e.message : "Settings could not be loaded.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);
  return (
    <>
      <h1>Website &amp; theme</h1>
      <p className="admin-hint">
        Each part saves on its own, and visitors see the change straight away.
      </p>
      {error && (
        <div role="alert" className="form-error">
          {error} Reload this page before editing.
        </div>
      )}
      {loading ? (
        <p role="status">Loading…</p>
      ) : (
        !error && (
          <div className="settings-sections">
            {sections.map((section) => (
              <SettingForm
                key={section.key}
                section={section}
                record={records.find((record) => record.key === section.key)}
              />
            ))}
          </div>
        )
      )}
    </>
  );
}
function SettingForm({
  section,
  record,
}: {
  section: (typeof sections)[number];
  record?: Setting;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => ({
      ...(section.key === "theme" ? defaultTheme : {}),
      ...record?.value,
    })),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [id, setId] = useState(record?.id);
  const checks = section.key === "theme" ? themeChecks(values) : [];
  const validTheme = checks.every((check) => check.ratio >= 4.5);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const value = Object.fromEntries(
        Object.entries(values)
          .map(([key, value]) => [key, value.trim()])
          .filter(([, value]) => value !== ""),
      );
      const response = await fetch("/api/admin/website_settings", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(id ? { id } : {}),
          value: { key: section.key, value },
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.details?.[0]?.message || data.error);
      setId(data.id);
      setNotice("Saved. The website is up to date.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Changes could not be saved.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="settings-card">
      <h2>{section.title}</h2>
      <p className="admin-hint">{section.description}</p>
      <form className="form" onSubmit={save}>
        <div className="admin-fields">
          {section.fields.map((field) => (
            <label key={field.name}>
              {field.label}
              {"textarea" in field && field.textarea ? (
                <textarea
                  name={field.name}
                  value={values[field.name] || ""}
                  onChange={(e) =>
                    setValues({ ...values, [field.name]: e.target.value })
                  }
                  maxLength={field.max}
                  rows={4}
                />
              ) : "select" in field ? (
                <select
                  name={field.name}
                  value={values[field.name] || ""}
                  onChange={(e) =>
                    setValues({ ...values, [field.name]: e.target.value })
                  }
                >
                  <option value="">Select provider</option>
                  <option>Microsoft 365 Education</option>
                  <option>Google Workspace for Education</option>
                </select>
              ) : (
                <input
                  name={field.name}
                  type={"type" in field ? field.type : "text"}
                  value={values[field.name] || ""}
                  onChange={(e) =>
                    setValues({ ...values, [field.name]: e.target.value })
                  }
                  maxLength={"max" in field ? field.max : undefined}
                />
              )}
            </label>
          ))}
        </div>
        {section.key === "theme" && (
          <>
            <div
              className="theme-preview"
              style={{ background: values.navy, color: "white" }}
            >
              <strong>Embracing our tomorrow.</strong>
              <span style={{ background: values.accent, color: values.navy }}>
                Discover our school ↗
              </span>
            </div>
            <ul className="contrast-checks">
              {checks.map((check) => (
                <li
                  key={check.label}
                  className={check.ratio < 4.5 ? "contrast-failed" : ""}
                >
                  {check.label}: {check.ratio.toFixed(2)}:1{" "}
                  {check.ratio < 4.5
                    ? "(too faint, choose a stronger contrast)"
                    : ""}
                </li>
              ))}
            </ul>
            <small>
              These checks cover the main text combinations. Review the complete
              website after any colour change.
            </small>
          </>
        )}
        {error && (
          <div role="alert" className="form-error">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="form-status">
            {notice}
          </div>
        )}
        <div className="form-actions">
          <button className="button button-navy" disabled={busy || !validTheme}>
            {busy
              ? "Saving…"
              : `Save ${section.key === "homepage" ? "homepage" : section.key === "theme" ? "colours" : section.key === "email" ? "email configuration" : "contact details"}`}
          </button>
        </div>
      </form>
    </section>
  );
}
