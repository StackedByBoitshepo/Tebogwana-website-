"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Gears } from "@/components/gears";

/** What people see when a page breaks, on the website and in the workspace. */
export function ProblemScreen({
  error,
  retry,
  workspace,
}: {
  error: unknown;
  retry: () => void;
  /** Where the workspace starts for this person, when inside it. */
  workspace?: "/admin" | "/portal";
}) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const check = () => setOffline(!navigator.onLine);
    check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, []);
  // Matches the entry in the server log, and says nothing about the fault.
  const reference =
    error instanceof Error && "digest" in error ? String(error.digest) : "";
  const content = (
    <div className="problem-body">
      <Gears stuck />
      <h1>{offline ? "You are offline." : "Something has jammed."}</h1>
      <p role="alert">
        {offline
          ? "Check your connection, then try again."
          : "This page could not load. The fault is on our side, not yours. Try again in a moment."}
      </p>
      <div className="problem-actions">
        <button
          type="button"
          className="button button-accent"
          onClick={() => retry()}
        >
          Try again
        </button>
        <Link className="problem-link" href={workspace ?? "/"}>
          {workspace ? "Back to your workspace" : "Back to the home page"}
        </Link>
      </div>
      {!offline && (
        <p className="problem-note">
          Still not working? <Link href="/contact">Tell the school office</Link>
          {reference && (
            <>
              {" "}
              and give this reference: <code>{reference}</code>
            </>
          )}
        </p>
      )}
    </div>
  );
  return workspace ? (
    <div className="problem-screen problem-workspace">{content}</div>
  ) : (
    <main id="main-content" className="problem-screen">
      <div className="container">{content}</div>
    </main>
  );
}
