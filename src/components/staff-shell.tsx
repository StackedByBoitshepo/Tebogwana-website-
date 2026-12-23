import "server-only";
import { PortalShell } from "@/components/portal-shell";
import type { accountAccess } from "@/lib/access";

type Session = Awaited<ReturnType<typeof accountAccess>>;

// The one frame around every staff page. /admin and /portal both use it, so
// opening the Staffroom no longer drops people out of the workspace.
export async function StaffShell({
  session,
  children,
}: {
  session: Session;
  children: React.ReactNode;
}) {
  const [{ data: profile }, { data: safety }, { data: unread }] =
    await Promise.all([
      session.db
        .from("profiles")
        .select("display_name")
        .eq("id", session.user.id)
        .maybeSingle(),
      session.db.rpc("is_safety_member"),
      session.db.rpc("staff_unread"),
    ]);
  const waiting = Object.values((unread || {}) as Record<string, number>);
  return (
    <PortalShell
      role={session.role}
      email={session.user.email || "Staff account"}
      name={profile?.display_name || ""}
      safety={safety === true}
      unread={waiting.reduce((sum, n) => sum + n, 0)}
    >
      {children}
    </PortalShell>
  );
}
