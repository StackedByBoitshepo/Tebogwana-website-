"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { navigation, pages } from "@/lib/catalog";

export function SiteHeader() {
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
        <Link href="/" className="brand" aria-label="Tebogwana home">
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
        <button
          ref={menuRef}
          className="menu-toggle icon-button"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
        <nav
          ref={navRef}
          id="main-nav"
          className={open ? "main-nav is-open" : "main-nav"}
          aria-label="Main navigation"
        >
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
                <Link
                  className="nav-overview"
                  href={nav.href}
                  onClick={(event) => {
                    setOpen(false);
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open");
                  }}
                >
                  Explore {nav.label.toLowerCase()} <ArrowRight size={18} />
                </Link>
                {nav.items.map((slug) => (
                  <Link
                    key={slug}
                    href={`/${slug}`}
                    aria-current={path === `/${slug}` ? "page" : undefined}
                    onClick={(event) => {
                      setOpen(false);
                      event.currentTarget
                        .closest("details")
                        ?.removeAttribute("open");
                    }}
                  >
                    {pages.find((page) => page.slug === slug)?.title}
                  </Link>
                ))}
              </div>
            </details>
          ))}
          <Link
            className="contact-nav"
            href="/contact"
            onClick={() => setOpen(false)}
          >
            Contact <ArrowRight size={16} />
          </Link>
        </nav>
      </div>
    </header>
  );
}
