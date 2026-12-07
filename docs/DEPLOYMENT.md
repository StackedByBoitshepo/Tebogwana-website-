# Local setup and deployment

Latest deployment, 7 December 2026: [reusable public preview](https://tebogwana-school-preview.vercel.app), backed by [the purpose update](https://tebogwana-engineering-school-qebxpceas.vercel.app), deployment `dpl_4DLJ2CieDXsXxaMAbJ5bmf5RUiNE`, application source `c5cf9c2`. Vercel inspection confirmed READY and target Preview. The alias was explicitly moved to this checked deployment. The update adds the school's supplied motto, mission and vision in responsive HTML, with a homepage introduction. No database or provider configuration changed.

## Reusable public preview address

Share **https://tebogwana-school-preview.vercel.app**. On 30 November 2026, the old October URL `tebogwana-engineering-school-ezrr2847e.vercel.app` returned HTTP 410 `GONE`; Vercel could no longer find its original deployment. The current November deployment was still READY and public. Reassigning the old hostname was accepted by the alias API, but anonymous requests continued returning 410, so it is not a working share address.

The clean reusable alias was assigned to deployment `dpl_9y4Hn8t4VvLZYJhmwviNysgn58rx`. All 23 hosted checks passed against it without Vercel credentials. No redeployment, Production promotion, application changes or database changes were needed.

After each future Preview is READY and checked, move the reusable alias to that deployment, then run the hosted checks against the share address:

```powershell
vercel alias set NEW_DEPLOYMENT.vercel.app tebogwana-school-preview.vercel.app --scope stackedbyboitshepos-projects
node --use-system-ca scripts/check-school-preview.mjs https://tebogwana-school-preview.vercel.app
```

Keep the deployment currently backing this alias. An alias must be moved to the next verified deployment before its previous target is removed. The deployment helper returns a build-specific URL and does not move this alias automatically.

Previous verified Preview: [school photographs and sourced content](https://tebogwana-engineering-school-m3uquo8c6.vercel.app), deployment `dpl_9y4Hn8t4VvLZYJhmwviNysgn58rx`, application source `ba76cca`. Vercel inspection confirmed READY and target Preview on 22 November 2026; all 23 anonymous hosted checks passed. Following the user's renewed photo instruction, asset downloads succeeded and three optimised local photographs replaced the collection-link banners. Google/Apple Maps directions and primary-sourced school information were included. Public access remains enabled; no Production deployment was created.

The 22 November community additions use the existing shared Braintiq project, with isolated school schemas, uniquely prefixed API bridges and Storage buckets. **Do not run the standalone instructions/migrations below on Braintiq.** Read [the applied shared integration](COMMUNITY-FEATURES.md) first. Existing application definitions were checked before and after installation and remained unchanged. No first school administrator or responder has been appointed; Speak Up and contact collection remain closed.

The `tebogwana-community` Edge Function is deployed with gateway verification enabled and uses Supabase's built-in service credentials. Vercel receives only the publishable key and a public anon JWT for the Edge gateway, never the shared service key. The deployment helper `node scripts/deploy-school-preview.mjs` scopes configuration to one Preview deployment. The CLI's project-wide `env add` path demands a Git branch, but this project has no connected repository; deployment overrides avoid changing Git integration or Production configuration.

The earlier community build from source `6d61ba4` is available as [a historical 22 November preview](https://tebogwana-engineering-school-op122kkj5.vercel.app), deployment `dpl_71TNQwWesAKgKRnjSibMpec2Vazc`. It passed 13 anonymous HTTP checks. The latest deployment above supersedes it and the subsequent photo-link-only preview.

The earlier [October preview](https://tebogwana-engineering-school-ezrr2847e.vercel.app) is historical. Vercel Authentication remains disabled at the user's request. School portal authentication remains separate.

Vercel automatically assigned the first deployment to production despite the CLI's explicit preview flag. That deployment was removed after the separate preview was verified. Always check the actual target reported by `vercel inspect` rather than assuming the requested CLI flag determines the environment.

Supabase's school schema and public API are connected. The production school domain, mailbox tenant, school email callback verification, SMTP delivery and contact notification endpoint still need setup. Local `.vercel` metadata, environment files, logs and preview artifacts are excluded from source uploads. The dated October deployment below is historical; the new community preview is recorded in the verification guide after deployment.

## 1. Supabase — standalone projects only

Create a school-owned Supabase project. Choose the storage region and contractual arrangements with the school’s Information Officer. Record ownership, billing contact and recovery arrangements. For local Supabase, install its CLI plus a supported Docker runtime, then run `supabase start` and `supabase db reset`. Docker was not available in the development environment used for this delivery, so the full local Supabase stack was not started.

For a hosted development project, authenticate your Supabase CLI locally and link the correct project. Apply all files in `supabase/migrations` in timestamp order using `supabase db push`. Review the target project before applying. The migrations are additive to a new project; do not run them against an unrelated existing database. They configure two Storage buckets and disable anonymous base-table access. Do not expose the private schema in API settings.

When updating an existing installation of this application, apply the remaining migrations through the CLI migration history. The added browsing RPC, leased notification worker and reviewed-educator-resource policies require migrations `202610170004` through `202610170006` before deploying their corresponding application code. Do not rerun earlier migrations manually. Use the opt-in development-provider test in the verification guide before promotion.

Copy `.env.example` to `.env.local`. Use the project URL and **publishable** key for the two `NEXT_PUBLIC_SUPABASE_*` variables. The service-role key is a server secret; never put it in any `NEXT_PUBLIC_*` variable, source control, screenshots, browser state or support transcript. Generate independent random secrets for contact HMAC hashing, webhook authentication and cron authentication. `NEXT_PUBLIC_SITE_URL` must match the exact browser origin, including the local hostname.

Disable public sign-ups in the hosted Supabase Auth dashboard as well as the local config. Enable TOTP MFA. Set appropriate password strength, compromised-password protection where available, session lifetime, CAPTCHA/rate settings and SMTP delivery for school staff. Use a short JWT lifetime appropriate for your operational requirements; disable affected profiles for immediate database access removal. This app does not manage anonymous sign-ups or learner accounts.

## 2. Auth email templates

Set the Auth Site URL and allowed redirect URLs to your exact production and development origins. Add `/auth/confirm` and `/auth/recovery`. Keep preview deployments on a separate development Supabase project.

Use token-hash templates so invitation/recovery links establish SSR cookies through the application. In the invite email, link to:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite"
  >Accept staff invitation</a
>
```

In recovery emails, change the type to `recovery`. These links are single-use. Supply a school-approved branded email and custom SMTP provider with verified domain. Do not rely on development email limits for school onboarding. See [Supabase SSR authentication](https://supabase.com/docs/guides/auth/server-side/creating-a-client).

Invite the first school-authorised super administrator once:

```powershell
npm run bootstrap-admin -- authorised-address-at-school-domain "Full name"
```

The script reads secrets from `.env.local`, creates the invitation, assigns a database role and refuses to bootstrap when a super administrator already exists. No default password is created. Complete the email link, set a strong password and enrol/verify an authenticator. Add a second authorised super administrator through the portal for recovery coverage. Store recovery procedures securely; this application never stores TOTP recovery secrets.

## 3. Public contact and notifications

Create a Cloudflare Turnstile widget scoped to the website hostname. Set the public site key and server secret. Verify the `contact` action and exact hostname; production rejects unchecked tokens. Configure a school-approved **HTTPS** notification webhook and bearer secret. The receiving service must authenticate the bearer, deduplicate the Idempotency-Key and deliver to authorised administrators. It receives only `type`, `enquiry_id` and `admin_url`. Configure its private recipient list in the receiving provider, not public website settings.

The enquiry transaction queues notifications before returning success. Immediate delivery runs after the response; provider failures remain in the private outbox. The configured daily Vercel cron retries due notifications at 07:00 UTC (09:00 South Africa); staff may retry manually in the portal. Select a more frequent supported schedule on an appropriate plan if operational needs require it. Set `CRON_SECRET` in Vercel, which sends it as a bearer token. Never include it in a URL. Contact submission remains unavailable until all required service configuration is present.

## 4. Vercel and domain

Import this Git repository into a **school-owned** Vercel project using Next.js and Node.js 24. Use the committed lockfile, install with `npm ci`, and build with `npm run build`. `vercel.json` supplies the framework and authenticated notification cron. Scope all secrets to the appropriate environment; public variables are compiled into the browser build and changing them requires a rebuild. Use separate Supabase projects/keys for development, preview and production.

Connect the actual school domain only after ownership and DNS access are verified. Follow Vercel’s generated DNS records and verify HTTPS. No example school domain in the brief is asserted to belong to the school. Keep mail DNS separate from the web host’s A/AAAA/CNAME records. Configure the production origin in Vercel and Supabase Auth together, then rebuild. Do not use wildcard production redirects. Default `robots.txt` excludes staff/auth/API routes; robots is not an access control.

## 5. Acceptance before launch

Run the complete live-provider checklist in [Verification](VERIFICATION.md) using non-personal test fixtures. Approve school content, image consent, actual contact details, Information Officer details, retention policy and operator agreements. Test restoration of database **and file objects** before taking live enquiries. Review dashboard access with both administrators and an educator. Confirm notification delivery and staff password recovery from real mailboxes. No production-ready claim should be made before these checks pass.
