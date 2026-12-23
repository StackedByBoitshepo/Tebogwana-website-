"use client";
import { useCallback, useEffect, useState, useRef } from "react";
import { FileText, Plus, RefreshCw, Upload } from "lucide-react";
import { modules, type Field } from "@/lib/modules";
import { allowedMimes, fileLabel } from "@/lib/files";
import { askFirst } from "@/lib/ask-first";
import { askServer, sendFile } from "@/lib/send-file";
import { FilePicker } from "./file-picker";
import { dateZA, pages } from "@/lib/catalog";
import { adminBrowseConfig } from "@/lib/browse";
import { sharedAuth } from "@/lib/supabase/school";
import Link from "next/link";
import { columnName, fileSize, placeName, valueName } from "@/lib/portal-words";
type Row = Record<string, unknown> & { id: string };
type Option = { id: string; title: string };
// Uploads one file into the school's storage and returns its id.
async function uploadMedia(
  file: File,
  mimes: string[],
  visibility: "public" | "restricted",
  title = "",
) {
  const value = {
    title: (title || file.name.replace(/\.[^.]+$/, "") || "File").slice(0, 200),
    visibility,
    consent: visibility === "public",
  };
  const sent = await sendFile(file, mimes, { url: "/api/admin/upload", value });
  const saved = await askServer("/api/admin/upload", "POST", {
    ...value,
    ...sent,
  });
  return saved.id as string;
}
const askConsent = () =>
  askFirst(
    "This will be on the website for everyone to see. Does the school have permission to show it, including from anyone in the picture or their parent?",
    "Yes, show it",
    "No, go back",
  );
const notShown =
  "Not saved yet. To put the file on the website, the school needs permission to show it. You can also keep this as a draft.";
const references: Record<string, string> = {
  media_id: "media_assets",
  department_id: "departments",
  category_id: "project_categories",
  project_id: "school_projects",
  educator_id: "educators",
};
const onlyPhotos = (field: Field) =>
  Boolean(field.mimes?.every((mime) => mime.startsWith("image/")));
