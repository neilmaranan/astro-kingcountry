# King Country Business Directory

Public discovery site for King Country businesses: find businesses that serve your town.

## Prerequisites

- Node 22+
- npm

## Setup and local development

```bash
npm install
npm run db:migrate:local
npm run db:seed:local
npm run dev
```

The dev server runs in local workerd with the local D1 database.

## Commands

```bash
npm run dev          # Start the local dev server
npm run build        # Production build
npm run preview      # Preview the production build locally
npm run test         # Run the Vitest unit and integration tests (integration runs against local D1)
npm run check        # Run astro check (TypeScript and Astro diagnostics)
```

## Pinned toolchain versions

- astro 7.5.3
- @astrojs/cloudflare 14.4.11
- wrangler 4.176.2

Adapter 14 is used instead of 15 to keep the `wrangler.jsonc` layout from `PROJECT-SCOPE.md` §12 and the existing local D1 workflow. The path to adapter 15 (`cf migrate`, `cloudflare.config.ts`) is documented and deferred; it is not planned for slice 1.

## Migrations and seeds

- Migrations: `migrations/` (`migrations/0001-core.sql`)
- Seeds: `seeds/taxonomy.sql`, `seeds/demo-listings.sql`

Seed data is fictional.

## `database_id` placeholder

`wrangler.jsonc` contains a placeholder `database_id` (`00000000-0000-0000-0000-000000000000`). Replace it with the real D1 database ID before deploying to Cloudflare. Local development and tests work with the placeholder.

## Slice 1 scope

See [`docs/superpowers/specs/2026-12-23-slice-1-design.md`](docs/superpowers/specs/2026-12-23-slice-1-design.md).

Canonical link tags are emitted only when Astro `site` is configured. They activate once the production origin is decided and `site` is set in `astro.config.mjs`.

Built in slice 1:

- Homepage with search form, town/category links, and a small listings grid
- `/businesses/` browse page with town, category, and name filters and pagination
- Canonical `/business/[slug]/` business profile
- Custom 404 page
- Service-area integration tests on local D1

Not built yet:

- Admin auth, listing editor, CSV/JSON imports (step 2)
- Site pages, D1-backed `/[slug].astro`, and expanded footer/site-page links (step 3)
- Enquiry and correction forms, email (step 4)
- Town/category hub pages, sitemap, final homepage shape, SEO beyond titles (step 5)
- Deferred tables: `enquiry_email`, `listing_sources`, `site_pages`, `correction_reports`, `enquiry_events`, `admin_audit_log`
