"use client";
import { ProblemScreen } from "@/components/problem-screen";

export default function ErrorPage(props: {
  error: unknown;
  retry: () => void;
}) {
  return <ProblemScreen {...props} />;
}
