import Link from "next/link";
import { portalAccess } from "@/lib/access";
import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { PortalSignout } from "@/components/portal-signout";
import { StaffShell } from "@/components/staff-shell";
import { isStaff } from "@/lib/portal-home";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "School portal",
  robots: { index: false, follow: false },
};
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!configured()) return <SetupPanel />;
  const session = await portalAccess();
  if (isStaff(session.role))
    return <StaffShell session={session}>{children}</StaffShell>;
  return (
    <main id="main-content" className="container community-page">
      <p className="eyebrow dark">TEBOGWANA / SCHOOL PORTAL</p>
      <nav className="portal-toolbar" aria-label="School portal">
        <Link href="/portal">Learning library</Link>
        <Link href="/portal/account">Your account</Link>
        <PortalSignout />
      </nav>
      {children}
    </main>
  );
}
