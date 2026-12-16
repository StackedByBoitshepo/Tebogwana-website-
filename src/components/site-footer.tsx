import Link from "next/link";
import Image from "next/image";
import { school } from "@/lib/catalog";
import { schoolContact } from "@/lib/school-contact";
import { settings } from "@/lib/content";

export async function SiteFooter() {
  const contact = await settings("contact");
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-school">
          <Image
            className="school-seal"
            src="/school-crest.svg?v=4"
            alt="Tebogwana school crest: an open book and five gears, with the motto Embracing our tomorrow"
            width={1380}
            height={1465}
          />
          <p>{school.name}</p>
          <address className="footer-contact">
            {schoolContact.streetAddress}
            <br />
            {schoolContact.postalAddress}
            <br />
            <a href={`tel:${schoolContact.telephoneLink}`}>
              {schoolContact.telephone}
            </a>
            <br />
            <a href={`mailto:${schoolContact.email}`}>{schoolContact.email}</a>
          </address>
          <div className="school-social">
            {[
              ["facebook_url", "Facebook"],
              ["instagram_url", "Instagram"],
              ["whatsapp_url", "Join the WhatsApp channel"],
              ["newsletter_url", "Subscribe to school news"],
            ].map(([key, label]) =>
              typeof contact[key] === "string" &&
              String(contact[key]).startsWith("https://") ? (
                <a
                  key={key}
                  href={String(contact[key])}
                  rel="noopener noreferrer"
                >
                  {label}
                </a>
              ) : null,
            )}
          </div>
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
          <Link href="/departments">Subjects & learning</Link>
          <Link href="/engineering">Engineering</Link>
          <Link href="/careers-in-engineering">Careers in Engineering</Link>
          <Link href="/projects">Projects & innovation</Link>
          <Link href="/news">School news</Link>
          <Link href="/gallery">School gallery</Link>
        </div>
        <div>
          <h2>Useful information</h2>
          <Link href="/speak-up">Speak Up · report bullying</Link>
          <Link href="/admissions">Admissions</Link>
          <Link href="/fees-and-uniform">Fees & uniform</Link>
          <Link href="/lost-property">Lost property</Link>
          <Link href="/events">School calendar</Link>
          <Link href="/resources">Resources & downloads</Link>
          <Link href="/policies">School policies</Link>
          <Link href="/contact">Contact the school</Link>
          <Link href="/portal">School portal ↗</Link>
        </div>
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
