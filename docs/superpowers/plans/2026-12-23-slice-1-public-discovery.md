# Slice 1 Public Discovery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove service-area matching end to end: a published builder based in Te Kūiti and explicitly assigned Piopio appears in Piopio results with one canonical profile.

**Architecture:** Astro 7.5.3 on Cloudflare Workers via `@astrojs/cloudflare` 14.4.11 with `wrangler` 4.176.2, `output: 'server'`, D1 binding `DB` read through `Astro.locals.runtime.env.DB`. Raw prepared SQL lives in typed repository modules. Vitest 4.1.12 with `@cloudflare/vitest-pool-workers` 0.23.0 runs the real local D1 against real migrations and seeds.

**Tech Stack:** Astro, Cloudflare Workers, D1, TypeScript strict, Vitest + vitest-pool-workers.

**Spec:** `docs/superpowers/specs/2026-12-23-slice-1-design.md` (and `PROJECT-SCOPE.md` for product intent)

## Global Constraints

- Pin `astro@7.5.3`, `@astrojs/cloudflare@14.4.11`, `wrangler@4.176.2` (adapter 14 peers: astro ^7.0.0, wrangler ^4.83.0).
- Pin test deps: `vitest@4.1.12`, `@cloudflare/vitest-pool-workers@0.23.0` (pool peer: vitest ^4.1.0 — do NOT use vitest 5).
- `output: 'server'`; `export const prerender = true` only on routes that do not read D1.
- Strict TypeScript. Queries in `src/lib/server/repositories/`, validation in `src/lib/validation/`, never inline SQL in `.astro` files.
- No client UI framework. Native forms, links, CSS.
- Service coverage comes only from `business_service_areas` rows — never inferred from `businesses.base_town_id`.
- Only `businesses.status = 'published'` rows are public. `draft` and `archived` never appear.
- Slugs are lowercase kebab-case matching `^[a-z0-9]+(-[a-z0-9]+)*$`.
- Ordering is `name COLLATE NOCASE, id`; page size 20.
- Fictional fixtures only. Preserve te reo Māori macrons in display names (Te Kūiti, Ōtorohanga).
- Git commits in this repo: use `git -c user.name="leone" -c user.email="leone@local" commit` if no identity configured. PowerShell 5 shell: chain commands with `;`, not `&&`.

## Review Focus

- A business based in a town but with no `business_service_areas` row must NOT appear in that town's results. (test in Task 3)
- A draft or archived business with a matching service area must NOT appear in list or profile. (test in Task 3)
- Unknown or malformed `?town=` / `?category=` / `?q=` values must render an empty state, not a 500. (test in Task 3)
- `?page=` out of range (0, negative, non-numeric, past last page) must clamp to a valid page, not crash or render an empty page. (test in Task 5)
- A request for an unknown or draft business slug must return HTTP 404 with navigation, and never leak draft fields. (test in Task 4)

---

### Task 1: Scaffold Astro + Cloudflare + D1 binding smoke test

**Files:**
- Create: `package.json`, `astro.config.mjs`, `wrangler.jsonc`, `tsconfig.json`, `src/env.d.ts`, `src/pages/index.astro`, `.gitignore`

**Interfaces:**
- Produces: D1 binding `DB` typed on `App.Locals['runtime']['env']['DB']` as `D1Database`; npm scripts `dev`, `build`, `preview`, `check`, `test`, `db:migrate:local`, `db:seed:local`.

- [ ] **Step 1: Create `package.json` and install**

```json
{
  "name": "king-country-directory",
  "type": "module",
  "private": true,
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "test": "vitest run",
    "db:migrate:local": "wrangler d1 migrations apply DB --local",
    "db:seed:local": "wrangler d1 execute DB --local --file=seeds/taxonomy.sql && wrangler d1 execute DB --local --file=seeds/demo-listings.sql"
  }
}
```

Run: `npm install astro@7.5.3 @astrojs/cloudflare@14.4.11` then `npm install -D wrangler@4.176.2 @astrojs/check typescript`
Expected: install succeeds, `package-lock.json` created.

