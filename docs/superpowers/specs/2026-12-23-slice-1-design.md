# Slice 1 Design — Public Discovery Proof

Date: 2026-12-23
Status: Approved in conversation 2026-12-23
Scope: PROJECT-SCOPE.md build order step 1. Everything later is out of scope here.

## Intent

Prove the product's point of difference end to end with the smallest vertical slice:
a published builder based in Te Kūiti, explicitly assigned Piopio, appears in
Piopio results with one canonical profile — without a client framework and
without auth, imports, or email.

## Goals

- Working Astro 7 + Cloudflare Workers + D1 scaffold: `astro dev`, `astro build`,
  `astro preview`, local D1 migrations and seeds.
- `/businesses/` with town-served and category filters, optional name search,
  bounded pagination, deterministic ordering.
- Canonical `/business/[slug]/` profile showing base town and towns served as
  distinct facts.
- Homepage with the search form (GET, shareable URLs) and a small grid of
  published listings. Town/category links point at `/businesses/?town=...`
  and `/businesses/?category=...` until hubs exist in step 5.
- Custom 404 with navigation, HTTP 404 status.
- Integration test that runs the real local D1 and asserts the service-area
  query: builder serves Piopio and Te Kūiti; does not appear for an
  unassigned town; exactly one profile.

## Non-goals (deferred, from PROJECT-SCOPE.md build order 2–5)

- Admin auth, listing editor, CSV/JSON imports (step 2).
- Site pages, D1-backed `/[slug].astro`, footer (step 3).
- Enquiry/correction forms, email (step 4).
- Town/category hub pages, sitemap, final homepage shape, SEO beyond
  correct titles/canonicals (step 5).
- `enquiry_email`, `listing_sources`, `site_pages`, `correction_reports`,
  `enquiry_events`, `admin_audit_log` — each arrives with the migration that
  needs it.

## Approaches considered

### Toolchain: version pair

- **A (picked): astro 7.5.3 + @astrojs/cloudflare 14.4.11 + wrangler 4.176.2.**
  Supported pair (adapter 14 peers: astro ^7.0.0, wrangler ^4.83.0). Keeps the
  `wrangler.jsonc` layout from PROJECT-SCOPE.md §12. D1 local workflow
  (`wrangler d1 migrations apply --local`, `wrangler d1 execute --local
  --file=...`) is long-documented. `astro dev` runs in real workerd since
  Astro 6, so dev fidelity equals v15. Cloudflare ships `cf migrate` to convert
  to v15 later.
- **B (rejected): astro 7.5.3 + @astrojs/cloudflare 15.0.0 + cf 1.3.0.**
  Drops wrangler for `cf` CLI and `cloudflare.config.ts`; `Astro.locals.runtime`
  removed, env via `import { env } from 'cloudflare:workers'`. `cf` is at
  1.3.0; local D1 migrations need a database ID even locally. Chose A because
  slice 1's goal is proving the query, not tooling archaeology, and B's
  advantages are not needed here.

### Rendering mode

- **`output: 'server'` with per-route `export const prerender = true` (picked).**
  On-demand is the default, so a D1-backed route can never be frozen into the
  build by a forgotten flag. Cost: 404 and static pages render on demand —
  negligible on a Worker.
- **`output: 'static'` with `prerender = false` opt-outs (rejected).** Same
  result, but the failure mode (D1 page baked at build time) is silent.

### Data access

- **Raw D1 prepared statements in typed repository modules (picked).** D1's API
  is thin; migrations stay plain SQL in Git (scope §3). Row types are
  hand-written next to the SQL. No ORM.
- **Drizzle/kysely (rejected).** Extra dependency and toolchain for zero
  behaviour change; schema-derived types are not worth owning migrations twice.

## Constraints carried from PROJECT-SCOPE.md

- Strict TypeScript; queries, validation, authorisation in typed server
  modules, not page templates (§3, §17).
