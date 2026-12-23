"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const key = "tebogwana-cookie-notice";
// The site has nothing optional to accept or refuse, so this only tells people
// what happens. It appears once per browser. The workspace leaves it out: it
// would lie over the message box, and staff pass the sign-in page first.
export function CookieNotice() {
  const [show, setShow] = useState(false);
  const inside = /^\/(admin|portal)(\/|$)/.test(usePathname());
  useEffect(() => {
    try {
      setShow(!localStorage.getItem(key));
    } catch {
      /* Storage is switched off. Nothing could remember the answer. */
    }
  }, []);
  if (!show || inside) return null;
  return (
    <section className="cookie-notice" aria-label="Cookies">
      <p>
        We only use cookies that keep the school portal signed in. No adverts,
        no tracking. <Link href="/cookies">Cookie policy</Link>
      </p>
      <button
        type="button"
        onClick={() => {
          setShow(false);
          try {
            localStorage.setItem(key, "1");
          } catch {
            /* As above. */
          }
        }}
      >
        OK
      </button>
    </section>
  );
}
