"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ExternalLink, House, LogOut, Menu, X } from "lucide-react";
import { visibleGroups, mobilePrimary } from "@/lib/portal-nav";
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
  const path = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const groups = visibleGroups(role);
  const roleLabel = role.replaceAll("_", " ");
  const initials = (email[0] || "?").toUpperCase();

  // A tap that navigates should close the sheet behind it.
  useEffect(() => setMenuOpen(false), [path]);

  async function signOut() {
    await browserClient().auth.signOut({ scope: "local" });
    router.replace("/login");
    router.refresh();
  }

  const nav = (
    <>
      <Link
        className={`ws-link ws-home${path === "/admin" ? " selected" : ""}`}
        href="/admin"
      >
        <House size={16} aria-hidden="true" />
        Home
      </Link>
      {groups.map((group) => (
        <div className="ws-group" key={group.title}>
          <p className="ws-group-title">
            <group.icon size={13} aria-hidden="true" />
            {group.title}
          </p>
          {group.items.map((item) => (
            <Link
              className={`ws-link${path === item.href ? " selected" : ""}`}
              key={item.href}
              href={item.href}
            >
              {item.label}
            </Link>
          ))}
        </div>
      ))}
      <a className="ws-link ws-external" href="/" target="_blank">
        <ExternalLink size={14} aria-hidden="true" />
        View the website
      </a>
    </>
  );

  return (
    <div className="workspace" data-menu={menuOpen ? "open" : "closed"}>
      <aside className="ws-sidebar" aria-label="Workspace navigation">
        <Link className="ws-brand" href="/admin">
          <Image
            src="/school-crest.svg?v=4"
            alt=""
            width={1380}
            height={1465}
          />
          <span>
            <strong>Tebogwana</strong>
            <small>Staff workspace</small>
          </span>
        </Link>
        <nav className="ws-nav">{nav}</nav>
        <div className="ws-account">
          <span className="ws-avatar" aria-hidden="true">
            {initials}
          </span>
          <span className="ws-account-text">
            <strong>{email}</strong>
            <small>{roleLabel}</small>
          </span>
          <button
            type="button"
            className="ws-signout"
            onClick={signOut}
            aria-label="Sign out"
          >
            <LogOut size={15} aria-hidden="true" />
          </button>
        </div>
      </aside>

      <header className="ws-topbar">
        <button
          type="button"
          className="ws-menu-button"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
          <span className="sr-only">
            {menuOpen ? "Close menu" : "Open menu"}
          </span>
        </button>
        <span className="ws-topbar-title">Tebogwana staff</span>
        <span className="ws-avatar" aria-hidden="true">
          {initials}
        </span>
      </header>

      {menuOpen && (
        <div className="ws-sheet">
          <nav className="ws-nav">{nav}</nav>
          <button type="button" className="ws-sheet-signout" onClick={signOut}>
            <LogOut size={15} aria-hidden="true" />
            Sign out of {email}
          </button>
        </div>
      )}

      <main id="main-content" className="ws-main">
        {children}
      </main>

      <nav className="ws-tabbar" aria-label="Quick navigation">
        {mobilePrimary.map((item) => (
          <Link
            className={path === item.href ? "selected" : ""}
            key={item.href}
            href={item.href}
          >
            <item.icon size={19} aria-hidden="true" />
            {item.label}
          </Link>
        ))}
        <button
          type="button"
          className={menuOpen ? "selected" : ""}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Menu size={19} aria-hidden="true" />
          More
        </button>
      </nav>
    </div>
  );
}
