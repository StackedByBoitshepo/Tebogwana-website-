# Architecture

## Shared Braintiq integration

The deployed school configuration shares `auth.users` with Braintiq and preserves its existing account trigger and public profile structure. School data lives in `tebogwana`, sensitive reports in `tebogwana_private`, and the current Data API exposes only `public.tebogwana_*` invoker bridges. The SDK maps school table/RPC names to those bridges. Storage uses three `tebogwana-` buckets. Existing application objects and global Auth settings remain unchanged.

Roles now include learner and parent, with school-code approval and grade-scoped read-only materials. School staff administration requires its own membership; sensitive safety access additionally requires appointment and MFA. Anonymous reporting uses a fixed-operation Edge bridge with platform-provided service credentials, independent readiness gates and no application identity/IP fields. See [Community features](COMMUNITY-FEATURES.md) for current boundaries. The architecture below describes the original standalone foundation; its invitation-only account lifecycle does not apply to shared Braintiq.

The public visitor reads approved content through server-rendered Next.js pages → a stateless Supabase publishable client → explicit public database views. Staff actions flow through authenticated Next.js route handlers → a request-scoped Supabase SSR client → PostgreSQL RLS and database triggers. The service-role client is server-only and used for invitations, abuse-protected enquiries and notification delivery.

## Data

The ordered migrations define profiles, roles, user_roles, educators, departments, school_projects, project_categories, announcements, events, gallery_items, documents, contact_enquiries, website_settings, media_assets, audit_logs, content_pages, project_media, educator_email_accounts and notification_outbox. The private schema stores only contact rate counters and internal functions. Database timestamps are UTC; all displayed and entered event times use Africa/Johannesburg / UTC+02:00.

`content_pages.slug` maps to one of the nineteen secondary public page routes. The home page uses the `homepage` setting. Category names are descriptive taxonomy only and make no claim that every category is a school programme. Public material must be explicitly published and public. Future-dated announcements are hidden until the publication instant. Restricted documents are available through the portal, not through public collections. Public educator projections exclude user linkage, account data and authorship. Only an expressly approved school email is stored on a public educator profile; provider mailbox records remain private.

Public views are intentionally security-definer, security-barrier views with explicit columns and publication filters. Anonymous users have no privileges on base application tables. Do not change these views to `security_invoker` without also redesigning anonymous RLS/table grants. Authenticated base-table access always passes RLS. Service-role keys bypass RLS and must remain server-only. All user account creation happens by invitation; auth metadata cannot grant roles.

Public search, category filtering and pagination use a security-invoker `browse_content` RPC with a fixed collection allowlist. It queries only published projections, binds search values, applies filters before counting/pagination and returns page totals. Search uses PostgreSQL web-search terms over title/body rather than an initial client-side subset. List pages contain 12 records; month calendars contain up to 100 events per result page and show pagination when more match. Month queries use South African boundaries and include overlapping events. Multi-day events appear on each applicable calendar day. GET forms and ordinary links preserve filters and work without JavaScript. The public API exposes the same browsing and rejects private collection names.

## Roles

| Capability                                   | Super admin | School admin | Educator        | Visitor |
| -------------------------------------------- | ----------- | ------------ | --------------- | ------- |
| Read published public content                | Yes         | Yes          | Yes             | Yes     |
| Publish/manage school content and enquiries  | Yes + MFA   | Yes + MFA    | No              | No      |
| Update own biography and subjects            | Yes         | Yes          | Yes             | No      |
| Submit own draft announcements/resources     | Yes         | Yes          | Yes             | No      |
| Upload public authorised media               | Yes + MFA   | Yes + MFA    | No              | No      |
| Upload restricted resources                  | Yes         | Yes          | Yes, own folder | No      |
| Invite accounts / assign roles / settings    | Yes + MFA   | No           | No              | No      |
| Read audit and notification delivery history | Yes + MFA   | Yes + MFA    | No              | No      |
| Manage private mailbox directory             | Yes + MFA   | Yes + MFA    | No              | No      |

Database helpers inspect the role from the database, the profile active flag and, for administrator powers, the signed JWT AAL2 claim. Frontend changes cannot alter these checks. Educator triggers restrict profile changes to biography and subjects and require own draft submissions. A disabled profile loses database access with its existing token. The last active super administrator cannot be demoted, deleted or disabled. Role assignments cannot be transferred to another account.

Educators retain read-only access to their own reviewed announcements/resources. Restricted media and Storage access may follow an administrator-published reference belonging to that educator; an unreviewed draft reference never grants access to someone else’s file. Updates/deletion remain limited to own drafts by RLS, independently of the read policy.

## Files

Uploads are signed by a protected server route and go directly to Supabase Storage to avoid Vercel request-body limits. The upload finalisation endpoint downloads the file for signature/size validation and records ownership. Only JPEG, PNG, WebP, PDF and MP4 files up to 20 MB are accepted. Restricted assets use private buckets and 60-second signed download URLs. Public assets require the administrator to attest publication authorisation. Reference constraints prevent deleting media still in use. Gallery entries require publication consent. Project attachments inherit the public parent project filter and must use approved public media before publication.

Public storage objects are public as soon as they are uploaded; draft page status does not make a public object confidential. Public links may be cached or retained after deletion. Use restricted storage until authorisation is settled. Executable/SVG/HTML formats are rejected. This version does not perform malware scanning, video transcoding or EXIF stripping; staff must review files and remove metadata before public upload. Images rendered through public listings load lazily. The locally authored crest SVGs are static application assets rendered through Next.js Image, which serves SVG without raster optimisation; this does not enable SVG user uploads.

## Notifications and audit

Enquiry creation, rate counter update and notification queue insertion happen in one transaction. CAPTCHA is checked server-side, and rate keys are HMAC hashes rather than raw IPs. The application tries immediate delivery after saving the enquiry. Undelivered notifications remain queued, with backoff, for manual retry or the daily authenticated Vercel cron. Workers claim due rows atomically with `FOR UPDATE SKIP LOCKED`, a unique claim token and a ten-minute lease. Attempts are counted at claim time. Expired leases can be reclaimed; stale tokens cannot acknowledge another worker’s delivery. Claim/acknowledgment RPCs are executable only by the server service role. Webhook payloads contain only a record reference and private portal URL. Delivery is at-least-once; the provider must deduplicate `Idempotency-Key` even if an acknowledgment fails after successful delivery.

Audit triggers record actor, operation, table, record ID and changed field names, not private message bodies or secrets. Audit records have no staff mutation policies. Retention is governed by the school’s approved policy and applied through an authorised operations process.

## Portability

Application code and SQL are version-controlled. Data uses PostgreSQL tables and standard SQL. Supabase Auth, storage access policies and JWT helper functions are the provider-specific boundary. Migration to another host requires corresponding identity/storage policy adapters; it is not automatic.
