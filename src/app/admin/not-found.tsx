import Link from "next/link";
import { BrokenGear } from "@/components/gears";

export default function WorkspaceNotFound() {
  return (
    <div className="problem-screen problem-workspace">
      <div className="problem-body">
        <BrokenGear />
        <h1>That page is not in your workspace.</h1>
        <p>
          It may have been moved or deleted, or your role may not include it.
          Ask a super administrator if you need it.
        </p>
        <div className="problem-actions">
          <Link className="button button-accent" href="/admin">
            Back to your workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