- Native forms and links; no client UI framework (§3).
- D1 is the only source of truth; no Content Collections for D1 records (§3).
- Service coverage comes only from `business_service_areas`; never inferred
  from base town, address, or NZBN (§8).
- Slugs stable lowercase kebab-case; `businesses.slug` unique (§8).
- Draft and archived listings are never public (§8).
- Reserve root paths for future routes (§7): `admin`, `api`, `business`,
  `businesses`, `towns`, `categories`, `templates`, `images` — validated when
  the slug arrives.

## Decisions

1. `output: 'server'`; `export const prerender = true` only on routes that do
   not read D1.
2. Binding access: `Astro.locals.runtime.env.DB` (adapter 14 API). A
   `src/lib/server/db/get-db.ts` helper narrows the type once.
3. Raw prepared SQL in `src/lib/server/repositories/`:
   `listings.ts`, `taxonomy.ts`.
4. Pagination: page size 20, page clamped to valid range, ordering
   `name COLLATE NOCASE, id`. Filter counts returned with results.
5. Vitest + `@cloudflare/vitest-pool-workers` as the only new dev
   dependencies; the pool runs migrations + seeds against local D1.
   Version compatibility resolved at install (unverified at design time).
6. Schema for slice 1: `towns`, `categories`, `businesses`,
   `business_categories`, `business_service_areas`. Foreign keys on,
   unique slugs, index on service areas and categories for the filter paths.
7. Seeds: `seeds/taxonomy.sql` (Te Kūiti, Ōtorohanga, Piopio, Taumarunui;
   builders, electricians, plumbers) and `seeds/demo-listings.sql`
   (fictional builder in Te Kūiti serving Te Kūiti + Piopio, plus one more
   fictional business for pagination/filter variety). Site-page seeds come
   later.
8. Strictness: `astro check` clean; test asserts also cover the
   "not listed for unassigned town" case, which is the invariant worth
   protecting.

## Repository shape (slice 1)

```
PROJECT-SCOPE.md
README.md                    # setup, migrate, seed, dev, test commands
astro.config.mjs
wrangler.jsonc
package.json
tsconfig.json
migrations/0001-core.sql
seeds/taxonomy.sql
seeds/demo-listings.sql
src/
  layouts/PublicLayout.astro
  components/shared/Seo.astro
  components/directory/BusinessCard.astro
  components/directory/Filters.astro
  lib/server/db/get-db.ts
  lib/server/repositories/listings.ts
  lib/server/repositories/taxonomy.ts
  lib/validation/filters.ts
  pages/index.astro
  pages/businesses/index.astro
  pages/business/[slug].astro
  pages/404.astro
  styles/global.css
tests/
  integration/service-area.test.ts
```

## Verification

- `npm run build` passes with the workerd dev/preview loop.
- `npx vitest run` passes the service-area integration test.
- Manual check: `/businesses/?town=piopio` shows the Te Kūiti builder with
  "Based in Te Kūiti · Serves Piopio and Te Kūiti".
- Unknown slug returns 404 with navigation.

## Later-phase notes recorded now

- Migration to adapter 15 (`cf migrate`, config in `cloudflare.config.ts`,
  `import { env } from 'cloudflare:workers'`) is a known, documented step when
  the project wants it; not planned for slice 1.
- When imports land (step 2), `listing_sources(source, source_id)` becomes the
  identity table and this design's seeds get a `source`/`source_id` pair.

## Addendum: grayscale LocalFinds-style template and detail page

Date: 2026-12-23. User-approved additions after slice 1 shipped.

