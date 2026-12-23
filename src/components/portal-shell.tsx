"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  ExternalLink,
  House,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { visibleGroups, mobilePrimary } from "@/lib/portal-nav";
import { roleNames } from "@/lib/portal-home";
import { NoticeIcon } from "./notice-icon";
import { browserClient } from "@/lib/supabase/browser";

export function PortalShell({
  role,
  email,
  name = "",
  safety = false,
  unread = 0,
  children,
}: {
  role: string;
  email: string;
  name?: string;
  safety?: boolean;
  unread?: number;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const groups = visibleGroups(role, safety);
  const roleLabel = roleNames[role] || role;
  const initials = ((name || email)[0] || "?").toUpperCase();

  // A tap that navigates should close the sheet behind it.
  useEffect(() => setMenuOpen(false), [path]);

  // While the menu covers the page, Escape closes it and the page behind it
  // stays put.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  async function signOut() {
    await browserClient().auth.signOut({ scope: "local" });
    router.replace("/login");
    router.refresh();
  }

  const badge = (href: string) =>
    href === "/portal/staffroom" && unread > 0 ? (
      <b className="count">
        {unread > 99 ? "99+" : unread}
        <span className="sr-only"> new</span>
      </b>
    ) : null;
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
        <details
          className="ws-group"
          key={`${group.title}-${group.items.some((item) => item.href === path)}`}
          open={!group.folded || group.items.some((item) => item.href === path)}
        >
          <summary className="ws-group-title">
            <group.icon size={14} aria-hidden="true" />
            {group.title}
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          {group.items.map((item) => (
            <Link
              className={`ws-link${path === item.href ? " selected" : ""}`}
              aria-current={path === item.href ? "page" : undefined}
              key={item.href}
              href={item.href}
            >
              {item.href === "/admin/announcements" ? (
                <NoticeIcon size={13} />
              ) : (
                <item.icon size={16} aria-hidden="true" />
              )}
              <span>{item.label}</span>
              {badge(item.href)}
            </Link>
          ))}
        </details>
      ))}
      <a
        className="ws-link ws-external"
        href="/"
        target="_blank"
        rel="noreferrer"
      >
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
          <Link className="ws-account-link" href="/portal/account">
            <span className="ws-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="ws-account-text">
              <strong title={email}>{name || email}</strong>
              <small>{roleLabel}</small>
              <span className="sr-only">, open your account</span>
            </span>
          </Link>
          <button
            type="button"
            className="ws-signout"
            onClick={signOut}
            title="Sign out"
          >
            <LogOut size={15} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <header className="ws-topbar">
        <Link className="ws-topbar-title" href="/admin">
          <Image
            src="/school-crest.svg?v=4"
            alt=""
            width={1380}
            height={1465}
          />
          Tebogwana staff
        </Link>
        <Link href="/portal/account" className="ws-avatar">
          <span aria-hidden="true">{initials}</span>
          <span className="sr-only">Your account</span>
        </Link>
      </header>

      {menuOpen && (
        <div className="ws-sheet">
          <div className="ws-sheet-top">
            <strong>Everything</strong>
            <button
              type="button"
              className="ws-menu-button"
              onClick={() => setMenuOpen(false)}
            >
              <X size={20} aria-hidden="true" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <nav className="ws-nav" aria-label="Everything">
            {nav}
          </nav>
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
            <span className="ws-tab-icon">
              <item.icon size={22} aria-hidden="true" />
              {badge(item.href)}
            </span>
            {item.label}
          </Link>
        ))}
        <button
          type="button"
          className={menuOpen ? "selected" : ""}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="ws-tab-icon">
            <Menu size={22} aria-hidden="true" />
          </span>
          More
        </button>
      </nav>
    </div>
  );
}
