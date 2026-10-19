import Link from "next/link";
import Image from "next/image";
import { school } from "@/lib/catalog";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-school">
          <Image
            className="school-seal"
            src="/school-crest.svg"
            alt="Tebogwana school crest: an open book and five gears, with the motto Embracing our tomorrow"
            width={1380}
            height={1465}
          />
          <p>{school.name}</p>
        </div>
        <div>
          <h2>The school</h2>
          <Link href="/about">About Tebogwana</Link>
          <Link href="/vision-and-mission">Vision & mission</Link>
          <Link href="/leadership">Leadership</Link>
          <Link href="/educators">Our educators</Link>
        </div>
        <div>
          <h2>Learning & life</h2>
          <Link href="/departments">Academics</Link>
          <Link href="/engineering">Engineering</Link>
          <Link href="/projects">Projects & innovation</Link>
          <Link href="/news">School news</Link>
          <Link href="/gallery">School gallery</Link>
        </div>
        <div>
          <h2>Useful information</h2>
          <Link href="/admissions">Admissions</Link>
          <Link href="/events">School calendar</Link>
          <Link href="/resources">Resources & downloads</Link>
          <Link href="/policies">School policies</Link>
          <Link href="/contact">Contact the school</Link>
          <Link href="/login">Staff portal ↗</Link>
        </div>
      </div>
      <div className="container footer-signature" aria-hidden="true">
        Tebogwana<span>.</span>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} Tebogwana Engineering School of
          Specialisation
        </span>
        <Link href="/privacy">Privacy notice</Link>
        <span>
          Designed & developed by <strong>OMNITECHWORKS (PTY) LTD</strong>
        </span>
      </div>
    </footer>
  );
}
