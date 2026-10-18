"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { navigation, pages } from "@/lib/catalog";
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return (
    <>
      <div className="utility">
        <div className="container flex justify-between gap-4">
          <span>EMBRACING OUR TOMORROW</span>
          <div className="flex gap-6">
            <Link href="/resources">Resources & downloads</Link>
            <Link href="/login">
              Staff portal <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand" aria-label="Tebogwana home">
            <span className="brand-crest">
              <Image
                src="/school-crest.jpeg"
                alt="Tebogwana school crest"
                width={53}
                height={61}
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
            className="menu-toggle icon-button"
            aria-expanded={open}
            aria-controls="main-nav"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav
            id="main-nav"
            className={open ? "main-nav is-open" : "main-nav"}
            aria-label="Main navigation"
          >
            {navigation.map((nav) => (
              <details
                key={nav.label}
                className={
                  nav.items.includes(path.split("/")[1])
                    ? "nav-group active"
                    : "nav-group"
                }
              >
                <summary>
                  {nav.label}
                  <ChevronDown size={12} />
                </summary>
                <div className="nav-dropdown">
                  {nav.items.map((slug) => (
                    <Link
                      onClick={(e) => {
                        setOpen(false);
                        e.currentTarget
                          .closest("details")
                          ?.removeAttribute("open");
                      }}
                      key={slug}
                      href={`/${slug}`}
                      aria-current={path === `/${slug}` ? "page" : undefined}
                    >
                      {pages.find((p) => p.slug === slug)?.title}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
            <Link
              onClick={() => setOpen(false)}
              className="contact-nav"
              href="/contact"
            >
              Contact us <ArrowUpRight size={15} />
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
