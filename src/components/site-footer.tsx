import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { school } from "@/lib/catalog";
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="footer-identity">
            <Image
              src="/school-mark.svg"
              alt="Tebogwana shield"
              width={68}
              height={70}
            />
            <div className="footer-wordmark">
              TEBOGWANA
              <span>
                ENGINEERING SCHOOL
                <br />
                OF SPECIALISATION
              </span>
            </div>
          </div>
          <p>{school.motto}.</p>
        </div>
        <div>
          <h2>Explore</h2>
          <Link href="/about">Our school</Link>
          <Link href="/departments">Academics</Link>
          <Link href="/projects">Engineering & innovation</Link>
          <Link href="/admissions">Admissions</Link>
        </div>
        <div>
          <h2>Stay connected</h2>
          <Link href="/news">News & announcements</Link>
          <Link href="/events">School calendar</Link>
          <Link href="/resources">Resources & downloads</Link>
          <Link href="/contact">
            Contact the school <ArrowUpRight size={14} />
          </Link>
        </div>
        <div>
          <h2>For our community</h2>
          <Link href="/educators">Educator directory</Link>
          <Link href="/policies">School policies</Link>
          <Link href="/privacy">Privacy notice</Link>
          <Link href="/login">
            Staff portal <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} Tebogwana Engineering School of
          Specialisation
        </span>
        <span>
          Designed & developed by <strong>OMNITECHWORKS (PTY) LTD</strong>
        </span>
      </div>
    </footer>
  );
}