- **Visual reference**: localfinds-directory.stackrater.io for layout and type rhythm only. Palette is strictly grayscale (black, white, greys); no LocalFinds purple/blue. Serif display (Georgia stack) and system sans body, no webfonts.
- **Taxonomy**: 15 categories replacing the three fictional trade categories. Legacy slugs uilders, electricians, plumbers are removed by seeds/taxonomy.sql; demo rows are reassigned to uilders-construction, electrical-solar, plumbing-gas-drainage. Towns remain Te Kūiti, Ōtorohanga, Piopio, Taumarunui (no Waitomo town; it is a district).
- **Schema** (migrations/0002-listing-detail.sql): usinesses.description TEXT and usinesses.services TEXT (newline-separated list, split for display). No media, ratings, reviews, price bands, or editorial badges.
- **Detail page** /business/[slug]/: breadcrumbs (Browse businesses › primary category › primary served town), name + short description, contact action buttons (Call / Email / Visit website, scheme-hardened), category and served-town pills, facts panel, About paragraphs, Services list, and "More like this" (up to 3: shared category first, then shared served town; published only, current business excluded, alphabetical by name then id).
- **Repositories**: getListingBySlug returns categories and served_towns as { slug, name } refs plus description and services; new listRelatedListings(db, businessId, limit = 3). Contact href helpers live in src/lib/format/contact.ts.
- **Scope unchanged**: admin editor (step 2), site pages, enquiries, hub pages/sitemap remain later steps.

## Addendum: subcategories and placements

Date: 2026-12-23. User-approved.

- migrations/0003-subcategories.sql: adds categories.parent_id (one level, NULL = main) with index, and listing_placements for future monetisation (eatured with no scope; sponsored targeting exactly one category/subcategory or town; status, start/end dates). No UI reads placements yet.
- seeds/taxonomy.sql: 15 mains + 112 subcategories derived from the user's category table, upserted by slug and re-runnable on existing databases.
- Browse: ?category=<main> includes subcategory listings; ?category=<sub> matches only that subcategory. Draft subcategories and subs under draft mains stay hidden. Active category shows main › sub breadcrumb and heading.
- Profile: categories carry parent; breadcrumb is Browse businesses › main › sub › primary served town; pills and facts show both levels.
- Related ranking: exact shared category, then shared main category, then shared served town.

## Addendum: Piopio scrape pilot

Date: 2026-12-23. User-approved.

- `migrations/0004-import-fields.sql`: adds `street_address`, `opening_hours`, `latitude`, `longitude`, `facebook_url`, `instagram_url` to `businesses`; adds `listing_sources` (provenance, unique source + source id) and `import_runs` (import audit).
- `data/piopio-scrape.json`: cleaned Bright Data Google Maps snapshot for Piopio; two generic/duplicate records skipped.
- `scripts/build-piopio-review.mjs` (`npm run data:piopio`): maps Google categories to our main + subcategory taxonomy, generates `data/piopio-review.md`, `data/piopio-review.csv`, and `seeds/piopio-drafts.sql`.
- All 38 scraped Piopio rows import as `draft` with `listing_sources` provenance and Piopio as served town. Public queries keep them hidden until a reviewer approves and publishes slugs.
- Detail page shows address, opening hours, Directions link (coordinates, fallback address), and Facebook/Instagram links when present.
- Applied to local D1 and remote D1 on 2026-12-23 (migration 0004 + `seeds/piopio-drafts.sql`); no scraped row is published.

## Addendum: Piopio publication

Date: 2026-12-23. User-approved.

- First Piopio import published on local and remote D1: 37 of 38 businesses set to `published`; Farm Source Piopio stays `draft` because Google lists it as permanently closed.
- `seeds/piopio-publish.sql` is generated from `review.approved_all_except` in `data/piopio-scrape.json` and only updates slugs with `listing_sources.source = 'google-maps-piopio'`.
- Review CSV/Markdown show the approved rows. The second Bright Data Piopio sweep (snapshot `sd_mxzer0dlo3pmeqcpe`) finished with 0 records and one `wait_element_timeout` error.

## Addendum: dummy data removed

Date: 2026-12-23. User-approved.

- Removed all 15 fictional demo businesses and their category, service-area, placement, and source links from local and remote D1.
- Production seeds no longer include dummy businesses. The fictional fixture lives only at `tests/fixtures/demo-listings.sql` for integration tests, and `seeds/demo-remote.sql` was deleted.
- Remaining D1 businesses: 37 published Piopio listings and 1 draft (Farm Source Piopio).