// A message can appear far from the button that caused it on a long form.
const bringIntoView = (message: HTMLElement | null) => {
  message?.scrollIntoView({ block: "center" });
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
  // The last file sent, so that trying again after a mistake elsewhere in the
  // form does not send it a second time.
  const sent = useRef({ key: "", id: "" });
  const [picked, setPicked] = useState(false);
  const editingKey = editing ? editing.id || "new" : "";
  // The form opens above the list. From far down a long list that used to look
  // as if Edit had done nothing.
  useEffect(() => {
    setDirty(false);
    setPicked(false);
    if (!editingKey) return;
    editor.current?.scrollIntoView({ block: "start" });
    editor.current
      ?.querySelector<HTMLElement>(
        "input:not([type=hidden]):not([type=file]),select,textarea",
      )
      ?.focus({ preventScroll: true });
  }, [editingKey]);
  const ownProfile = role === "educator" && module === "educators";
  const reviewedSubmission = (row: Row) =>
    role === "educator" &&
    ["documents", "announcements", "opportunities"].includes(module) &&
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
  const loadOptions = useCallback(
    () =>
      fetch("/api/admin/options")
        .then((r) => (r.ok ? r.json() : {}))
        .then(setOptions)
        .catch(() => {}),
    [],
  );
  useEffect(() => {
    setOptionsLoading(true);
    void loadOptions().finally(() => setOptionsLoading(false));
  }, [module, loadOptions]);
  // Asks about a private file only when it is about to go on the website.
  async function saveRecord(method: string, payload: Record<string, unknown>) {
    const url = `/api/admin/${module}`;
    try {
      return await askServer(url, method, payload);
    } catch (e) {
      if ((e as { code?: string }).code !== "file-consent") throw e;
      if (!(await askConsent())) throw new Error(notShown);
      return askServer(url, method, { ...payload, consent: true });
    }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError("");
    setNotice("");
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
      const live =
        value.status === "published" && value.visibility === "public";
      for (const field of fields.filter((f) => f.name === "media_id")) {
        const file = data.get("media_id_file");
        if (file instanceof File && file.name) {
          if (module === "gallery_items" && live && !value.consent_confirmed)
            throw new Error("Publication authorisation is required");
          if (live && module !== "gallery_items" && !(await askConsent()))
            throw new Error(notShown);
          const key = [file.name, file.size, file.lastModified, live].join("|");
          if (sent.current.key !== key)
            sent.current = {
              key,
              id: await uploadMedia(
                file,
                field.mimes || allowedMimes,
                live ? "public" : "restricted",
              ),
            };
          value.media_id = sent.current.id;
        } else if (field.required && !value.media_id)
          throw new Error("Attach a file first.");
      }
      await saveRecord(editing.id ? "PATCH" : "POST", {
        ...(editing.id ? { id: editing.id } : {}),
        value,
        // Already ticked in the gallery's own form.
        ...(value.consent_confirmed === true ? { consent: true } : {}),
      });
      sent.current = { key: "", id: "" };
      setEditing(null);
      setNotice(
        role === "educator" && !ownProfile
          ? "Draft saved for administrator review."
          : value.status === "published"
            ? value.visibility === "public"
              ? "Saved. It is live on the website."
              : "Saved. Only the office and the author can see it."
            : value.status === "draft"
              ? "Saved as a draft. Press Publish when it is ready for the website."
              : "Saved.",
      );
      void loadOptions();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(row: Row) {
    if (
      !(await askFirst(
        `Delete this ${config.singular}? This cannot be undone.${module === "media_assets" ? " Public files may have been downloaded or cached." : ""}`,
        "Delete",
      ))
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await askServer(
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
    setNotice("");
    try {
      const value: Record<string, unknown> = {};
      for (const field of config.fields)
        value[field.name] =
          row[field.name] ?? (field.type === "checkbox" ? false : "");
      value.status = row.status === "published" ? "draft" : "published";
      value.visibility = row.visibility;
      await saveRecord("PATCH", {
        id: row.id,
        value,
        ...(value.consent_confirmed === true ? { consent: true } : {}),
      });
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
                    : module === "opportunities"
                      ? ["title", "category", "closes_on", "status"]
                      : [
                          "title",
                          ...(config.publish ? ["status", "visibility"] : []),
                        ];
  function cell(row: Row, c: string) {
    const v = row[c];
    if (v === null || v === undefined || v === "") return "Not set";
    if (c === "closes_on") return dateZA(`${v}T12:00:00+02:00`);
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
    if (c === "mime_type") return fileLabel(String(v));
    if (Array.isArray(v))
      return v.map((item) => columnName(String(item))).join(", ") || "Nothing";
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
    if (field.name === "media_id") {
      const files = options.media_assets || [];
      const current = files.find((option) => option.id === v)?.title;
      return (
        <div className="file-field full" key={field.name}>
          <p className="file-field-label" id="file-field-label">
            {field.label}
            {field.required ? " *" : ""}
          </p>
          {v ? (
            <p className="file-current">
              {onlyPhotos(field) ? (
                <img src={`/api/media/${v}`} alt="" />
              ) : (
                <FileText size={16} aria-hidden="true" />
              )}
              <span>Attached now: {current || "a file"}</span>
              <a
                href={`/api/media/${v}`}
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                Open it
              </a>
            </p>
          ) : null}
          <FilePicker
            name="media_id_file"
            label={
              onlyPhotos(field)
                ? v
                  ? "Choose a different photo"
                  : "Choose a photo"
                : v
                  ? "Upload a different file"
                  : "Upload a file"
            }
            mimes={field.mimes || allowedMimes}
            onPick={(file) => setPicked(Boolean(file))}
          />
          {picked && onlyPhotos(field) && editing?.id && (
            <button className="button button-navy" disabled={busy}>
              {busy ? "Uploading…" : "Save photo"}
            </button>
          )}
          {(files.length > 0 || Boolean(v)) && (
            <label>
              Or use one uploaded before
              <select
                name="media_id"
                defaultValue={stringify(v)}
                disabled={picked}
              >
                <option value="">None</option>
                {v && !current ? (
                  <option value={stringify(v)}>Current choice</option>
                ) : null}
                {files.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      );
    }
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
              field.type === "date"
                ? "datetime-local"
                : field.type === "day"
                  ? "date"
                  : field.type === "link"
                    ? "text"
                    : field.type || "text"
            }
            inputMode={field.type === "link" ? "url" : undefined}
            autoCapitalize={field.type === "link" ? "none" : undefined}
            placeholder={
              field.type === "link" ? "www.example.co.za" : undefined
            }
            defaultValue={field.type === "date" ? inputDate(v) : stringify(v)}
            readOnly={lockedSubject}
            required={field.required}
            maxLength={
              field.type === "date" || field.type === "day"
                ? undefined
                : field.type === "link"
                  ? 2000
                  : 300
            }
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
                setNotice("");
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
              type="search"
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
            void loadOptions();
            void load();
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
                const result = await askServer(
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
        <div role="status" className="form-status mb-6" ref={bringIntoView}>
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
              <p className="form-error" role="alert" ref={bringIntoView}>
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={async () => {
                  if (
                    !dirty ||
                    (await askFirst(
                      "Leave without saving what you changed?",
                      "Leave",
                      "Keep editing",
                    ))
                  )
                    setEditing(null);
                }}
              >
                Cancel
              </button>
              <button className="button button-navy" disabled={busy}>
                {busy ? (picked ? "Uploading…" : "Saving…") : "Save"}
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
                                  setNotice("");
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
                            {reviewedSubmission(row) && (
                              <span className="table-note">
                                It is live. Ask an administrator to change it.
                              </span>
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
    [error, setError] = useState(""),
    [round, setRound] = useState(0);
  return (
    <details className="upload-panel" open>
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
            const file = data.get("file");
            if (!(file instanceof File) || !file.name)
              throw new Error("Choose a file first.");
            const open =
              role !== "educator" && data.get("visibility") === "public";
            if (open && data.get("consent") !== "on")
              throw new Error(
                "Tick the box to say the school has permission to show this file.",
              );
            const id = await uploadMedia(
              file,
              allowedMimes,
              open ? "public" : "restricted",
              String(data.get("title") || "").trim(),
            );
            form.reset();
            setRound((n) => n + 1);
            onSuccess(id);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Upload failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <FilePicker
          key={round}
          name="file"
          label="Choose a file"
          mimes={allowedMimes}
        />
        <label>
          Name (optional)
          <input name="title" maxLength={200} />
          <small>Left empty, it keeps the name the file has now.</small>
        </label>
        {role !== "educator" && (
          <label>
            Who can see the file?
            <select name="visibility">
              <option value="restricted">Only the office and you</option>
              <option value="public">
                Everyone: it can be shown on the website
              </option>
            </select>
            <small>
              Keep confidential files private. Once a file is public, people may
              already have saved it.
            </small>
          </label>
        )}
        {role !== "educator" && (
          <label className="check-label">
            <input type="checkbox" name="consent" />
            <span>
              The school has permission to show this file, including from anyone
              in the picture or their parent. Needed if everyone can see it.
            </span>
          </label>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button-navy" disabled={busy}>
          {busy ? "Uploading…" : "Upload"}
        </button>
      </form>
    </details>
  );
}
