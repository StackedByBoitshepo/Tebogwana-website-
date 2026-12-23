export type Task = {
  id: string;
  title: string;
  notes: string;
  status: "todo" | "doing" | "done";
  priority: "normal" | "high";
  due_on: string | null;
  assignee_id: string | null;
  author_id: string;
};
export const taskColumns = [
  { status: "todo", label: "To do" },
  { status: "doing", label: "Doing" },
  { status: "done", label: "Done" },
] as const;

const short = (day: string) =>
  new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
  }).format(new Date(`${day}T12:00:00+02:00`));
export function due(task: Pick<Task, "due_on" | "status">, today: string) {
  if (!task.due_on) return null;
  if (task.status === "done")
    return { late: false, text: `Due ${short(task.due_on)}` };
  if (task.due_on < today)
    return { late: true, text: `Late, was due ${short(task.due_on)}` };
  if (task.due_on === today) return { late: true, text: "Due today" };
  return { late: false, text: `Due ${short(task.due_on)}` };
}
