import { portalAccess } from "@/lib/access";
import { AccessManagement } from "@/components/access-management";
import Link from "next/link";
export default async function AccessManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const query = await searchParams;
  const page = Math.min(
    100000,
    Math.max(0, Number.parseInt(query.page || "0", 10) || 0),
  );
  const { db, role } = await portalAccess();
  if (role !== "super_admin")
    return <p role="alert">Super administrator access is required.</p>;
  const [requests, members, profiles] = await Promise.all([
    db
      .from("registration_requests")
      .select(
        "id,email,status,created_at,user_id,school_access_codes(role,grade)",
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(page * 30, page * 30 + 29),
    db.from("safety_members").select("user_id"),
    db
      .from("profiles")
      .select("id,display_name,active")
      .eq("active", true)
      .limit(300),
  ]);
  return (
    <>
      <h1>School access approvals.</h1>
      <p>
        Verify school eligibility, the assigned grade and any required guardian
        authorisation before approving an account. Codes are single use and
        expire after 14 days.
      </p>
      {requests.error || members.error || profiles.error ? (
        <p role="alert">
          Account management is unavailable. Check migrations and provider
          configuration.
        </p>
      ) : (
        <>
          <AccessManagement
            requests={(requests.data || []).map((r) => {
              const code = Array.isArray(r.school_access_codes)
                ? r.school_access_codes[0]
                : r.school_access_codes;
              return { ...r, requested_role: code?.role, grade: code?.grade };
            })}
            members={members.data || []}
            profiles={profiles.data || []}
          />
          <nav className="portal-toolbar" aria-label="Account request pages">
            {page > 0 && (
              <Link href={`/portal/access?page=${page - 1}`}>
                Previous requests
              </Link>
            )}
            {requests.data?.length === 30 && (
              <Link href={`/portal/access?page=${page + 1}`}>
                More requests
              </Link>
            )}
          </nav>
        </>
      )}
    </>
  );
}
