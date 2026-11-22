"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { modules } from "@/lib/modules";
import { browserClient } from "@/lib/supabase/browser";
export function PortalShell({
  role,
  email,
  children,
}: {
  role: string;
  email: string;
  children: React.ReactNode;
}) {
  const path = usePathname(),
    router = useRouter();
  return (
    <main id="main-content" className="portal">
      <aside className="portal-sidebar" aria-label="Staff navigation">
        <div className="eyebrow dark">SCHOOL WORKSPACE</div>
        <Link className={path === "/admin" ? "selected" : ""} href="/admin">
          Overview
        </Link>
        <Link href="/portal">Learning library</Link>
        <Link href="/portal/safety">Safety inbox · designated members</Link>
        {role === "super_admin" && (
          <Link href="/portal/access">Accounts & safety membership</Link>
        )}
        {Object.entries(modules)
          .filter(
            ([, m]) =>
              (!m.superOnly || role === "super_admin") &&
              (role !== "educator" || m.educator),
          )
          .map(([key, m]) => (
            <Link
              className={path === `/admin/${key}` ? "selected" : ""}
              key={key}
              href={`/admin/${key}`}
            >
              {m.label}
            </Link>
          ))}
        <Link href="/" target="_blank">
          View school website ↗
        </Link>
      </aside>
      <div className="portal-main">
        <div className="portal-top">
          <div>
            <h1>School administration</h1>
            <p>
              {email} · {role.replaceAll("_", " ")}
            </p>
          </div>
          <button
            className="button button-outline"
            onClick={async () => {
              await browserClient().auth.signOut({ scope: "local" });
              router.replace("/login");
              router.refresh();
            }}
          >
            Sign out
          </button>
        </div>
        {children}
      </div>
    </main>
  );
}
