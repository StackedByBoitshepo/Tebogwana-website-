# Tebogwana school platform

[Public preview — use this share link](https://tebogwana-school-preview.vercel.app) — three downloaded school photographs with credits, Google/Apple Maps directions, officially sourced examination results, an engineering showcase, admissions guidance, term dates and study resources. This reusable alias points to the verified 22 November deployment; all 23 anonymous hosted checks passed again on 30 November 2026. The old October deployment URL returns HTTP 410 and should be replaced in shared messages. Speak Up submissions and contact collection remain closed pending school staffing, policy and provider setup.

The community feature update adds Speak Up, school-approved learner/parent registration, a private grade-filtered learning library and safeguarding/access dashboards. See [Community features and Braintiq integration](docs/COMMUNITY-FEATURES.md) for implementation, privacy controls and activation requirements. The isolated school schemas and API bridges are installed in shared Braintiq; existing application definitions were preserved. **Do not apply the standalone database migrations or bootstrap scripts to Braintiq.** No school administrator or responder has been appointed, and reporting remains closed.

Next.js App Router, React, TypeScript, Tailwind CSS, Supabase PostgreSQL/Auth/Storage. Built for Tebogwana Engineering School of Specialisation by OMNITECHWORKS (PTY) LTD.

The visual identity uses royal blue, white and yellow, locally hosted Source Serif 4 and Inter, and a contemporary institutional prospectus layout. The homepage includes keyboard-accessible audience links, an interactive SVG gear-ratio illustration and a dedicated educators section. A review of ten official US school/university sites informed the design; sources, critique and decisions are in [Design research](docs/DESIGN-RESEARCH.md). Brand colours are centrally configured in `src/lib/theme.ts` and editable through authorised website settings. The supplied crest has been reconstructed using its original proportions, condensed outlined lettering, broad shield, perspective book, five gears, silver edging and curved yellow scroll. Both font licences are included in `public/font-licenses`.

The full transparent vector in `public/school-crest.svg` is used in the header and footer. `public/school-crest-display.svg` includes the reference's cyan glow and black background; `public/school-mark.svg` is the shield detail used as a favicon. Lettering, shield rim, five eight-tooth gears and ribbon surfaces are traced from the actual supplied JPEG into `scripts/crest-reference-contours.json`; the perspective book uses authored curves in `scripts/crest-book-artwork.svgfrag`. Run `node scripts/trace-school-crest.mjs` to repeat contour extraction, then `node scripts/generate-school-crest.mjs` to reproduce all three assets. There are no embedded raster images, font files, external assets or scripts in the SVGs. The original JPEG is preserved separately as the source reference. This remains a vector reconstruction rather than a pixel-identical reproduction of the photographic shading.

Educator photo/profile placeholders are explicitly labelled: four slots on the homepage and six in the unfiltered empty directory. Published educator records replace the placeholders and display actual biographies, subjects, approved media, profile links and public school email addresses. Searches with no results and provider errors retain their actual states. Placeholder slots are presentation only; they create no staff accounts or database records.

Logo glyph coordinates are baked into the crest's native coordinate system so letter outlines scale with the artwork. Do not reintroduce `non-scaling-stroke`: it expands the lettering into solid bands at masthead sizes. The crest tests compare 44/51/64/72px SVG renders with a downsampled native-size reference.

## Run locally

Requires Node.js 24 or newer.

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The public website works without provider credentials. News, projects, educators and events contain **no invented school records**. Staff and contact features explicitly require provider setup; there is no simulated authentication, browser-local database or default administrator password.

## Connect the backend

For shared Braintiq, use the isolated integration in [Community features](docs/COMMUNITY-FEATURES.md). Only a new, dedicated school project uses `supabase/migrations` and the standalone bootstrap. Follow [Deployment](docs/DEPLOYMENT.md); never replace the shared project's Auth trigger, templates or users.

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
