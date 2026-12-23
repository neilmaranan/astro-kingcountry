# King Country Business Directory

Public discovery site for King Country businesses: find businesses that serve your town.

## Prerequisites

- Node 22.23.4 or newer (Astro 7.5.3 requires `>=22.23.4`)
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

- Migrations: `migrations/` (`0001-core.sql`, `0002-listing-detail.sql`, `0003-subcategories.sql`, `0004-import-fields.sql`)
- Seeds: `seeds/taxonomy.sql` (4 towns, 15 main categories, 112 subcategories), `seeds/piopio-drafts.sql` (38 real Piopio scrape drafts, hidden until reviewed), `seeds/piopio-publish.sql` (publishes the 37 reviewed Piopio rows, keeps Farm Source Piopio draft), `seeds/taumarunui-drafts.sql` (135 real Taumarunui scrape drafts, hidden until reviewed), `seeds/taumarunui-publish.sql` (publishes 134 reviewed Taumarunui rows, keeps permanently closed Bartlett welding draft), `seeds/te-kuiti-drafts.sql` (113 real Te Kūiti scrape drafts, hidden until reviewed), `seeds/te-kuiti-publish.sql` (publishes all 113 reviewed Te Kūiti rows; none are marked permanently closed), `seeds/otorohanga-drafts.sql` (119 real Ōtorohanga scrape drafts, hidden until reviewed), `seeds/otorohanga-publish.sql` (publishes all 119 reviewed Ōtorohanga rows; none are marked permanently closed)

Test fixtures stay in `tests/fixtures/demo-listings.sql` and are not production seeds. `seeds/taxonomy.sql` also removes the legacy `builders`, `electricians`, and `plumbers` categories and their links, so re-running it upgrades an existing database. Demo businesses were removed from local and remote D1.

Town scraped rows import as `draft` with provenance in `listing_sources`. Review `data/<town>-review.md` or `data/<town>-review.csv` before publishing any slug. `seeds/<town>-publish.sql` publishes approved slugs listed in `data/<town>-scrape.json` (`review.approved_all_except`). Regenerate each town's drafts, publish SQL, and review pair with `node scripts/build-town-review.mjs <town>` (or `npm run data:piopio` / `npm run data:taumarunui`).

## `database_id` placeholder

`wrangler.jsonc` currently holds the production D1 `database_id` (`57d24a4f-fcf6-42f6-89f9-545fab34903c`). Use your own D1 database ID for another environment. Local development and tests work with any placeholder.

## Deploying to Cloudflare Workers

Run these once per environment (production, and staging with its own D1 database):

```bash
npx wrangler login
npx wrangler d1 create king-country-db
# copy the returned database_id into wrangler.jsonc, then:
npx wrangler d1 migrations apply DB --remote
npx wrangler deploy
```

The Cloudflare adapter adds the static assets binding and the session KV/Images bindings at build time — do not add them to `wrangler.jsonc` by hand.

## Updating the remote database

After pulling schema or taxonomy changes:

```bash
npx wrangler d1 migrations apply DB --remote
npx wrangler d1 execute DB --remote --file=seeds/taxonomy.sql
npx wrangler d1 execute DB --remote --file=seeds/piopio-drafts.sql
npx wrangler d1 execute DB --remote --file=seeds/piopio-publish.sql
npx wrangler d1 execute DB --remote --file=seeds/taumarunui-drafts.sql
npx wrangler d1 execute DB --remote --file=seeds/taumarunui-publish.sql
npx wrangler d1 execute DB --remote --file=seeds/te-kuiti-drafts.sql
npx wrangler d1 execute DB --remote --file=seeds/te-kuiti-publish.sql
npx wrangler d1 execute DB --remote --file=seeds/otorohanga-drafts.sql
npx wrangler d1 execute DB --remote --file=seeds/otorohanga-publish.sql
```

Skip the Piopio seed files if you do not want those listings in that environment.

## Editorial pages with Pages CMS

`.pages.yml` configures [Pages CMS](https://pagescms.org) to edit Markdown pages in `content/pages/`. One file per page: the file name is the public slug, frontmatter holds `title`, `seo_title`, `seo_description`, `footer`, `footer_label`, `footer_order`, and the body is the Markdown content.

Note: `PROJECT-SCOPE.md` §7 and `docs/superpowers/specs/2026-12-23-slice-1-design.md` planned admin-managed site pages in D1. Pages CMS edits repository files instead, so a change publishes on the next deploy rather than live. Pick one source of truth for site pages before step 3 builds the `/[slug]` route.

## Slice 1 scope

See [`docs/superpowers/specs/2026-12-23-slice-1-design.md`](docs/superpowers/specs/2026-12-23-slice-1-design.md).

Canonical link tags are emitted only when Astro `site` is configured. They activate once the production origin is decided and `site` is set in `astro.config.mjs`.

Built so far:

- Homepage with search form, town/category links, and a small listings grid
- `/businesses/` browse page with town, category, and name filters and pagination
- Canonical `/business/[slug]/` business profile with breadcrumbs, contact actions, description, services, facts, and related businesses
- 15-category King Country taxonomy with 112 subcategories (trades, food, accommodation, tourism, retail, health, professional services, and more); main category filters include their subcategories, subcategory filters match exactly
- `listing_placements` table ready for featured cards and category/subcategory/town sponsors (no UI yet)
- Piopio scrape pilot: address, opening hours, coordinates, and social columns; `listing_sources` and `import_runs` provenance; 38 draft Piopio listings plus review Markdown/CSV pair; 37 published and Farm Source Piopio kept draft
- Taumarunui scrape sweep: 135 draft listings, 134 published, permanently closed Bartlett welding kept draft; nearby-town, blank, and non-business records skipped
- Te Kūiti scrape sweep: 113 listings, all published; nearby-town, blank, and non-business records skipped
- Ōtorohanga scrape sweep: 119 listings, all published; nearby-town, blank, and non-business records skipped
- Custom 404 page
- Grayscale directory template (no LocalFinds colour scheme)
- Service-area, related-listing, filter, and contact-link tests on local D1

Not built yet:

- Admin auth, listing editor, CSV/JSON imports (step 2)
- Site pages, D1-backed `/[slug].astro`, and expanded footer/site-page links (step 3)
- Enquiry and correction forms, email (step 4)
- Town/category hub pages, sitemap, final homepage shape, SEO beyond titles (step 5)
- Deferred tables: `enquiry_email`, `site_pages`, `correction_reports`, `enquiry_events`, `admin_audit_log`
