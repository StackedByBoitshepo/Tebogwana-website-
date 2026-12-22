"use client";
import { useCallback, useEffect, useState, useRef } from "react";
import { Plus, RefreshCw, Upload } from "lucide-react";
import { modules, type Field } from "@/lib/modules";
import { browserClient } from "@/lib/supabase/browser";
import { allowedMimes, MAX_FILE_BYTES, detectMime } from "@/lib/files";
import { dateZA, pages } from "@/lib/catalog";
import { adminBrowseConfig } from "@/lib/browse";
import { sharedAuth } from "@/lib/supabase/school";
import Link from "next/link";
import { columnName, fileSize, placeName, valueName } from "@/lib/portal-words";
type Row = Record<string, unknown> & { id: string };
type Option = { id: string; title: string };
const references: Record<string, string> = {
  media_id: "media_assets",
  department_id: "departments",
  category_id: "project_categories",
  project_id: "school_projects",
  educator_id: "educators",
};
function stringify(value: unknown) {
  return value === null || value === undefined
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value, null, 2)
      : String(value);
}
function inputDate(value: unknown) {
  if (!value) return "";
  const d = new Date(String(value));
  return new Date(d.getTime() + 7200000).toISOString().slice(0, 16);
}
export function AdminModule({
  module,
  role,
  startNew = false,
}: {
  module: string;
  role: string;
  startNew?: boolean;
}) {
  const config = modules[module];
  const browse = adminBrowseConfig(module, config.publish);
  const [searchDraft, setSearchDraft] = useState(""),
    [statusDraft, setStatusDraft] = useState(""),
    [filters, setFilters] = useState({ q: "", status: "" });
  const requestVersion = useRef(0);
  const [records, setRecords] = useState<Row[]>([]),
    [count, setCount] = useState(0),
    [page, setPage] = useState(0),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [editing, setEditing] = useState<Row | null>(startNew ? { id: "" } : null),
    [options, setOptions] = useState<Record<string, Option[]>>({});
  const [optionsLoading, setOptionsLoading] = useState(true);
  const editor = useRef<HTMLElement>(null);
  const [dirty, setDirty] = useState(false);
  // Closing the tab halfway through writing something asks first.
  useEffect(() => {
    if (!editing || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [editing, dirty]);
  const editingKey = editing ? editing.id || "new" : "";
  // The form opens above the list. From far down a long list that used to look
  // as if Edit had done nothing.
  useEffect(() => {
    setDirty(false);
    if (!editingKey) return;
    editor.current?.scrollIntoView({ block: "start" });
    editor.current
      ?.querySelector<HTMLElement>("input:not([type=hidden]),select,textarea")
      ?.focus({ preventScroll: true });
  }, [editingKey]);
  const ownProfile = role === "educator" && module === "educators";
  const reviewedSubmission = (row: Row) =>
    role === "educator" &&
    ["documents", "announcements"].includes(module) &&
    row.status !== "draft";
  const fields = ownProfile
    ? config.fields.filter((f) => ["body", "subjects"].includes(f.name))
    : config.fields;
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const version = ++requestVersion.current;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: String(page), ...filters });
        const res = await fetch(`/api/admin/${module}?${params}`, {
          cache: "no-store",
          signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (signal?.aborted || version !== requestVersion.current) return;
        setRecords(data.records);
        setCount(data.count);
        if (page > 0 && page * 30 >= data.count)
          setPage(Math.max(0, Math.ceil(data.count / 30) - 1));
      } catch (e) {
        if (!signal?.aborted && version === requestVersion.current)
          setError(e instanceof Error ? e.message : "Unable to load records.");
      } finally {
        if (!signal?.aborted && version === requestVersion.current)
          setLoading(false);
      }
    },
    [module, page, filters],
  );
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  useEffect(() => {
    let active = true;
    setOptionsLoading(true);
    fetch("/api/admin/options")
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => {
        if (active) setOptions(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setOptionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [module]);
  async function request(url: string, method: string, value: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.details?.[0]?.message || data.error);
    return data;
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const value: Record<string, unknown> = {};
    try {
      for (const field of fields) {
        const v = data.get(field.name);
        value[field.name] =
          field.type === "checkbox"
            ? v === "on"
            : field.type === "json"
              ? JSON.parse(String(v))
              : field.type === "date"
                ? v
                  ? new Date(`${v}:00+02:00`).toISOString()
                  : null
                : String(v ?? "");
      }
      if (config.publish && !ownProfile) {
        value.status = role === "educator" ? "draft" : data.get("status");
        value.visibility = data.get("visibility");
      }
      await request(`/api/admin/${module}`, editing.id ? "PATCH" : "POST", {
        ...(editing.id ? { id: editing.id } : {}),
        value,
      });
      setEditing(null);
      setNotice(
        role === "educator" && !ownProfile
          ? "Draft saved for administrator review."
          : "Saved.",
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(row: Row) {
    if (
      !window.confirm(
        `Delete this ${config.singular}? This cannot be undone.${module === "media_assets" ? " Public files may have been downloaded or cached." : ""}`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await request(
        module === "media_assets"
          ? `/api/admin/media/${row.id}`
          : `/api/admin/${module}`,
        "DELETE",
        { id: row.id },
      );
      setNotice("Deleted.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete.");
    } finally {
      setBusy(false);
    }
  }
  async function publish(row: Row) {
    setBusy(true);
    setError("");
    try {
      const value: Record<string, unknown> = {};
      for (const field of config.fields)
        value[field.name] =
          row[field.name] ?? (field.type === "checkbox" ? false : "");
      value.status = row.status === "published" ? "draft" : "published";
      value.visibility = row.visibility;
      await request(`/api/admin/${module}`, "PATCH", { id: row.id, value });
      setNotice(
        value.status === "published"
          ? value.visibility === "restricted"
            ? "Approved, but not on the website: only the office and the author can see it. To change that, choose Edit and set who can see it to Everyone."
            : "Published. It is live on the website."
          : "Taken off the website. It is a draft again.",
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to publish.");
    } finally {
      setBusy(false);
    }
  }
  const canCreate =
    !config.readonly &&
    !ownProfile &&
    !["profiles", "contact_enquiries"].includes(module);
  const columns =
    module === "contact_enquiries"
      ? ["name", "email", "subject", "message", "status", "created_at"]
      : module === "media_assets"
        ? ["title", "mime_type", "bucket", "size_bytes"]
        : module === "audit_logs"
          ? ["action", "table_name", "changed_fields", "actor_id", "created_at"]
          : module === "notification_outbox"
            ? ["attempts", "delivered_at", "last_error", "next_attempt_at"]
            : module === "profiles"
              ? ["display_name", "active"]
              : module === "user_roles"
                ? ["user_id", "role"]
                : module === "website_settings"
                  ? ["key", "value"]
                  : module === "educator_email_accounts"
                    ? [
                        "title",
                        "provider",
                        "provisioning_status",
                        "educator_id",
                      ]
                    : [
                        "title",
                        ...(config.publish ? ["status", "visibility"] : []),
                      ];
  function cell(row: Row, c: string) {
    const v = row[c];
    if (v === null || v === undefined || v === "") return "—";
    if (c === "status")
      return (
        <span className={`badge ${row.status}`}>{valueName(String(v))}</span>
      );
    if (["created_at", "next_attempt_at", "delivered_at"].includes(c))
      return dateZA(String(v), true);
    if (c === "user_id" || c === "actor_id" || c === "educator_id") {
      const known = options[c === "educator_id" ? "educators" : "profiles"];
      return known?.find((o) => o.id === v)?.title || "Someone";
    }
    if (c === "table_name") return placeName(String(v));
    if (c === "size_bytes") return fileSize(Number(v));
    if (c === "mime_type") return String(v).split("/").pop()!.toUpperCase();
    if (Array.isArray(v))
      return v.map((item) => columnName(String(item))).join(", ") || "—";
    if (typeof v === "object") return <pre>{stringify(v)}</pre>;
    if (typeof v === "boolean") return v ? "Yes" : "No";
    return valueName(String(v));
  }
  function fieldInput(field: Field) {
    const v = editing?.[field.name];
    const ref =
      field.name === "user_id" && options.profiles
        ? "profiles"
        : references[field.name];
    const lockedSubject =
      module === "user_roles" &&
      field.name === "user_id" &&
      Boolean(editing?.id);
    if (field.type === "checkbox")
      return (
        <label key={field.name} className="check-label">
          <input
            type="checkbox"
            name={field.name}
            defaultChecked={
              v === undefined ? field.name === "active" : Boolean(v)
            }
          />
          <span>{field.label}</span>
        </label>
      );
    return (
      <label key={field.name}>
        {field.label}
        {field.required ? " *" : ""}
        {lockedSubject && (
          <input type="hidden" name={field.name} value={stringify(v)} />
        )}
        {ref ? (
          <select
            name={field.name}
            defaultValue={stringify(v)}
            required={field.required}
            disabled={lockedSubject}
          >
            <option value="">Choose…</option>
            {v && !options[ref]?.some((option) => option.id === v) ? (
              <option value={stringify(v)}>Current choice</option>
            ) : null}
            {options[ref]?.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
        ) : field.type === "textarea" || field.type === "json" ? (
          <textarea
            name={field.name}
            required={field.required}
            defaultValue={
              field.type === "json"
                ? v === undefined
                  ? "{}"
                  : JSON.stringify(v, null, 2)
                : stringify(v)
            }
            rows={field.type === "textarea" ? 8 : 5}
            maxLength={field.type === "textarea" ? 30000 : 20000}
          />
        ) : field.type === "select" ? (
          <select
            name={field.name}
            defaultValue={stringify(v) || field.options?.[0]}
            required={field.required}
          >
            {field.options?.map((o) => (
              <option key={o} value={o}>
                {module === "content_pages" && field.name === "slug"
                  ? pages.find((page) => page.slug === o)?.title || o
                  : valueName(o)}
              </option>
            ))}
          </select>
        ) : (
          <input
            name={field.name}
            type={
              field.type === "date" ? "datetime-local" : field.type || "text"
            }
            defaultValue={field.type === "date" ? inputDate(v) : stringify(v)}
            readOnly={lockedSubject}
            required={field.required}
            maxLength={field.type === "date" ? undefined : 300}
          />
        )}
        {field.help && <small>{field.help}</small>}
        {field.type === "date" && (
          <small>South African Standard Time (UTC+02:00)</small>
        )}
      </label>
    );
  }
  return (
    <>
      <div className="admin-module-top">
        <h1>{config.label}</h1>
        <div className="flex gap-3">
          <button
            className="icon-button"
            aria-label="Refresh records"
            disabled={loading || busy}
            onClick={() => void load()}
          >
            <RefreshCw size={16} />
          </button>
          {canCreate && (
            <button
              disabled={optionsLoading || busy}
              className="button button-navy"
              onClick={() => {
                setEditing({ id: "" });
                setError("");
              }}
            >
              <Plus size={16} />
              Add {config.singular}
            </button>
          )}
        </div>
      </div>
      <form
        className="collection-toolbar admin-filters"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(0);
          setEditing(null);
          setNotice("");
          setFilters({ q: searchDraft.trim(), status: statusDraft });
        }}
      >
        {!browse.searchField.endsWith("_id") && (
          <label className="search-input">
            <span className="sr-only">Search {config.label.toLowerCase()}</span>
            <input
              placeholder={`Search ${config.label.toLowerCase()}…`}
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              maxLength={200}
            />
          </label>
        )}
        {browse.statuses.length > 0 && (
          <label>
            <span className="sr-only">Filter records by status</span>
            <select
              value={statusDraft}
              onChange={(event) => setStatusDraft(event.target.value)}
            >
              <option value="">All statuses</option>
              {browse.statuses.map((status) => (
                <option key={status} value={status}>
                  {valueName(status)}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="button button-outline" disabled={busy}>
          Search
        </button>
        {(filters.q || filters.status) && (
          <button
            className="text-link"
            type="button"
            onClick={() => {
              setSearchDraft("");
              setStatusDraft("");
              setPage(0);
              setFilters({ q: "", status: "" });
            }}
          >
            Clear
          </button>
        )}
      </form>
      {role === "educator" && (
        <div className="role-note">
          You can write and save here. An administrator checks it and puts it on
          the website.
        </div>
      )}
      {module === "website_settings" && (
        <p className="admin-hint">
          homepage: heading, introduction. contact: address, telephone, email.
          theme: navy, accent, background (hex colours). email: provider, domain
          and onboarding guidance. Never store credentials here.
        </p>
      )}
      {module === "user_roles" && (
        <p className="admin-hint">
          Change what someone can do. To add a new person, use{" "}
          <Link href="/portal/access">Invite &amp; approve</Link>.
        </p>
      )}
      {module === "educator_email_accounts" && (
        <p className="admin-hint">
          This private directory tracks accounts created by an authorised
          Microsoft 365 or Google Workspace administrator. Saving an entry does
          not create a mailbox. Provision, suspend and recover mailboxes in your
          provider’s admin console, then update this record.
        </p>
      )}
      {module === "profiles" && sharedAuth() && (
        <p className="admin-hint">
          Turn off sign-in for someone who has left. To add a new person, use{" "}
          <Link href="/portal/access">Invite &amp; approve</Link>.
        </p>
      )}
      {module === "profiles" && !sharedAuth() && (
        <Invite
          onSuccess={() => {
            setNotice(
              sharedAuth()
                ? "School staff access assigned."
                : "Invitation sent.",
            );
            void load();
          }}
        />
      )}
      {module === "media_assets" && (
        <MediaUpload
          role={role}
          onSuccess={() => {
            setNotice("File uploaded. You can now choose it in other pages.");
            void load();
          }}
        />
      )}
      {module === "documents" && role === "educator" && (
        <MediaUpload
          role={role}
          onSuccess={() => {
            setNotice("File uploaded. Choose it when you add your document.");
            fetch("/api/admin/options")
              .then((r) => r.json())
              .then(setOptions)
              .catch(() => {});
          }}
        />
      )}
      {module === "notification_outbox" && (
        <div className="mb-6">
          <p className="admin-hint">
            Failed notifications retry with backoff. The provider must honour
            the Idempotency-Key header.
          </p>
          <button
            className="button button-outline"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const result = await request(
                  "/api/admin/notifications",
                  "POST",
                  {},
                );
                setNotice(`${result.delivered} notification(s) delivered.`);
                await load();
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "Delivery unavailable.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            Retry due notifications
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="form-status mb-6">
          {notice}
        </div>
      )}
      {error && !editing && (
        <div role="alert" className="form-error mb-6">
          {error}
        </div>
      )}
      {editing && (
        <section className="admin-editor" ref={editor}>
          <h2>
            {editing.id ? "Edit" : "New"} {config.singular}
          </h2>
          <form
            key={editing.id || "new"}
            className="form"
            onSubmit={save}
            onChange={() => setDirty(true)}
          >
            <div className="admin-fields">
              {fields.map(fieldInput)}
              {config.publish && !ownProfile && (
                <>
                  <label>
                    Show it on the website?
                    <select
                      name="status"
                      defaultValue={stringify(editing.status) || "draft"}
                      disabled={role === "educator"}
                    >
                      <option value="draft">Not yet, keep as a draft</option>
                      <option value="published">Yes, publish it</option>
                    </select>
                  </label>
                  <label>
                    Who can see it
                    <select
                      name="visibility"
                      defaultValue={
                        stringify(editing.visibility) ||
                        (module === "documents" && role === "educator"
                          ? "restricted"
                          : "public")
                      }
                    >
                      <option value="public">Everyone</option>
                      <option value="restricted">
                        Only the office and the author
                      </option>
                    </select>
                  </label>
                </>
              )}
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={() => {
                  if (
                    !dirty ||
                    window.confirm("Leave without saving what you changed?")
                  )
                    setEditing(null);
                }}
              >
                Cancel
              </button>
              <button className="button button-navy" disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </section>
      )}
      {loading ? (
        <p className="admin-hint" role="status">
          Loading…
        </p>
      ) : (
        <>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c}>{columnName(c)}</th>
                  ))}
                  {(!config.readonly || module === "media_assets") && (
                    <th>Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {records.length ? (
                  records.map((row) => (
                    <tr key={row.id}>
                      {columns.map((c) => (
                        <td key={c} data-label={columnName(c)}>
                          {cell(row, c)}
                        </td>
                      ))}
                      {(!config.readonly || module === "media_assets") && (
                        <td>
                          <div className="table-actions">
                            {!config.readonly && (
                              <button
                                disabled={
                                  busy ||
                                  optionsLoading ||
                                  reviewedSubmission(row)
                                }
                                title={
                                  reviewedSubmission(row)
                                    ? "An administrator manages changes to published submissions."
                                    : undefined
                                }
                                onClick={() => {
                                  setEditing(row);
                                  setError("");
                                }}
                              >
                                Edit
                              </button>
                            )}
                            {config.publish && (
                              <a
                                className="text-link"
                                href={`/admin/preview/${module}/${row.id}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Preview
                              </a>
                            )}
                            {config.publish && role !== "educator" && (
                              <button
                                disabled={busy}
                                onClick={() => publish(row)}
                              >
                                {row.status === "published"
                                  ? "Unpublish"
                                  : "Publish"}
                              </button>
                            )}
                            {module === "media_assets" && (
                              <a
                                className="text-link"
                                target="_blank"
                                rel="noreferrer"
                                href={`/api/media/${row.id}`}
                              >
                                Preview
                              </a>
                            )}
                            {module !== "profiles" &&
                              !ownProfile &&
                              !reviewedSubmission(row) && (
                                <button
                                  disabled={busy}
                                  onClick={() => remove(row)}
                                >
                                  Delete
                                </button>
                              )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length + 1} className="data-empty">
                      {ownProfile
                        ? "Your public profile has not been made yet. Ask an administrator to add you under Educators."
                        : filters.q || filters.status
                          ? "Nothing matches. Clear the search to see everything."
                          : "Nothing here yet."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-4 mt-6">
            <span className="admin-hint">
              {count} in total, page {page + 1} of{" "}
              {Math.max(1, Math.ceil(count / 30))}
            </span>
            <div className="flex gap-3">
              <button
                className="button button-outline"
                disabled={!page || busy}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <button
                className="button button-outline"
                disabled={(page + 1) * 30 >= count || busy}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
function Invite({ onSuccess }: { onSuccess: () => void }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <details className="upload-panel">
      <summary>
        {sharedAuth() ? "Assign school staff access" : "Invite a staff account"}
      </summary>
      {sharedAuth() && (
        <p>
          The staff member must first create and verify their Braintiq account.
          This assigns a school role without changing their other sites.
        </p>
      )}
      <form
        className="form mt-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const form = e.currentTarget,
            data = new FormData(form);
          try {
            const res = await fetch("/api/admin/invite", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(Object.fromEntries(data)),
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.error);
            form.reset();
            onSuccess();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Invitation failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Full name
          <input name="display_name" required minLength={2} maxLength={120} />
        </label>
        <label>
          Authorised school email
          <input name="email" type="email" required />
        </label>
        <label>
          Role
          <select name="role">
            <option value="educator">Educator</option>
            <option value="school_admin">School administrator</option>
            <option value="super_admin">Super administrator</option>
          </select>
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button className="button button-navy" disabled={busy}>
          {busy
            ? "Saving…"
            : sharedAuth()
              ? "Assign school access"
              : "Send invitation"}
        </button>
      </form>
    </details>
  );
}
function MediaUpload({
  role,
  onSuccess,
}: {
  role: string;
  onSuccess: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <details className="upload-panel">
      <summary className="flex items-center gap-3">
        <Upload size={18} /> Upload a file
      </summary>
      <form
        className="form mt-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const form = e.currentTarget,
            data = new FormData(form);
          try {
            const file = data.get("file") as File;
            if (
              !file?.size ||
              file.size > MAX_FILE_BYTES ||
              !allowedMimes.includes(file.type)
            )
              throw new Error(
                "Choose a JPEG, PNG, WebP, PDF or MP4 file up to 20 MB.",
              );
            if (
              detectMime(
                new Uint8Array(await file.slice(0, 32).arrayBuffer()),
              ) !== file.type
            )
              throw new Error(
                "The file contents do not match its declared type.",
              );
            const value = {
              title: String(data.get("title")),
              mime: file.type,
              size: file.size,
              visibility:
                role === "educator"
                  ? "restricted"
                  : String(data.get("visibility")),
              consent: data.get("consent") === "on",
            };
            const init = await fetch("/api/admin/upload", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(value),
            });
            const signed = await init.json();
            if (!init.ok) throw new Error(signed.error);
            const { error: uploadError } = await browserClient()
              .storage.from(signed.bucket)
              .uploadToSignedUrl(signed.path, signed.token, file, {
                contentType: file.type,
              });
            if (uploadError) throw uploadError;
            const finish = await fetch("/api/admin/upload", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...value, path: signed.path }),
            });
            const result = await finish.json();
            if (!finish.ok) throw new Error(result.error);
            form.reset();
            onSuccess(result.id);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Upload failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Asset title
          <input name="title" required maxLength={200} />
        </label>
        <label>
          File
          <input
            type="file"
            name="file"
            required
            accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4"
          />
          <small>
            Maximum 20 MB. SVG, executable and office macro files are not
            accepted.
          </small>
        </label>
        {role !== "educator" && (
          <label>
            File access
            <select name="visibility">
              <option value="restricted">
                Private: only the office and you
              </option>
              <option value="public">
                Public: can be shown on the website
              </option>
            </select>
            <small>
              A public file cannot be made private by unpublishing a page.
              Upload confidential files as restricted.
            </small>
          </label>
        )}
        <label className="check-label">
          <input type="checkbox" name="consent" />
          <span>
            I have recorded the necessary authorisation and any required consent
            to publish this file. Required for public uploads.
          </span>
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-navy" disabled={busy}>
          {busy ? "Uploading…" : "Upload to school storage"}
        </button>
      </form>
    </details>
  );
}
