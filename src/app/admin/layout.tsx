import { pageAccess } from "@/lib/access";
import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { PortalShell } from "@/components/portal-shell";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "School administration",
  robots: { index: false, follow: false },
};
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!configured()) return <SetupPanel />;
  const session = await pageAccess();
  return (
    <PortalShell
      role={session.role}
      email={session.user.email || "Staff account"}
    >
      {children}
    </PortalShell>
  );
}
