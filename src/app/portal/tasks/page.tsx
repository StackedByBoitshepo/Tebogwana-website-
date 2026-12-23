import { pageAccess } from "@/lib/access";
import { configured } from "@/lib/supabase/server";
import { TaskBoard } from "@/components/task-board";
import { todayZA } from "@/lib/opportunities";
import type { Task } from "@/lib/tasks";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tasks",
  robots: { index: false, follow: false },
};
const columns =
  "id,title,notes,status,priority,due_on,assignee_id,author_id,updated_at";

export default async function TasksPage() {
  if (!configured()) return null;
  const { db, user, role } = await pageAccess();
  const [open, done, people] = await Promise.all([
    db
      .from("staff_tasks")
      .select(columns)
      .neq("status", "done")
      .order("due_on", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true })
      .limit(300),
    db
      .from("staff_tasks")
      .select(columns)
      .eq("status", "done")
      .order("updated_at", { ascending: false })
      .limit(20),
    db.rpc("staff_directory"),
  ]);
  return (
    <>
      <h1>Tasks</h1>
      <p className="admin-hint">
        What the staff are working on. Anybody can add a task or move one along.
      </p>
      {open.error || done.error || people.error ? (
        <p role="alert" className="form-error">
          The tasks did not load. Refresh the page to try again.
        </p>
      ) : (
        <TaskBoard
          tasks={[...open.data, ...done.data] as Task[]}
          people={(people.data || []) as { id: string; name: string }[]}
          me={user.id}
          admin={["super_admin", "school_admin"].includes(role)}
          today={todayZA()}
        />
      )}
    </>
  );
}
