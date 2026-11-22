import Link from "next/link";
import { portalAccess } from "@/lib/access";
import { configured } from "@/lib/supabase/server";
import { SetupPanel } from "@/components/setup-panel";
import { PortalSignout } from "@/components/portal-signout";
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
  return (
    <main id="main-content" className="container community-page">
      <p className="eyebrow dark">TEBOGWANA / SCHOOL PORTAL</p>
      <nav className="portal-toolbar" aria-label="School portal">
        <Link href="/portal">Learning library</Link>
        {!["learner", "parent"].includes(session.role) && (
          <>
            <Link href="/admin">Staff workspace</Link>
            <Link href="/portal/safety">Safety inbox</Link>
          </>
        )}
        {session.role === "super_admin" && (
          <Link href="/portal/access">Access approvals</Link>
        )}
        <Link href="/login">Account & password reset</Link>
        <PortalSignout />
      </nav>
      {children}
    </main>
  );
}
