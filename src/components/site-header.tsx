"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  GraduationCap,
  LogIn,
  Mail,
  Menu,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import { navigation, pages } from "@/lib/catalog";
import { NoticeIcon } from "./notice-icon";

export function SiteHeader({
  notice,
  contact,
}: {
  notice?: { id: string; title: string; fresh: boolean } | null;
  contact: { telephone: string; telephoneLink: string; email: string };
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    function closeMenus() {
      navRef.current
        ?.querySelectorAll("details[open]")
        .forEach((element) => element.removeAttribute("open"));
      setOpen(false);
    }
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      )
        closeMenus();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const details = document.activeElement?.closest("details");
      if (details?.open) details.querySelector("summary")?.focus();
      else if (headerRef.current?.contains(document.activeElement))
        menuRef.current?.focus();
      closeMenus();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  // On a phone the menu covers the page, so the page behind it stays put. A
  // tap that goes somewhere closes it, as does turning the phone to a width
  // where the full menu fits.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 901px)");
    const widened = () => wide.matches && setOpen(false);
    wide.addEventListener("change", widened);
    document.body.style.overflow = "hidden";
    return () => {
      wide.removeEventListener("change", widened);
      document.body.style.overflow = "";
    };
  }, [open]);
  const close = (event: React.MouseEvent<HTMLElement>) => {
    setOpen(false);
    event.currentTarget.closest("details")?.removeAttribute("open");
  };
  return (
    <header className="site-header" ref={headerRef}>
      <div className="utility">
        <div className="container utility-inner">
          <span>TEBOGWANA / TESS</span>
          <div>
            <Link href="/speak-up">Speak Up</Link>
            <Link href="/resources">Resources & downloads</Link>
            <Link href="/login">
              School portal <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
      <div className="container header-inner">
        <Link href="/" className="brand">
          <span className="brand-crest">
            <Image
              src="/school-crest.svg?v=4"
              alt=""
              width={1380}
              height={1465}
              priority
            />
          </span>
          <span>
            <strong>TEBOGWANA</strong>
            <small>
              ENGINEERING SCHOOL
              <br />
              OF SPECIALISATION
            </small>
          </span>
        </Link>
        <Link href="/news" className="header-notice" title="Announcements">
          <NoticeIcon />
          <span className="sr-only">Announcements</span>
          {notice?.fresh && (
            <span className="header-notice-new">
              <span className="sr-only">, new: {notice.title}</span>
            </span>
          )}
        </Link>
        <button
          ref={menuRef}
          className="menu-toggle icon-button"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
        <nav
          ref={navRef}
          id="main-nav"
          className={open ? "main-nav is-open" : "main-nav"}
          aria-label="Main navigation"
        >
          <div className="nav-quick">
            <Link href="/news" onClick={close}>
              <NoticeIcon />
              Announcements
            </Link>
            <Link href="/opportunities" onClick={close}>
              <GraduationCap size={22} aria-hidden="true" />
              Bursaries and applying
            </Link>
            <Link href="/events" onClick={close}>
              <CalendarDays size={22} aria-hidden="true" />
              School calendar
            </Link>
            <Link href="/speak-up" onClick={close}>
              <ShieldCheck size={22} aria-hidden="true" />
              Report bullying
            </Link>
          </div>
          {navigation.map((nav) => (
            <details
              key={nav.label}
              name="school-navigation"
              className={
                nav.items.includes(path.split("/")[1])
                  ? "nav-group active"
                  : "nav-group"
              }
            >
              <summary>
                {nav.label}
                <ChevronDown size={11} />
              </summary>
              <div className="nav-dropdown">
                <Link className="nav-overview" href={nav.href} onClick={close}>
                  Explore {nav.label.toLowerCase()} <ArrowRight size={18} />
                </Link>
                {nav.items.map((slug) => (
                  <Link
                    key={slug}
                    href={`/${slug}`}
                    aria-current={path === `/${slug}` ? "page" : undefined}
                    onClick={close}
                  >
                    {pages.find((page) => page.slug === slug)?.title}
                  </Link>
                ))}
              </div>
            </details>
          ))}
          <Link className="contact-nav" href="/contact" onClick={close}>
            Contact <ArrowRight size={16} />
          </Link>
          <div className="nav-reach">
            <a href={`tel:${contact.telephoneLink}`}>
              <Phone size={18} aria-hidden="true" />
              Call the school
            </a>
            <a href={`mailto:${contact.email}`}>
              <Mail size={18} aria-hidden="true" />
              Email
            </a>
            <Link href="/login" onClick={close}>
              <LogIn size={18} aria-hidden="true" />
              School portal
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