## Addendum: Taumarunui scrape sweep

Date: 2026-12-23. User-approved.

- Bright Data Google Maps sweep snapshot `sd_mxzgrloe1yyyef73d9` (18 keywords, Taumarunui coords, zoom 15, limit 20): 145 raw records.
- Imported 135 Taumarunui-addressed businesses as `draft` with `listing_sources.source = 'google-maps-taumarunui'`. One is flagged permanently closed.
- Skipped 11 records: 3 blank, 5 nearby-town (left for later), 1 bus stop, 2 public parks.
- `scripts/build-town-review.mjs <town>` now generates town review Markdown/CSV, draft SQL, and publish SQL; `seeds/taumarunui-publish.sql` has no updates until review.
- Applied to local and remote D1 on 2026-12-23. No Taumarunui row is published.

## Addendum: Taumarunui publication

Date: 2026-12-23. User-approved.

- Published 134 of 135 Taumarunui listings on local and remote D1. Bartlett welding and Fabrication stays `draft` because Google lists it as permanently closed.
- `seeds/taumarunui-publish.sql` publishes only approved slugs from `review.approved_all_except` in `data/taumarunui-scrape.json`, scoped to `listing_sources.source = 'google-maps-taumarunui'`.
- Review CSV/Markdown show 134 approved rows and Bartlett unapproved.
## Addendum: Te Kūiti scrape sweep

Date: 2026-12-23. User-approved.

- Bright Data Google Maps sweep snapshot `sd_mxzigens2mx0ldp68u` (18 keywords, Te Kūiti coords, zoom 15, limit 20): 146 raw records.
- Imported 113 Te Kūiti-addressed businesses as `draft` with `listing_sources.source = 'google-maps-te-kuiti'`.
- Skipped 34 records: 4 blank, 23 nearby-town, 7 non-business (parks, bus stops, council facilities).
- `seeds/te-kuiti-publish.sql` has no updates until review.
- Applied to local and remote D1 on 2026-12-23. No Te Kūiti row is published.
## Addendum: Te Kūiti publication

Date: 2026-12-23. User-approved.

- Published all 113 Te Kūiti listings on local and remote D1. None were marked permanently closed.
- `seeds/te-kuiti-publish.sql` publishes approved slugs from `review.approved_all_except` in `data/te-kuiti-scrape.json` (empty list), scoped to `listing_sources.source = 'google-maps-te-kuiti'`.
- Review CSV/Markdown show 113 approved rows.
## Addendum: Ōtorohanga scrape sweep

Date: 2026-12-23. User-approved.

- Bright Data Google Maps sweep snapshot `sd_mxzjb7dxprjt0thc4` (18 keywords, Ōtorohanga coords, zoom 15, limit 20): 146 raw records.
- Imported 119 Ōtorohanga-addressed businesses as `draft` with `listing_sources.source = 'google-maps-otorohanga'`.
- Skipped 27 records: 5 blank, 20 nearby-town (Waitomo, Kihikihi, Te Kūiti, Te Awamutu, Hauturu), 2 non-business (public pool, playground).
- Slug collisions with other towns get a `-otorohanga` suffix; `scripts/build-town-review.mjs` reads existing town draft seeds to avoid cross-town slug reuse.
- `seeds/otorohanga-publish.sql` has no updates until review. Applied to local and remote D1. No Ōtorohanga row is published.
## Addendum: Ōtorohanga publication

Date: 2026-12-23. User-approved.

- Published all 119 Ōtorohanga listings on local and remote D1. None were marked permanently closed.
- `seeds/otorohanga-publish.sql` publishes approved slugs from `review.approved_all_except` in `data/otorohanga-scrape.json` (empty list), scoped to `listing_sources.source = 'google-maps-otorohanga'`.
- Review CSV/Markdown show 119 approved rows.