If `package.json` scripts contain `&&`, that is fine (npm runs scripts through cmd on Windows, not the plan-author's PowerShell).

- [ ] **Step 2: Create `astro.config.mjs`**

```js
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  output: 'server',
  adapter: cloudflare(),
});
```

- [ ] **Step 3: Create `wrangler.jsonc`**

```jsonc
{
  "name": "king-country-directory",
  "main": "@astrojs/cloudflare/entrypoints/server",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "king-country-db",
      "database_id": "00000000-0000-0000-0000-000000000000",
      "migrations_dir": "migrations"
    }
  ]
}
```

`database_id` is a placeholder for local D1 only; real IDs come from `wrangler d1 create` at deploy time (out of scope).

- [ ] **Step 4: Create `tsconfig.json`, `src/env.d.ts`, `.gitignore`**

`tsconfig.json`:
```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

`src/env.d.ts`:
```ts
/// <reference types="astro/client" />

type Runtime = import('@astrojs/cloudflare').Runtime<{ DB: D1Database }>;

declare namespace App {
  interface Locals extends Runtime {}
}
```

If `@astrojs/cloudflare` 14 does not export a `Runtime` type (check `node_modules/@astrojs/cloudflare` `.d.ts`), declare the shape directly:
```ts
declare namespace App {
  interface Locals {
    runtime: { env: { DB: D1Database } };
  }
}
```

`.gitignore`: `node_modules/`, `dist/`, `.astro/`, `.wrangler/`, `.dev.vars`, `coverage/`

- [ ] **Step 5: Smoke page `src/pages/index.astro`**

```astro
---
const db = Astro.locals.runtime.env.DB;
const row = await db.prepare('SELECT 1 AS ok').first<{ ok: number }>();
---
<html lang="en-NZ"><body><p>DB ok: {row?.ok === 1}</p></body></html>
```

- [ ] **Step 6: Verify build, type check, and dev binding**

Run, in order:
1. `npm run build` — Expected: build succeeds, worker output produced.
2. `npm run check` — Expected: 0 errors.
3. `npm run dev` in background, request `/` — Expected: HTML contains `DB ok: true`. Stop dev server.

If step 6.3 shows the binding undefined, the adapter version's locals shape differs from Step 4; fix `src/env.d.ts` and the access path per the installed package's types before continuing.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json astro.config.mjs wrangler.jsonc tsconfig.json src/env.d.ts src/pages/index.astro .gitignore
git commit -m "chore: scaffold Astro 7 + Cloudflare Workers + D1 binding"
```

---

### Task 2: Schema migration and fictional seeds

**Files:**
- Create: `migrations/0001-core.sql`, `seeds/taxonomy.sql`, `seeds/demo-listings.sql`

**Interfaces:**
- Produces tables `towns(id, slug, name, status)`, `categories(id, slug, name, status)`, `businesses(id, slug, name, short_description, base_town_id, public_email, phone, website, status, last_checked_at, created_at, updated_at)`, `business_categories(business_id, category_id)`, `business_service_areas(business_id, town_id)`.

- [ ] **Step 1: Write `migrations/0001-core.sql`**

Rules pinned:
- `towns` and `categories`: `id INTEGER PRIMARY KEY`, `slug TEXT NOT NULL UNIQUE`, `name TEXT NOT NULL`, `status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published'))`.
- `businesses`: `id INTEGER PRIMARY KEY`, `slug TEXT NOT NULL UNIQUE`, `name TEXT NOT NULL`, `short_description TEXT`, `base_town_id INTEGER REFERENCES towns(id)`, `public_email TEXT`, `phone TEXT`, `website TEXT`, `status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived'))`, `last_checked_at TEXT`, `created_at TEXT NOT NULL DEFAULT (datetime('now'))`, `updated_at TEXT NOT NULL DEFAULT (datetime('now'))`.
- `business_categories`: `business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE`, `category_id INTEGER NOT NULL REFERENCES categories(id)`, `PRIMARY KEY (business_id, category_id)`.
- `business_service_areas`: `business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE`, `town_id INTEGER NOT NULL REFERENCES towns(id)`, `PRIMARY KEY (business_id, town_id)`.
- Indexes: `business_service_areas(town_id, business_id)`, `business_categories(category_id, business_id)`, `businesses(status, name)`.
- `PRAGMA foreign_keys = ON;` at top is not persisted across D1 connections; do not rely on it for app logic.

- [ ] **Step 2: Write `seeds/taxonomy.sql`**

Towns (exact slugs and display names): `te-kuiti` / `Te Kūiti`, `otorohanga` / `Ōtorohanga`, `piopio` / `Piopio`, `taumarunui` / `Taumarunui`.
Categories: `builders` / `Builders`, `electricians` / `Electricians`, `plumbers` / `Plumbers`.
Use `INSERT OR IGNORE` keyed on slug. All `status = 'published'`.

- [ ] **Step 3: Write `seeds/demo-listings.sql`**

Three fictional published businesses plus one draft, all `source` ids not yet needed (imports are step 2):
1. `example-builders` / "Example Builders" — `base_town_id` = Te Kūiti, category `builders`, service areas Te Kūiti + Piopio, `short_description` "Fictional builder for Te Kūiti and Piopio.", `status = 'published'`.
2. `kuiti-electrical` / "Kūiti Electrical" — base Ōtorohanga, category `electricians`, service area Ōtorohanga, published.
3. `taumarunui-plumbing` / "Taumarunui Plumbing" — base Taumarunui, category `plumbers`, service area Taumarunui, published.
4. `base-town-only-builders` / "Base Town Only Builders" — `base_town_id` = Te Kūiti, category `builders`, NO service areas, published. (Fixture for the no-inference invariant.)
5. `draft-builders` / "Draft Builders" — base Piopio, category `builders`, service area Piopio, `status = 'draft'`. (Fixture for non-public leak.)

Ids may be explicit integers (1–4 towns, 1–3 categories, 1–5 businesses) so joins are deterministic.

- [ ] **Step 4: Apply and verify locally**

Run: `npm run db:migrate:local; npm run db:seed:local`
Then: `wrangler d1 execute DB --local --command "SELECT COUNT(*) AS n FROM businesses"`
Expected: `n = 5`.

- [ ] **Step 5: Commit**

```bash
git add migrations/0001-core.sql seeds/taxonomy.sql seeds/demo-listings.sql
git commit -m "feat: add core D1 schema and fictional seeds"
```

---

### Task 3: DB helper, validation, repositories, and the service-area integration test

**Files:**
- Create: `src/lib/server/db/get-db.ts`, `src/lib/validation/filters.ts`, `src/lib/server/repositories/listings.ts`, `src/lib/server/repositories/taxonomy.ts`, `vitest.config.ts`, `tests/integration/setup.ts`, `tests/integration/service-area.test.ts`
- Modify: `package.json` (add `test` deps already installed here)

**Interfaces:**
- Consumes: `App.Locals` from Task 1; tables from Task 2.
- Produces:
  - `getDb(locals: App.Locals): D1Database`
  - `parseListingFilters(url: URL): ListingFilters` where `ListingFilters = { town: string | null; category: string | null; q: string | null; page: number }`
  - `PAGE_SIZE = 20`
  - `listListings(db: D1Database, filters: ListingFilters): Promise<ListingPage>` where `ListingPage = { items: ListingCard[]; total: number; page: number; pageCount: number }`
  - `getListingBySlug(db: D1Database, slug: string): Promise<BusinessProfile | null>`
  - `listTowns(db: D1Database): Promise<Term[]>` and `listCategories(db: D1Database): Promise<Term[]>` where `Term = { slug: string; name: string }`
  - `ListingCard = { id: number; slug: string; name: string; short_description: string | null; base_town_name: string | null; served_town_names: string[] }`
  - `BusinessProfile = ListingCard & { public_email: string | null; phone: string | null; website: string | null; last_checked_at: string | null; category_names: string[] }`

- [ ] **Step 1: Install test dependencies**

Run: `npm install -D vitest@4.1.12 @cloudflare/vitest-pool-workers@0.23.0`
Expected: install succeeds without peer errors.

- [ ] **Step 2: Write the failing integration test**

`vitest.config.ts`:
```ts
import { defineWorkersConfig } from '@cloudflare/vitest-pool-workers/config';

export default defineWorkersConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['./tests/integration/setup.ts'],
    poolOptions: {
      workers: {
        wrangler: { configPath: './wrangler.jsonc' },
      },
    },
  },
});
```

`tests/integration/setup.ts`: read `migrations/0001-core.sql`, `seeds/taxonomy.sql`, `seeds/demo-listings.sql` with `node:fs` `readFileSync` (workerd has `nodejs_compat`), and execute each with `env.DB.exec(sql)` from `cloudflare:test`. Drop/recreate by running `DROP TABLE IF EXISTS ...` first or rely on fresh storage per run (`isolatedStorage` default); whichever works, the test must start from the seeded state.

`tests/integration/service-area.test.ts` — cases and exact assertions:
1. `listListings(db, { town: 'piopio', category: null, q: null, page: 1 })` returns exactly `['example-builders']`; its `base_town_name === 'Te Kūiti'`; `served_town_names` sorted equals `['Piopio', 'Te Kūiti']`.
2. Same filters with `town: 'taumarunui'` do NOT include `example-builders`.
3. `town: 'te-kuiti'` returns `['example-builders']` only — `base-town-only-builders` (based there, no service area) is NOT returned. This is the core invariant.
4. `category: 'builders'` does not include `draft-builders` (draft).
5. `getListingBySlug(db, 'example-builders')` returns the profile with `category_names: ['Builders']`; `getListingBySlug(db, 'draft-builders')` and `getListingBySlug(db, 'missing')` return `null`.
6. `town: 'unknown-slug'` returns `{ items: [], total: 0, page: 1, pageCount: 0 }`.
7. `q: 'example'` returns `example-builders`; `q: 'Kūiti'` returns `kuiti-electrical` (macron match, LIKE is fine).

- [ ] **Step 3: Run the test to see it fail**

Run: `npm test`
Expected: FAIL (modules `src/lib/...` do not exist).

- [ ] **Step 4: Implement**

`src/lib/server/db/get-db.ts`:
```ts
export function getDb(locals: App.Locals): D1Database {
  return locals.runtime.env.DB;
}
```

`src/lib/validation/filters.ts`: `parseListingFilters(url)` reads `town`, `category`, `q`, `page`; trims; empty → `null`; `town`/`category` kept only if they match `/^[a-z0-9]+(-[a-z0-9]+)*$/` (else `null`); `page` = `Math.max(1, Math.trunc(Number(param)) || 1)`; `q` truncated to 100 chars, `null` if empty.

`src/lib/server/repositories/listings.ts`:
- `listListings` runs:
  - `WHERE b.status = 'published'`
  - town filter: `EXISTS (SELECT 1 FROM business_service_areas sa JOIN towns t ON t.id = sa.town_id WHERE sa.business_id = b.id AND t.slug = ?1 AND t.status = 'published')`
  - category filter: `EXISTS (SELECT 1 FROM business_categories bc JOIN categories c ON c.id = bc.category_id WHERE bc.business_id = b.id AND c.slug = ?2 AND c.status = 'published')`
  - name filter: `b.name LIKE '%' || ?3 || '%'`
  - Count query with same predicates; item query selects `b.id, b.slug, b.name, b.short_description`, base town name via `LEFT JOIN towns bt ON bt.id = b.base_town_id`, served towns via correlated subquery `(SELECT group_concat(t2.name, char(31)) FROM business_service_areas sa2 JOIN towns t2 ON t2.id = sa2.town_id WHERE sa2.business_id = b.id AND t2.status = 'published')`; split on `char(31)`, filter empties, sort with `localeCompare`.
  - `ORDER BY b.name COLLATE NOCASE, b.id LIMIT ?4 OFFSET ?5`; `LIMIT = PAGE_SIZE`, `OFFSET = (page - 1) * PAGE_SIZE`.
  - `pageCount = Math.ceil(total / PAGE_SIZE)`; clamp `page` to `max(1, min(page, max(1, pageCount)))` — if clamped, re-run the item query with the clamped offset (or compute offset after count first).
  - Bind positional params explicitly (use numbered `?1..?5` consistently; bind `null` for absent filters, which SQLite handles in `?n IS NULL` style predicates — write the predicates as `(?1 IS NULL OR EXISTS (... t.slug = ?1 ...))`). Run this exact `?n IS NULL OR ...` form.
- `getListingBySlug`: single query joining base town, plus separate small queries for served towns and categories; returns `null` unless `b.status = 'published'`.
- `taxonomy.ts`: `listTowns` / `listCategories` return published rows ordered by `name COLLATE NOCASE`.

- [ ] **Step 5: Run tests and type check**

Run: `npm test; npm run check`
Expected: all Task 3 tests PASS, 0 type errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib vitest.config.ts tests package.json package-lock.json
git commit -m "feat: add D1 repositories and service-area integration tests"
```

---

### Task 4: Public browse page and canonical profile

**Files:**
- Create: `src/layouts/PublicLayout.astro`, `src/components/shared/Seo.astro`, `src/components/directory/BusinessCard.astro`, `src/components/directory/Filters.astro`, `src/components/shared/NotFound.astro`, `src/pages/businesses/index.astro`, `src/pages/business/[slug].astro`, `src/pages/404.astro`
- Modify: `src/pages/index.astro` (replaced in Task 5; leave working link to `/businesses/` here)

**Interfaces:**
- Consumes: `getDb`, `parseListingFilters`, `listListings`, `getListingBySlug`, `listTowns`, `listCategories` (Task 3).
- Produces: components with props `Seo({ title, description?, noindex? })`, `BusinessCard({ listing: ListingCard })`, `Filters({ towns: Term[], categories: Term[], filters: ListingFilters })`, `PublicLayout` with `<slot />`, `NotFound()`.

- [ ] **Step 1: Build the shared pieces**

- `PublicLayout.astro`: `<html lang="en-NZ">`, header with link to `/` and `/businesses/`, `<main><slot /></main>`, footer with `/businesses/` link. Imports `../styles/global.css` (created here: plain CSS, mobile-friendly, compact cards grid).
- `Seo.astro`: `<title>`, `<meta name="description">` when given, `<meta name="robots" content="noindex">` when `noindex` true.
- `BusinessCard.astro`: links to `/business/${listing.slug}/`; shows `name`, `short_description`, and a location line `Based in {base_town_name}` (or "Based in —" omitted when null) plus `Serves {served_town_names.join(' and ')}` when served towns exist. Do not require images.
- `Filters.astro`: native `<form method="get" action="/businesses/">` with `<label>` + `<select name="town">` (default "All towns", options from `towns`, selected = `filters.town`), `<select name="category">` (same), `<input type="search" name="q" value={filters.q ?? ''}>`, submit button "Search", and a "Clear filters" link to `/businesses/`.
- `NotFound.astro`: heading "Page not found", links to `/` and `/businesses/`.

- [ ] **Step 2: `/businesses/index.astro`**

Frontmatter: `const url = new URL(Astro.request.url); const filters = parseListingFilters(url); const db = getDb(Astro.locals);` fetch towns, categories, `listListings(db, filters)`. Render `PublicLayout` → `Seo` (title "Browse businesses | King Country Directory", `noindex` true because filter combinations stay out of the index) → `Filters` → results count → grid of `BusinessCard` or empty state text ("No businesses match those filters. Try clearing filters.") with the clear-filters link → pagination links only when `pageCount > 1`: prev/next anchors preserving `town`, `category`, `q` via `URLSearchParams`.

- [ ] **Step 3: `/business/[slug].astro`**

`export const prerender = false;` (explicit, though default with server output). `const listing = await getListingBySlug(getDb(Astro.locals), Astro.params.slug ?? '');` If null: `Astro.response.status = 404;` render `PublicLayout` → `NotFound`. Else render `Seo` (title `${listing.name} | King Country Directory`, description `short_description ?? ''`), `name`, `short_description`, location line with "Based in" and "Serves" labelled distinctly, categories list, public contacts (`public_email` as mailto, `phone` as tel, `website` as external link — only when non-null), "Last checked" date when `last_checked_at` non-null, back link to `/businesses/`.

- [ ] **Step 4: `404.astro`**

Renders `PublicLayout` → `NotFound`. (Astro returns HTTP 404 for this page on the server.)

- [ ] **Step 5: Verify against local D1**

Run: `npm run db:migrate:local; npm run db:seed:local` then `npm run build; npm run check`.
Then start `npm run dev`, fetch:
- `/businesses/?town=piopio` → contains "Example Builders" and the text "Based in Te Kūiti" and "Serves Piopio and Te Kūiti".
- `/businesses/?town=taumarunui` → does NOT contain "Example Builders".
- `/business/example-builders/` → 200, profile facts shown.
- `/business/draft-builders/` and `/business/missing/` → HTTP 404 with navigation links.
- `/businesses/?town=nope&page=abc` → 200, empty state.
Stop dev server.

- [ ] **Step 6: Commit**

```bash
git add src/layouts src/components src/pages src/styles
git commit -m "feat: add browse page, canonical profile, and 404"
```

---

### Task 5: Homepage, README, and final verification

**Files:**
- Modify: `src/pages/index.astro`
- Create: `README.md`
- Modify: `tests/integration/service-area.test.ts` (add pagination clamp + filter-parsing tests)

**Interfaces:**
- Consumes: everything from Tasks 1–4.

- [ ] **Step 1: Add tests for pagination clamping and filter parsing**

In `service-area.test.ts`:
- `parseListingFilters(new URL('https://x/businesses/?page=0'))` → `page === 1`; `?page=abc` → `page === 1`; `?page=99` with 1 builder result → `listListings` returns `page === 1` and the same items.
- `parseListingFilters(new URL('https://x/businesses/?town=Bad Slug!'))` → `town === null`.
- `parseListingFilters(new URL('https://x/businesses/?q=' + 'a'.repeat(200)))` → `q.length === 100`.
- Draft/archived exclusion already covered; also assert `listListings` on empty filters excludes both `draft-builders` and any archived row.

- [ ] **Step 2: Run tests (they should pass once implementation is confirmed; if the clamp is not yet honored in `listListings`, fix it now)**

Run: `npm test`
Expected: PASS.

- [ ] **Step 3: Rewrite `src/pages/index.astro`**

Server-render: `Seo` title "King Country Business Directory", heading "Find businesses that serve your town.", native GET search form (town select + category select from `listTowns`/`listCategories`, optional `q`, action `/businesses/`), links to office-less hubs expressed as `/businesses/?town=<slug>` and `/businesses/?category=<slug>` (towns first, then categories), a small grid of up to 6 published listings from `listListings(db, { town: null, category: null, q: null, page: 1 })` with a link "Browse all businesses" → `/businesses/`. No newsletter, no editorial lead.

- [ ] **Step 4: Write `README.md`**

Must document exactly: prerequisites (Node 22+, npm), `npm install`, `npm run db:migrate:local`, `npm run db:seed:local`, `npm run dev`, `npm run build`, `npm run preview`, `npm run test`, `npm run check`, pinned version pair (astro 7.5.3 / adapter 14.4.11 / wrangler 4.176.2), why adapter 14 rather than 15 (scope §12 wrangler layout; `cf migrate` path later), where migrations and seeds live, placeholder `database_id` note, and a short "slice 1 scope / what is not built yet" list referencing `docs/superpowers/specs/2026-12-23-slice-1-design.md`.

- [ ] **Step 5: Final verification**

Run: `npm run check; npm test; npm run build`
Expected: 0 errors, all tests pass, build succeeds.
Manual: `npm run dev` → `/` shows search, town links, category links, listings grid; `/businesses/?town=piopio` shows the builder. Stop dev server.

- [ ] **Step 6: Commit**

```bash
git add src/pages/index.astro README.md tests/integration/service-area.test.ts
git commit -m "feat: add homepage discovery and docs; verify slice 1"
```
