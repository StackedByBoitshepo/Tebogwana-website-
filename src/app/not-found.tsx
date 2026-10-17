import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main-content" className="container empty-state">
      <span className="eyebrow dark">404 / PAGE NOT FOUND</span>
      <h1>Let’s get you back on course.</h1>
      <p>This page may have moved or is not published.</p>
      <Link className="button button-navy" href="/">
        Return home
      </Link>
    </main>
  );
}
