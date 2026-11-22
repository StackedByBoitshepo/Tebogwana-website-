import Link from "next/link";
import { Database } from "lucide-react";
export function SetupPanel() {
  return (
    <main id="main-content" className="container">
      <div className="setup-panel">
        <Database size={30} className="mb-6" />
        <div className="eyebrow dark">STAFF PLATFORM / SETUP REQUIRED</div>
        <h1>Ready for your school’s connection.</h1>
        <p>
          The staff portal uses Supabase authentication and PostgreSQL. Connect
          the school’s project to enable secure sign-in and content
          administration.
        </p>
        <ul>
          <li>
            Use the reviewed school setup in the project deployment guide.
            Shared Braintiq uses its isolated school migration; standalone
            migrations must not be applied to the shared project.
          </li>
          <li>
            Set the Supabase URL and publishable key in <code>.env.local</code>.
          </li>
          <li>
            Provision the first authorised administrator and enrol two-factor
            authentication.
          </li>
        </ul>
        <p>
          Deployment, email and administrator instructions are included in the
          project’s <code>docs</code> folder.
        </p>
        <Link className="text-link" href="/">
          ← Return to the school website
        </Link>
      </div>
    </main>
  );
}
