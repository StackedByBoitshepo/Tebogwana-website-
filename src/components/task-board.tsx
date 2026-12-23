"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Flag, Plus } from "lucide-react";
import { askFirst } from "@/lib/ask-first";
import { askServer } from "@/lib/send-file";
import { due, taskColumns, type Task } from "@/lib/tasks";
import { initials, tint } from "./staffroom";

type Person = { id: string; name: string };

export function TaskBoard({
  tasks,
  people,
  me,
  admin,
  today,
}: {
  tasks: Task[];
  people: Person[];
  me: string;
  admin: boolean;
  today: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<Task | "new" | null>(null);
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState("");
  // Shows a move at once, before the server has answered.
  const [moved, setMoved] = useState<Record<string, Task["status"]>>({});
  useEffect(() => setMoved({}), [tasks]);
  const panel = useRef<HTMLElement>(null);
  const key = open === "new" ? "new" : open?.id;
  useEffect(() => {
    if (!key) return;
    panel.current?.scrollIntoView({ block: "start" });
    panel.current
      ?.querySelector<HTMLElement>("input")
      ?.focus({ preventScroll: true });
  }, [key]);
  const item = open && open !== "new" ? open : undefined;
  const nameOf = (id: string) =>
    people.find((person) => person.id === id)?.name || "Someone who has left";

  async function send(payload: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      await askServer("/api/portal/tasks", "POST", payload);
      router.refresh();
      return true;
    } catch (e) {
      setMoved({});
      setError(e instanceof Error ? e.message : "That did not save.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  function move(id: string, status: Task["status"]) {
    if (tasks.find((task) => task.id === id)?.status === status) return;
    setMoved((now) => ({ ...now, [id]: status }));
    void send({ action: "move", id, status });
  }
  const shown = tasks
    .map((task) => ({ ...task, status: moved[task.id] || task.status }))
    .filter((task) => !mine || task.assignee_id === me);

  return (
    <div className="tasks">
      <div className="tasks-top">
        <div className="tasks-filter" role="group" aria-label="Whose tasks">
          <button
            type="button"
            aria-pressed={!mine}
            onClick={() => setMine(false)}
          >
            Everyone
          </button>
          <button
            type="button"
            aria-pressed={mine}
            onClick={() => setMine(true)}
          >
            Mine
          </button>
        </div>
        <button
          type="button"
          className="button button-navy"
          onClick={() => setOpen("new")}
        >
          <Plus size={17} aria-hidden="true" />
          Add a task
        </button>
      </div>
      {error && !open && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {open && (
        <section className="admin-editor" ref={panel}>
          <h2>{item ? "Task" : "New task"}</h2>
          <form
            key={key}
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const value = Object.fromEntries(
                new FormData(event.currentTarget),
              );
              void send(
                item
                  ? { action: "edit", id: item.id, ...value }
                  : { action: "add", ...value },
              ).then((saved) => saved && setOpen(null));
            }}
          >
            <div className="admin-fields">
              <label className="full">
                What needs doing?
                <input
                  name="title"
                  required
                  maxLength={200}
                  defaultValue={item?.title}
                />
              </label>
              <label>
                Who will do it?
                <select
                  name="assignee_id"
                  defaultValue={item?.assignee_id || ""}
                >
                  <option value="">Nobody yet</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                      {person.id === me ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                When is it due?
                <input
                  type="date"
                  name="due_on"
                  defaultValue={item?.due_on || ""}
                />
              </label>
              <label>
                Where is it now?
                <select name="status" defaultValue={item?.status || "todo"}>
                  {taskColumns.map((column) => (
                    <option key={column.status} value={column.status}>
                      {column.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                How important is it?
                <select
                  name="priority"
                  defaultValue={item?.priority || "normal"}
                >
                  <option value="normal">Normal</option>
                  <option value="high">Important</option>
                </select>
              </label>
              <label>
                Notes (optional)
                <textarea
                  name="notes"
                  rows={3}
                  maxLength={4000}
                  defaultValue={item?.notes}
                />
              </label>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              {item && (admin || item.author_id === me) && (
                <button
                  type="button"
                  className="button button-outline task-delete"
                  disabled={busy}
                  onClick={async () => {
                    if (await askFirst(`Delete "${item.title}"?`, "Delete"))
                      void send({ action: "delete", id: item.id }).then(
                        (saved) => saved && setOpen(null),
                      );
                  }}
                >
                  Delete
                </button>
              )}
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setOpen(null);
                }}
              >
                Cancel
              </button>
              <button className="button button-navy" disabled={busy}>
                {busy ? "Saving…" : item ? "Save task" : "Add task"}
              </button>
            </div>
          </form>
        </section>
      )}
      <div className="board">
        {taskColumns.map((column) => {
          const inside = shown.filter((task) => task.status === column.status);
          return (
            <section
              key={column.status}
              className={`board-column ${column.status}${over === column.status ? " over" : ""}`}
              aria-label={column.label}
              onDragOver={(event) => {
                event.preventDefault();
                setOver(column.status);
              }}
              onDragLeave={() => setOver("")}
              onDrop={(event) => {
                event.preventDefault();
                setOver("");
                move(event.dataTransfer.getData("text/plain"), column.status);
              }}
            >
              <h2>
                {column.label} <span>{inside.length}</span>
              </h2>
              {inside.map((task) => {
                const when = due(task, today);
                return (
                  <article
                    key={task.id}
                    className="task"
                    draggable
                    onDragStart={(event) =>
                      event.dataTransfer.setData("text/plain", task.id)
                    }
                  >
                    <h3>
                      <button type="button" onClick={() => setOpen(task)}>
                        {task.title}
                      </button>
                    </h3>
                    {(when || task.priority === "high") && (
                      <p className="task-facts">
                        {task.priority === "high" && (
                          <span className="important">
                            <Flag size={14} aria-hidden="true" /> Important
                          </span>
                        )}
                        {when && (
                          <span className={when.late ? "late" : undefined}>
                            <CalendarClock size={14} aria-hidden="true" />{" "}
                            {when.text}
                          </span>
                        )}
                      </p>
                    )}
                    <div className="task-foot">
                      {task.assignee_id ? (
                        <span className="task-person">
                          <span
                            className="ws-avatar small"
                            style={tint(task.assignee_id)}
                            aria-hidden="true"
                          >
                            {initials(nameOf(task.assignee_id))}
                          </span>
                          {nameOf(task.assignee_id)}
                        </span>
                      ) : (
                        <span className="task-person none">Nobody yet</span>
                      )}
                      <select
                        className={`task-status ${task.status}`}
                        aria-label={`Where is ${task.title}?`}
                        value={task.status}
                        disabled={busy}
                        onChange={(event) =>
                          move(task.id, event.target.value as Task["status"])
                        }
                      >
                        {taskColumns.map((c) => (
                          <option key={c.status} value={c.status}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                );
              })}
              {!inside.length && (
                <p className="board-empty">
                  {column.status === "done"
                    ? "Finished tasks land here."
                    : "Nothing here."}
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
