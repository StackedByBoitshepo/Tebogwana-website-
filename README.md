# Tebogwana school platform

Next.js App Router, React, TypeScript, Tailwind CSS, Supabase PostgreSQL/Auth/Storage. Built for Tebogwana Engineering School of Specialisation by OMNITECHWORKS (PTY) LTD.

The visual identity uses royal blue, white and yellow, locally hosted Source Serif 4 and Inter, and a contemporary institutional prospectus layout. The homepage includes keyboard-accessible audience links and an interactive SVG gear-ratio illustration. A review of ten official US school/university sites informed the design; sources, critique and decisions are in [Design research](docs/DESIGN-RESEARCH.md). Brand colours are centrally configured in `src/lib/theme.ts` and editable through authorised website settings. The original supplied crest is retained as a reference; the website uses a flat SVG interpretation of its shield, book, five gears, curved name and motto ribbon. Both font licences are included in `public/font-licenses`.

The editable vector artwork is in `public/school-crest.svg`, with a simplified shield in `public/school-mark.svg` for the header, footer and favicon. Both are generated from documented paths and gear geometry in `scripts/generate-school-crest.mjs` (`node scripts/generate-school-crest.mjs`). They contain no raster images, external assets or scripts. This is a website rendition of the supplied identity, not an exact trace of its three-dimensional effects.

## Run locally

Requires Node.js 24 or newer.

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The public website works without provider credentials. News, projects, educators and events contain **no invented school records**. Staff and contact features explicitly require provider setup; there is no simulated authentication, browser-local database or default administrator password.

## Connect the backend

Copy `.env.example` to `.env.local`, configure your Supabase project, apply all migrations, configure invitation/recovery email templates and invite the first administrator. Follow [Deployment](docs/DEPLOYMENT.md).

## Included

- Twenty public pages including home, dynamic published news and project detail pages, educator directory, database-wide search/pagination and a monthly/list event calendar with multi-day events.
- Role-protected staff portal with database counts, searchable CRUD screens, private draft previews, labelled website settings forms, staff invitations, platform account deactivation and role management.
- Educator self-service for authorised biography/subjects changes, own draft announcements and restricted teaching resources.
- Direct-to-Supabase uploads, MIME signature and size checks, public authorisation checks, private signed downloads and project attachments.
- Private enquiry storage, CAPTCHA, database rate limiting, notification outbox with leased worker claims, retries and delivery history.
- Private educator email directory that tracks **provider-administered** mailboxes.
- Row Level Security on application tables, MFA for administrators, server authorization and database audit triggers.
- Database migrations, deployment configuration, operational guidance and automated database/security/validation tests.

## Validate

```powershell
npm run typecheck
npm test
npm run build
# With the dev server running; uses installed Microsoft Edge in headless mode:
npm run test:browser
```

Database tests run the actual application migrations in isolated PostgreSQL using PGlite with **test-only** auth/storage schema fixtures. This verifies SQL and permissions; it does not replace Supabase or demonstrate live authentication, email or object storage. Browser tests verify the public/setup experience. See [Verification](docs/VERIFICATION.md) for evidence and outstanding live-provider tests.

## Guides

- [Architecture and access controls](docs/ARCHITECTURE.md)
- [Deployment and credentials](docs/DEPLOYMENT.md)
- [Administrator guide](docs/ADMINISTRATOR.md)
- [Educator email and DNS plan](docs/EMAIL.md)
- [Maintenance, recovery and privacy operations](docs/OPERATIONS.md)
- [Verification and launch checklist](docs/VERIFICATION.md)
- [Institutional website research and design rationale](docs/DESIGN-RESEARCH.md)

The crest artwork follows the image supplied by the user. The interactive gear study demonstrates an engineering principle; it is not a claim about a school project or course. No school photograph, address, staff identity, result, accreditation or achievement has been invented. These must be approved and published by the school. This local implementation is **not a completed production deployment** until the documented provider, content and live acceptance steps are complete.
