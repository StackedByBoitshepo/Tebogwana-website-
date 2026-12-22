"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { useRouter } from "next/navigation";
export function PortalSignout({
  className = "text-link",
}: {
  className?: string;
}) {
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <>
      <button
        className={className}
        onClick={async () => {
          const { error } = await browserClient().auth.signOut({
            scope: "local",
          });
          if (error) {
            setError("Sign-out failed. Please try again.");
            return;
          }
          router.replace("/login");
          router.refresh();
        }}
      >
        Sign out
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
