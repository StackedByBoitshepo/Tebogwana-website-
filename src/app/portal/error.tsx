"use client";
import { ProblemScreen } from "@/components/problem-screen";

export default function WorkspaceError(props: {
  error: unknown;
  retry: () => void;
}) {
  return <ProblemScreen {...props} workspace="/portal" />;
}
