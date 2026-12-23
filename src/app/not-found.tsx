import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrokenGear } from "@/components/gears";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

const places = [
  ["/departments", "Subjects & learning"],
  ["/admissions", "Admissions"],
  ["/news", "News & announcements"],
  ["/contact", "Contact the school"],
];

export default function NotFound() {
  return (
    <main id="main-content" className="problem-screen">
      <div className="container missing">
        <p className="missing-number" role="img" aria-label="Error 404">
          <span aria-hidden="true">4</span>
          <BrokenGear />
          <span aria-hidden="true">4</span>
        </p>
        <div>
          <h1>This page is a missing part.</h1>
          <p>
            The address may be wrong, or the page may have moved or not been
            published yet.
          </p>
          <Link className="button button-accent" href="/">
            Back to the home page
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <nav aria-label="Popular pages">
          <h2>Were you looking for one of these?</h2>
          <ul>
            {places.map(([href, label]) => (
              <li key={href}>
                <Link href={href}>
                  {label}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
