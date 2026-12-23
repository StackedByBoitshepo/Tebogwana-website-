import { notFound } from "next/navigation";
import { pages } from "@/lib/catalog";

// Checked here, above the loading screen. Once that has been sent the reply is
// already "200 OK", and a wrong address could no longer be a real 404. The
// loading screen covers only the section pages for the same reason: whether a
// single story exists is known only after asking the database.
export default async function SectionLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!pages.some((page) => page.slug === slug)) notFound();
  return children;
}
