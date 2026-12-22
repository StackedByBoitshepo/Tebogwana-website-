"use client";
import { useEffect, useState } from "react";
import { AdminModule } from "@/components/admin-module";

// Development only: answers the list's own requests with sample rows.
export function SampleTable({ role }: { role: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = String(input);
      if (!url.startsWith("/api/admin/")) return real(input, init);
      const records = Array.from({ length: 12 }, (_, i) => ({
        id: `row-${i}`,
        title: `Sample announcement number ${i + 1} about something at school`,
        status: i % 3 ? "published" : "draft",
        visibility: i % 4 ? "public" : "restricted",
        body: "Sample text.",
      }));
      return Response.json(
        url.includes("options") ? {} : { records, count: records.length },
      );
    };
    setReady(true);
    return () => {
      window.fetch = real;
    };
  }, []);
  return ready ? <AdminModule module="announcements" role={role} /> : null;
}
