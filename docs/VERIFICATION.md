# Verification and remaining acceptance work

The previous verified Preview is [school community update](https://tebogwana-engineering-school-hwngrjmgo.vercel.app), deployment `dpl_4fFNZfz23yH7UJagfqTER4JJ15Jd`, source `dcc1d94`; its 14 anonymous HTTP checks passed. The new photograph/content Preview will be recorded after deployment checks.

On 22 November 2026, the photograph/content update passed TypeScript checking, all **63 tests**, and the production build. Three additional tests verify Google/Apple destination URLs without a visitor origin, South African admissions-window date boundaries, and the actual local WebP files' dimensions, size, metadata removal and descriptive credits. Three downloaded photos were visually inspected. Offline renders of the official results table and final 2027 calendar were also visually checked. See [Content sources](CONTENT-SOURCES.md).

This update does not alter the shared database, Auth or Storage policies. No new browser visual acceptance, physical mobile-app handoff, screen-reader review or independent accessibility certification is claimed. Existing browser restrictions were respected; hosted verification uses anonymous HTTP requests.

## Verified locally

The community build from source `6d61ba4` was deployed to [a public Vercel Preview](https://tebogwana-engineering-school-op122kkj5.vercel.app), deployment `dpl_71TNQwWesAKgKRnjSibMpec2Vazc`, on 22 November 2026. Inspection confirmed READY and target Preview. All 13 anonymous checks in `scripts/check-school-preview.mjs` passed, including Contact details, initial absence of an embedded map, protected portal redirect, disabled report API, verified-sign-in requirement and exact SVG bytes. These are HTTP checks, not a new mobile/screen-reader visual certification.

On 22 November 2026, all **60 tests** and the production build passed. Tests cover safety membership/MFA, reference replies, concurrent updates, code approval/reuse, evidence metadata removal, grade-restricted read-only library access and a shared-project fixture preserving Braintiq's existing Auth trigger, profiles/events tables and original Storage policy. The isolated school schemas and public invoker bridges were applied through the working Supabase MCP. Existing table/function/policy/Auth-trigger/bucket fingerprints matched before and after installation. All school tables enforce RLS. No school users were granted roles and no real reports were submitted.

Nine live anonymous API checks passed using `node --use-system-ca --env-file=.env.local scripts/check-shared-api.mjs`: public projections and directory RPCs respond, private account/registration/library reads and direct safety submission RPCs are denied, the Edge gateway requires project credentials, and reporting is closed independently at the database/Edge boundary. This does not demonstrate signed-in HTTP uploads, emails, responder operations or every existing application's workflows. See [Community features](COMMUNITY-FEATURES.md).

The user-supplied Google Maps listing was opened in the browser and weekly hours expanded. The listed address, phone and hours were saved only in school Contact settings; no email or staff profiles were invented. Embedded Maps is opt-in. Source details are in [Content sources](CONTENT-SOURCES.md). The dated October preview evidence below is historical.

At the user's explicit request on 19 October 2026, Vercel Authentication was disabled for this school project. Fresh anonymous requests, with curl configuration disabled and no cookies/authorization/bypass token, returned HTTP 200 and zero redirects for `/`, `/educators` and `/school-crest.svg?v=4`. Response bodies contained the actual school heading, four/six educator slots and the byte-identical current SVG. Public preview access no longer requires Vercel sign-in. No application staff/API authentication controls were changed.

On 19 October 2026, source commit `9f3cd81` was built successfully on Vercel as [a READY preview](https://tebogwana-engineering-school-ezrr2847e.vercel.app). Inspection confirmed target `preview`. Authenticated HTTP checks returned 200 for the homepage, educators directory and SVG logo; rendered HTML contained four/six placeholder slots, the compact footer and updated subject wording, and the hosted SVG was byte-identical to the local checked asset. The unintended automatically promoted first deployment was removed. This verifies the hosted public preview with provider setup states, not live Supabase operation or a new browser visual review.

The later fidelity revision replaces substitute lettering and geometric gears with contours extracted from the supplied JPEG, including its shield ring and ribbon surfaces, plus a source-specific curved book drawing. TypeScript checking and all 43 automated tests pass. Offline enlarged previews are `artifacts/crest-source-traced-preview.png` and `artifacts/crest-source-traced-display.png`. A raster regression now checks that the four O counters in the motto show yellow rather than blue. The existing clear-edge and 44/51/64/72px scaling checks also cover these assets. The local preview compiled the revised asset references and continued logging homepage HTTP 200 responses; this is not browser visual acceptance.

The subsequent small-size logo correction on 19 October passes TypeScript checking and all 42 automated tests. Native glyph coordinates replace non-scaling outlines, with raster comparisons at the actual 44/51/64/72px header/footer widths. The preview server compiled the update and logged homepage HTTP 200 responses. The production build recorded below preceded this correction; no new browser visual check is claimed.

On 19 October 2026, the crest and educators update passed the production build and all 41 automated tests. Offline SVG rendering and component tests verify outlined/self-contained SVG assets, unclipped crest edges, four/six clearly labelled placeholder slots, replacement by real educator records, preservation of profile/photo/email links, and search/error behavior. Live browser inspection for this update was blocked by the browser security policy; the previously recorded browser screenshots and checks below describe the 18 October version and must not be treated as new visual acceptance evidence. `artifacts/crest-redrawn-preview.png` and `artifacts/educators-preview.html` are the new offline previews.

The user story is: visitors read school-approved published content; authorised staff sign in, pass role/MFA checks and save data through API routes to PostgreSQL, which controls publication and private access. Uploads use a separate protected Supabase Storage flow.

The implemented SQL migrations are executed in a fresh PGlite PostgreSQL test instance with **test-only auth/storage fixtures**, not production Supabase. Automated tests verify RLS, anonymous projections, scheduled announcements, private enquiry access, draft-only educator submissions, profile field restrictions, role escalation prevention, inactive account enforcement, AAL1 administrator rejection, verified-admin publishing, gallery consent, public/restricted media separation, backwards event range rejection, persistent enquiries/outbox, abuse limits and last-super-admin protection. File/input validators reject unsupported signatures, extra fields and unsafe URLs.

The browser suite visits all twenty public pages plus login/admin setup, checks headings and successful HTTP responses, exercises navigation, mobile menu, search and month calendar controls, and checks representative 390px mobile layouts for horizontal overflow. New homepage coverage checks community tabs and their keyboard navigation, actual 2:1/3:1 gear-ratio outputs at 180°/360° input, Escape dismissal and native single-open navigation groups. It also verifies contact submission is disabled while unconfigured, cross-origin administrative mutations are rejected and cron requires authentication. Screenshots and the browser report are written to the ignored `artifacts` directory. Desktop target: 1440px; mobile target: 390px. The supplied crest is used; missing institutional content is visibly unpublished.

`npm run typecheck`, `npm test`, `npm run build` and `npm run test:browser` are the repeatable checks. The browser test also validates that both crest assets serve as labelled SVG without embedded raster/remote dependencies, checks clear space at the exported crest edges and confirms that the homepage crest fits 320px and 768px viewports. The browser test requires installed Microsoft Edge (or adapt the channel to an authorised test browser). This is functional/responsive coverage, not an independent WCAG certification, penetration test or load test.

Additional local coverage checks searches beyond the first 100 records, filter-before-pagination behavior, cross-month events, leap years and timezone boundaries, disjoint notification claims, lease recovery/stale acknowledgments, theme contrast rejection and live-test target guards. Public browsing is also checked with JavaScript disabled, and the calendar at 320/390/768px widths. Colour thresholds are based on [W3C’s text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html); the form checks principal text combinations and does not certify the complete theme.

## Opt-in live Supabase test

After configuring an **isolated development** project and applying all migrations, run:

```powershell
npm run test:live -- --project-ref YOUR_DEVELOPMENT_PROJECT_REF --allow-fixtures
```

Use `--project-ref local` only for a real local Supabase stack. The script refuses a URL/reference mismatch and makes no provider calls without the explicit target and fixture flag. It reads keys from local configuration, creates temporary non-personal school-admin/educator accounts, signs in, verifies test-account MFA, checks real database publication/search/permissions, uploads and downloads a private object, and verifies enquiry persistence/audit/notification queue entries. The test-only TOTP helper is checked against [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) vectors and is never imported by the application. Credentials and authenticator secrets remain in process memory.

Cleanup removes the script’s accounts, records and object bytes; audit metadata remains, and a non-personal random rate counter expires through normal maintenance. If cleanup fails, the script reports only fixture references for an administrator to remove. It never deletes records outside its recorded fixture IDs. This test has **not** been run here because provider credentials remain unavailable. It does not replace authenticated browser CRUD tests or SMTP/CAPTCHA/webhook/DNS/mailbox acceptance.

## Not verified: live backend and production boundaries

No Supabase/SMTP/Turnstile/mailbox/webhook credentials were provided. Docker was unavailable, so Supabase Auth, PostgREST and Storage were not started locally. Consequently **real staff sign-in, hosted database mutations, authenticated browser CRUD, object upload/download, invitation/recovery email, administrator notifications, DNS, mailboxes and restore operations have not been demonstrated against live providers**. The authenticated Vercel CLI was available and used to deploy and verify the frontend preview described above. Do not treat passing SQL tests as live backend demonstrations.

## Required live acceptance

Use an isolated Supabase development project with explicit test accounts and non-personal content. Keep fixture names clearly marked TEST and remove them afterwards.

| Step                       | Expected evidence                                                                                                                                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Apply all migrations       | Successful migration history, expected tables/views/RLS and both storage buckets                                                                                  |
| Bootstrap and invite staff | Delivered invite; password set through single-use token-hash link; no public sign-up                                                                              |
| Sign in as admin           | Correct password plus authenticator challenge; private access denied at AAL1                                                                                      |
| Publish announcement       | Create draft → absent from public view → publish → visible on public page without redeploy → unpublish/delete                                                     |
| Manage events              | Create/update/delete dates in SAST; monthly/list views agree, upcoming homepage entry accurate                                                                    |
| Manage educators           | Create profile with teaching subjects and optional learning area, link invited educator, publish only approved fields; educator edits only own biography/subjects |
| Manage projects            | Create case study/category/cover and multiple attachments; restricted attachment blocks public publication                                                        |
| Upload real files          | Correct supported file stored once, preview/download works; oversized/disguised file rejected; referenced file deletion blocked                                   |
| Test private downloads     | Anonymous/other educators denied, administrator allowed, signed URL expires                                                                                       |
| Test permissions directly  | No role escalation by changing frontend requests; inactive account denied with existing session; audit history immutable to staff                                 |
| Submit enquiry             | CAPTCHA checked; record private; success reference returned; authenticated notification received; resolved/delete actions work                                    |
| Test notification failure  | Simulated provider rejection retained in outbox; successful deduplicated retry; cron rejects missing/wrong secret                                                 |
| Recover access             | Password recovery email and MFA recovery procedure succeed after identity verification                                                                            |
| Configure real mailboxes   | Domain verified; correct MX/SPF/DKIM/DMARC; inbound/outbound and recovery tested; directory matches provider                                                      |
| Accessibility/responsive   | Keyboard, screen-reader, contrast and touch review at 320/390/768/1440px with real content; no identifying photo without authorisation                            |
| Backup recovery            | Isolated restored database and matching private/public file objects, with measured recovery time                                                                  |
| Launch                     | Approved privacy notice/content/consent records, real contacts, production HTTPS/domain, monitoring and named maintenance owners                                  |

School-specific text and photography, Information Officer details, retention periods, operator arrangements and domain/provider licences remain school decisions. Publish a verified map only after the school supplies an approved location; this version does not embed an unverified map.
