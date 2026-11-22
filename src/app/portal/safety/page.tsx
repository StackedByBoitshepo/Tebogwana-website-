import { portalAccess } from "@/lib/access";
import { SafetyInbox } from "@/components/safety-inbox";
import Link from "next/link";
export default async function Safety({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const query = await searchParams;
  const page = Math.min(
    100000,
    Math.max(0, Number.parseInt(query.page || "0", 10) || 0),
  );
  const { db } = await portalAccess();
  const { data, error } = await db.rpc("safety_inbox", { p_page: page });
  return (
    <>
      <h1>Speak Up safety inbox.</h1>
      <p>
        Restricted to designated safety members with multi-factor
        authentication. Handle reports privately and follow the school&apos;s
        approved safeguarding procedure.
      </p>
      {error ? (
        <p role="alert">
          Access is restricted, or the safety service is not configured.
          Designated members must{" "}
          <Link href="/auth/mfa">verify with their authenticator</Link>. An
          administrator can confirm membership.
        </p>
      ) : (
        <>
          <SafetyInbox initial={data || []} />
          <nav className="portal-toolbar" aria-label="Report pages">
            {page > 0 && (
              <Link href={`/portal/safety?page=${page - 1}`}>
                Previous reports
              </Link>
            )}
            {data?.length === 50 && (
              <Link href={`/portal/safety?page=${page + 1}`}>
                Older reports
              </Link>
            )}
          </nav>
        </>
      )}
    </>
  );
}
