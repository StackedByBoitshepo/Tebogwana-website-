import Link from "next/link";
export const metadata = {
  title: "School access required",
  robots: { index: false, follow: false },
};
export default function Denied() {
  return (
    <main id="main-content" className="container">
      <div className="setup-panel">
        <h1>Access is not enabled.</h1>
        <p>
          Your account does not have the required active school role. Contact
          your school administrator to verify your access.
        </p>
        <p>
          <Link href="/register">
            Request learner or parent access with a school-issued code
          </Link>
        </p>
        <Link className="text-link" href="/login">
          Return to sign-in
        </Link>
      </div>
    </main>
  );
}
