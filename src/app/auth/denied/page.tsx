import Link from "next/link";
export const metadata = {
  title: "Staff access required",
  robots: { index: false, follow: false },
};
export default function Denied() {
  return (
    <main id="main-content" className="container">
      <div className="setup-panel">
        <h1>Access is not enabled.</h1>
        <p>
          Your account does not have an active staff role. Contact your school
          administrator to verify your access.
        </p>
        <Link className="text-link" href="/login">
          Return to sign-in
        </Link>
      </div>
    </main>
  );
}
