import { notFound } from "next/navigation";
import { pageAccess } from "@/lib/access";
import { modules } from "@/lib/modules";
import { AdminModule } from "@/components/admin-module";
import { WebsiteSettings } from "@/components/website-settings";
import { configured } from "@/lib/supabase/server";
export default async function ModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  if (!configured()) return null;
  const { module } = await params;
  const m = Object.hasOwn(modules, module) ? modules[module] : undefined;
  if (!m) notFound();
  const { role } = await pageAccess();
  if (
    (m.superOnly && role !== "super_admin") ||
    (role === "educator" && !m.educator)
  )
    notFound();
  return module === "website_settings" ? (
    <WebsiteSettings />
  ) : (
    <AdminModule key={module} module={module} role={role} />
  );
}
