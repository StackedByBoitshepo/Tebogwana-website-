"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
type Report = {
  id: string;
  incident_type: string;
  location: string;
  happened: string;
  involved: string;
  description: string;
  status: string;
  reply: string;
  version: number;
  has_evidence: boolean;
  created_at: string;
};
const incidents: Record<string, string> = {
  physical: "Physical bullying",
  verbal: "Verbal bullying",
  cyberbullying: "Cyberbullying",
  other: "Other concern",
};
export function SafetyInbox({ initial }: { initial: Report[] }) {
  const router = useRouter();
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  async function update(e: React.FormEvent<HTMLFormElement>, report: Report) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/portal/safety", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: report.id,
          version: report.version,
          status: form.get("status"),
          reply: form.get("reply"),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage("Report updated.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <label className="portal-toolbar">
        Filter status on this page
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["New", "In progress", "Closed"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <p>
        Showing up to 50 reports per page. New submissions appear after refresh.
      </p>
      <button
        className="button button-outline"
        onClick={() => router.refresh()}
      >
        Refresh inbox
      </button>
      {message && <p role="status">{message}</p>}
      {initial
        .filter((r) => !status || r.status === status)
        .map((report) => (
          <details
            className="safety-record"
            key={`${report.id}-${report.version}`}
          >
            <summary>
              {report.status} ·{" "}
              {incidents[report.incident_type] || report.incident_type} ·{" "}
              {new Date(report.created_at).toLocaleDateString("en-ZA", {
                timeZone: "Africa/Johannesburg",
              })}
            </summary>
            <dl>
              <dt>Where</dt>
              <dd>{report.location}</dd>
              <dt>When</dt>
              <dd>{report.happened}</dd>
              <dt>Involved</dt>
              <dd>{report.involved || "Not provided"}</dd>
              <dt>Description</dt>
              <dd>{report.description}</dd>
            </dl>
            {report.has_evidence && (
              <a href={`/api/portal/safety/${report.id}`}>
                Download private evidence image
              </a>
            )}
            <form
              className="form community-form"
              onSubmit={(e) => update(e, report)}
            >
              <label>
                Status
                <select name="status" defaultValue={report.status}>
                  {["New", "In progress", "Closed"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Reply visible to the reference-code holder
                <textarea
                  name="reply"
                  maxLength={4000}
                  rows={4}
                  defaultValue={report.reply}
                />
              </label>
              <p>
                Do not put names, contact details or identifying investigation
                notes in this reply.
              </p>
              <button className="button button-navy" disabled={busy}>
                Save status & reply
              </button>
            </form>
          </details>
        ))}
      {!initial.length && <p>No reports received.</p>}
    </>
  );
}
