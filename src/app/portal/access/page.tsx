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
  const [requests, members, people, staff, invitations] = await Promise.all([
    db
      .from("registration_requests")
      .select("id,email,status,created_at,user_id,code_id")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(page * 30, page * 30 + 29),
    db.from("safety_members").select("user_id"),
    db
      .from("profiles")
      .select("id,display_name,active")
      .eq("active", true)
      .order("display_name")
      .limit(1000),
    db
      .from("user_roles")
      .select("user_id")
      .in("role", ["super_admin", "school_admin", "educator"])
      .limit(1000),
    db
      .from("staff_invitations")
      .select(
        "id,email,display_name,role,sent_at,accepted_at,code_expires_at,created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  // Learners and parents have accounts too, and cannot join the safety team.
  const profiles = (people.data || []).filter((person) =>
    staff.data?.some((row) => row.user_id === person.id),
  );
  const codeIds = (requests.data || []).map((r) => r.code_id);
  const codes = codeIds.length
    ? await db
        .from("school_access_codes")
        .select("id,role,grade")
        .in("id", codeIds)
    : { data: [], error: null };
  return (
    <>
      <h1>Invite &amp; approve</h1>
      <p className="admin-hint">
        Decide who can use the portal, and what they can do in it.
      </p>
      {requests.error ||
      members.error ||
      people.error ||
      staff.error ||
      codes.error ||
      invitations.error ? (
        <p role="alert" className="form-error">
          This page did not load. Refresh it to try again.
        </p>
      ) : (
        <>
          <AccessManagement
            requests={(requests.data || []).map((r) => {
              const code = codes.data?.find((c) => c.id === r.code_id);
              return { ...r, requested_role: code?.role, grade: code?.grade };
            })}
            members={members.data || []}
            profiles={profiles}
            invitations={invitations.data || []}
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
