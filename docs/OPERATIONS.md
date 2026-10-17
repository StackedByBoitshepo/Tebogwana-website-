# Maintenance, recovery and privacy operations

Operational owner: OMNITECHWORKS (PTY) LTD with school-approved access. The school remains responsible for approving content, lawful processing purposes, retention and access. Keep a named school system owner and Information Officer with verified contact details before launch.

## Routine maintenance

| Frequency        | Action                                                                                              | Evidence                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Each working day | Review failed sign-ins/provider alerts, unresolved enquiries, failed notifications and availability | Incident/ticket reference and action owner                       |
| Weekly           | Review audit logs, public content/image permissions, orphan uploads and storage growth              | Review record; remove confirmed orphans through Storage API only |
| Monthly          | Review least-privilege roles, departed staff, dependency/security updates and backup success        | Access review and tested release notes                           |
| Quarterly        | Restore an isolated backup and verify database plus sample file objects and permissions             | Timestamped restore report and corrective actions                |
| On every release | Run tests/build, review migrations, test preview and live acceptance, retain rollback reference     | Commit ID, test results and release owner                        |

Use version control for all changes. Review and lock dependencies, run `npm audit`, and test updates in a development project. Do not auto-update production dependencies without review. Monitor Supabase database health/auth logs/storage, Vercel request failures and latency, and notification webhook delivery. Configure alerts in school-approved provider accounts; no monitoring account was available to configure during local development. Logs must not contain enquiry bodies, passwords or service keys.

## Backup strategy and recovery

Agree recovery point and recovery time objectives with the school, then select provider backups/PITR and off-provider copies appropriate to those objectives. Do not assume a plan includes a particular retention period. Back up PostgreSQL data/schema/roles and **separately copy all Supabase Storage object bytes** to encrypted, access-controlled backup storage. Record the migration version, object manifests/checksums and snapshot time. Keep backup encryption and recovery credentials separate from the application.

Supabase database backups contain storage metadata, not the file objects. See [Supabase backups](https://supabase.com/docs/guides/platform/backups) and [object downloads](https://supabase.com/docs/guides/storage/management/download-objects). Use current supported CLI dump/export and Storage/S3-compatible APIs; never delete storage rows directly to clean up files.

Restore procedure:

1. Stop writes or place the affected service into maintenance, and record the incident and selected recovery point.
2. Restore into an isolated Supabase recovery project using the provider’s supported workflow. Do not overwrite the sole production copy during diagnosis.
3. Restore matching Storage objects with their original paths and access classifications. Compare object counts/checksums and metadata references. Restore auth configuration and SMTP/redirect settings separately where required.
4. Apply only migrations newer than the restored schema version. Reconfigure secrets locally; rotate compromised keys and verify disabled accounts remain disabled.
5. Test administrator MFA, educator/anonymous restrictions, published records, private downloads, enquiries and notification delivery. Run the live acceptance checklist with test fixtures.
6. Cut over only after the school’s authorised incident owner approves the verified recovery. Record elapsed recovery time and any data gap; preserve the old project for investigation until authorised disposal.

For a bad code release, redeploy the last known good Git commit/Vercel deployment. A code rollback does not reverse a database migration or delete newly collected data. Prefer forward-compatible migrations and a reviewed corrective migration.

## Personal-information handling

The application does not collect learner records, identity numbers, health data or admissions applications. Public admissions pages are informational. Contact collection is limited to name/email/subject/message and a consent timestamp. The contact form explicitly asks users to avoid sensitive learner information. Only authorised administrators can read enquiries. Public educator fields require express school approval. Image publication requires recorded authorisation and applicable consent.

Before launch, approve a data inventory: Supabase stores staff identifiers/profiles/roles, enquiries and files; Vercel serves application requests; Cloudflare checks CAPTCHA tokens; the selected email provider handles staff mail/auth emails; a chosen notification operator receives record references and a private portal link. Record actual regions, subprocessors, contracts, incident contacts and transfer arrangements. No assertion of POPIA certification or legal compliance is made by the code.

Define school-approved retention periods for pending/resolved enquiries, staff data, audit metadata, logs, storage and backups. Retention is deliberately not given an invented legal duration. The portal supports individual enquiry deletion and account deactivation; bulk retention jobs must be configured only after the school approves the schedule and scope. Delete associated notification records automatically through foreign-key cascades. Treat residual backups/caches according to the approved policy and tell requesters about applicable retention limits.

For access/correction/deletion requests, verify identity and authority, record a case reference, locate relevant records and obtain the responsible school officer’s decision. Correct factual staff data through the portal. Where an original enquiry requires correction or export, a specifically authorised operator may use a parameterised SQL transaction in the controlled database administration environment; update only the identified fields, retain an operational case reference, and verify the audit trigger. Do not copy private records into source code or support chat. Apply deletion only subject to the approved retention obligations; do not erase required evidence. Record completion and notify the requester through the authorised school channel.

## Incident response

Disable affected profiles immediately, revoke provider sessions, preserve relevant audit evidence and rotate exposed server secrets. Public uploads are intentionally public: unpublishing a page cannot recall files already downloaded or cached. For accidental publication, remove references and the public object, request provider cache invalidation where available, and escalate to the school’s Information Officer. Follow the school’s approved notification and reporting process. Verify recovery in an isolated environment before restoring service.
