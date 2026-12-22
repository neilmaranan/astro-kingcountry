# King Country Business Directory — Project Scope

Version: 0.3
Status: Proposed
Audience: Project owner and AI coding assistants
Region: King Country / Te Rohe Pōtae, Aotearoa New Zealand

## 1. Product goal

Build a fast, mobile-friendly directory that helps people find businesses that actually serve their town and contact them without creating an account.

Service-area accuracy is the main point of difference. A builder based in Te Kūiti who works in Piopio should appear in Piopio search results without needing a duplicate profile or being described as based there.

Start with a narrow, verified inventory, such as trades serving Te Kūiti, Ōtorohanga, Piopio, and Taumarunui. This is a proposed rollout list, not a definition of the region's boundaries. Keep towns and categories configurable in D1.

## 2. Release scope

| Phase | In scope |
| --- | --- |
| 1 — Public directory and admin | Public search and browse, business profiles, business enquiries, private correction reports, admin authentication, manual listing management, CSV and JSON imports, admin-managed site pages, technical SEO |
| 2 — Owner accounts | Owner sign-in, listing claims, business membership permissions, reviewed listing edits, basic enquiry metrics |
| 3 — Monetisation | Free basic listings, clearly labelled sponsorships or enhanced profiles, hosted checkout, webhook-driven benefits |
| 4 — Community | Moderated comments or reviews, only after choosing the feedback model and assigning moderation responsibility |

Not in Phase 1: owner accounts, automatic billing, public comments, star ratings, visitor-to-business payments, map-first browsing, a newsletter, a general-purpose tag system, automatic scraping, an external search engine, a visual page builder, a media library, or mass-generated town/category pages.

## 3. Technical decisions

- Use Astro with strict TypeScript and the official Cloudflare adapter. Deploy to Cloudflare Workers. Pin the Astro and adapter versions and use the binding API documented for that version pair.
- Use Cloudflare D1 in production, a separate D1 database in staging, and local D1 for development. Keep SQL migrations and fictional seed fixtures in Git. Do not maintain a separate standalone SQLite implementation.
- D1 is the source of truth for businesses, towns, categories, and admin-managed site pages. Do not duplicate these records into Astro Content Collections. Add a separate Markdown collection only if a later editorial feature needs it.
- Render database-backed routes on demand. Prerender only routes whose content does not depend on D1 or admin publishing.
- Use native `.astro` components, CSS, links, and forms by default. Keep the public directory usable without browser JavaScript, apart from any explicitly approved anti-abuse requirement for form submission.
- Do not install a client UI framework in the initial scaffold. If column mapping or interactive row selection later justifies an admin island, prefer Svelte unless there is existing React code worth reusing. Astro still owns routing and server rendering; D1 writes, validation, and permissions stay server-side.
- Put database queries, authorisation, validation, and integrations in typed server modules rather than page templates.
- Select a Workers-compatible auth solution and transactional email provider before implementation. Keep credentials server-side and restrict staging email delivery to approved test recipients.

## 4. Public design direction

Use LocalFinds as a reference for compact listing cards, browse sections, and a scannable grid. Rebuild the components for the King Country directory rather than assuming anything about the reference site's code or backend.

### Homepage order

1. **Search:** Lead with “Find businesses that serve your town.” Show Town served and Category filters; allow an optional business name.
2. **Browse by town:** Place links to the initial town hubs immediately below search.
3. **Browse by category:** Use controlled category links such as Builders, Electricians, and Plumbers instead of a free-form tag cloud.
4. **Browse local businesses:** Show a small grid of published listings and link to `/businesses/`. Do not imply that these are ranked or recommended unless there is a stated selection policy.
5. **Footer:** Show standard directory links and approved site pages such as About, Contact, and Privacy.

Do not lead with an editorial feature or newsletter signup in Phase 1. Do not require images on listing cards. Use real business images only where available and approved.

### Business cards and profiles

- Cards show the business name, category, short description, and relevant location facts. Label “Based in” and “Serves” distinctly. For example: “Based in Te Kūiti · Serves Piopio and Te Kūiti.”
- Do not carry over restaurant price bands, editorial quotes, or review-style badges.
- Each card links to one canonical profile. Put the full service area, contact options, enquiry form, and correction form on the profile rather than on every card.

## 5. Public routes

| Route | Astro file | Requirements |
| --- | --- | --- |
| `/` | `src/pages/index.astro` | Homepage with search, town links, category links, and a small listing grid. |
| `/businesses/` | `src/pages/businesses/index.astro` | Search by business name and filter by town served and category. Use query parameters, bounded pagination, deterministic ordering, clear filters, and useful empty states. |
| `/business/[slug]/` | `src/pages/business/[slug].astro` | Canonical business profile with services, base town, towns served, public contacts, and last checked date where known. Host enquiry and correction forms here. |
| `/towns/[slug]/` | `src/pages/towns/[slug].astro` | Show published businesses explicitly assigned to serve the town, regardless of where they are based. Link to category filters. |
| `/categories/[slug]/` | `src/pages/categories/[slug].astro` | Show published businesses in the category and let visitors narrow by town served. |
| `/about/`, `/contact/`, `/privacy/`, other published site pages | `src/pages/[slug].astro` | Render one D1-backed site page per slug using the public layout. Unknown and unpublished slugs return 404. |
| `/sitemap.xml` | `src/pages/sitemap.xml.ts` | Include canonical, indexable public routes and eligible published D1 records. |
| Not found | `src/pages/404.astro` | Provide useful navigation and return HTTP 404. |

- A native GET form should produce a shareable URL such as `/businesses/?town=piopio&category=builders`. The server renders matching results.
- Defer dedicated pages such as `/towns/piopio/builders/` until there is enough verified inventory and local information to justify a separate indexable page.
- Use POST endpoints `/api/enquiries/` and `/api/corrections/` for the two profile forms. Add `/api/site-contact/` only if a site contact form is approved.
- Keep dedicated directory routes in Astro. The root `[slug].astro` route is for standard site pages, not listings or route overrides.

## 6. Admin routes and permissions

| Route | Screen | Requirements |
| --- | --- | --- |
| `/admin/` | Operations dashboard | Show draft listings, pending corrections, recent import results, and failed enquiries where applicable. No analytics charts required. |
| `/admin/listings/` | Listing management | Search and filter by status, town, and category. Find imported drafts and listings with proposed updates. |
| `/admin/listings/new/` | New listing | Create a listing manually using the shared listing editor. |
| `/admin/listings/[id]/` | Listing editor | Edit public details, base town, service areas, categories, and the private enquiry recipient. Preview, publish, archive, and review proposed import changes. |
| `/admin/imports/` | CSV and JSON import | Upload, dry run, apply eligible rows, and review recent history. Offer downloadable templates for both formats. |
| `/admin/corrections/` | Correction queue | Review visitor reports, open the relevant listing, and resolve or dismiss reports. Reports never change listings automatically. |
| `/admin/pages/` | Site pages | List drafts and published pages, and link to create or edit. |
| `/admin/pages/new/` | New site page | Create a draft using the shared site page editor. |
| `/admin/pages/[id]/` | Site page editor | Edit the content and metadata, manage footer placement, and publish or unpublish. |
| `/admin/pages/preview/[id]/` | Site page preview | Render the saved draft in the public layout, visible only to an authenticated admin. |

- Add a login or callback route only if the selected auth provider requires it.
- Visitors do not need accounts. Admin accounts are the only accounts required for Phase 1.
- Guard all admin pages, previews, and mutation handlers on the server. `AdminLayout.astro`, hidden links, and `noindex` are not access controls.
- Maintain the initial town and category taxonomy through seed data or controlled updates. Separate taxonomy admin screens are not required at launch.

## 7. Site page publishing

### Content and workflow

1. Admin creates a draft with a title, slug, and Markdown body. Optional fields: SEO title, SEO description, footer label, and footer order. Footer placement is off by default.
2. Admin previews the saved draft using the public layout. Preview responses must not be shared-cached or indexed.
3. Admin publishes the page. It becomes available at its root slug without a redeploy.
4. Admin can edit a published page or unpublish it. In Phase 1, saving edits to a published page changes the live page; separate staged revisions of published pages are out of scope. Use clearly labelled controls so this behaviour is obvious.
5. Unpublishing removes the page from public navigation and the sitemap and returns 404 at its public URL.

### Initial pages

- **About:** Explain directory coverage, how listings are maintained, and what “last checked” means.
- **Contact:** Route messages to the directory operator, not to an individual listed business. An email link is sufficient for launch. If a form is approved, render a dedicated Astro component on the Contact page and use a separate endpoint, recipient, and privacy disclosure from the business enquiry form.
- **Privacy:** Explain what public forms collect, who receives the information, and how to request access or correction. Keep `/privacy/` stable. If a hard-coded Astro privacy page exists, remove it only once the D1-backed replacement is seeded and ready.

### Publishing rules

- Store site pages separately from business listings. The CSV and JSON listing importer must not create or edit site pages.
- Treat slugs as stable lowercase kebab-case identifiers. Reserve root paths used by Astro routes, assets, and system endpoints. Examples: `admin`, `api`, `business`, `businesses`, `towns`, `categories`, `templates`, and `images`.
- Freeze a slug after first publication in Phase 1 unless a deliberate redirect workflow is added.
- Render Markdown without allowing arbitrary HTML, scripts, or unsafe link destinations. Forms and other interactive UI are application components, not Markdown embeds.
- Only published pages opted into footer navigation appear there. Keep primary directory navigation fixed.
- Use the shared SEO component and sitemap rules. Do not expose drafts through public queries, preview URLs, navigation, or the sitemap.

## 8. D1 records and invariants

| Record | Purpose |
| --- | --- |
| `businesses` | Stable ID, unique public slug, name, description, optional NZBN, base town, public contacts, private enquiry recipient and approval, publication status, last details check |
| `towns`, `categories` | Display names, stable slugs, and publication status |
| `business_categories` | Explicit business-category assignments |
| `business_service_areas` | Explicit town service-area assignments, separate from base town |
| `listing_sources` | Unique `(source, source_id)` identity mapped to a business, with provenance and import timestamps |
| `listing_redirects` | Legacy slugs mapped to surviving profiles after approved renames or merges |
| `import_runs`, `import_rows` | Admin actor, timestamps, row references, validation and apply outcomes, and proposed changes needed for review |
| `site_pages` | Stable ID, unique slug, title, Markdown body, SEO overrides, status, footer settings, and creation, update, and publication timestamps |
| `correction_reports` | Business ID, report, optional reply contact, and review status |
| `enquiry_events` | Business ID, timestamps, submission and delivery status, optional provider message ID |
| `admin_audit_log` | Actor, action, target, timestamp, and necessary change details; exclude secrets and unnecessary personal data |

### Listing invariants

- Use `draft`, `published`, and `archived` for business listings. Draft and archived listings are not public. Use `draft` and `published` for site pages.
- A business has one public profile. Multiple service towns produce multiple browse appearances, not multiple profiles.
- Do not infer service coverage from a base town, registered address, or NZBN. Assign towns served explicitly.
- Keep publication status, owner claim status, date of last fact check, and sponsorship state separate.
- Keep `enquiry_email` separate from `public_email`. Never expose the private recipient in public HTML, JSON-LD, API responses, logs, or client-side component props. Changing the recipient clears approval until the new address is approved.
- Use foreign keys, uniqueness constraints, and indexes for identity, visibility, and town/category access patterns.
- Preserve business slugs on import. Approved renames or merges can create redirects. Do not redirect every removed listing to the homepage.

## 9. CSV and JSON listing imports

Support both formats on `/admin/imports/`. Use separate parsers that produce the same normalised record type, followed by one validation, matching, preview, and apply pipeline.

| Field | Phase 1 rule |
| --- | --- |
| `source` | Required stable source namespace. |
| `source_id` | Required identifier within the source. Store as text. |
| `name` | Required public display name. |
| `base_town` | Optional existing town slug. Does not imply the town is served. |
| `service_towns` | Existing town slugs. A draft can have none; it will not qualify for town results without explicit assignments. |
| `categories` | At least one existing category slug. |
| `description`, `phone`, `website`, `nzbn` | Optional. Treat phone numbers and identifiers as text. |
| `public_email`, `enquiry_email` | Separate optional fields. Imported enquiry recipients are not automatically approved. |

CSV uses a header row and `|` between multiple values in `service_towns` and `categories`:

    source,source_id,name,base_town,service_towns,categories
    manual-seed,trade-001,Example Builders,te-kuiti,te-kuiti|piopio,builders

JSON uses a top-level array of objects and arrays for multivalue fields:

    [
      {
        "source": "manual-seed",
        "source_id": "trade-001",
        "name": "Example Builders",
        "base_town": "te-kuiti",
        "service_towns": ["te-kuiti", "piopio"],
        "categories": ["builders"]
      }
    ]

### Preview and application workflow

1. **Upload and validate.** Enforce file-size and row-count limits. Report malformed files at file level and invalid fields, unknown taxonomy slugs, or duplicate source keys at row level.
2. **Dry run.** Do not mutate listings. Classify each row as `Create draft`, `Update draft`, `No change`, `Needs review`, or `Invalid`. Show changed fields and reasons where appropriate.
3. **Match.** An exact `(source, source_id)` match targets its linked listing. Similar names and matching NZBNs can flag possible duplicates but never trigger automatic merges.
4. **Apply.** Use a server-owned preview ID, not a list of changes supplied by the browser. Recheck admin authorisation and target state. Create new listings as drafts and update matching drafts when safe. Queue proposed changes to published listings for explicit review. Never silently restore archived listings.
5. **Avoid destructive updates.** Blank optional fields do not erase existing values. Clear a field intentionally in the editor. If a target changed after preview, require fresh review rather than overwriting it.
6. **Report results.** Show created, updated, unchanged, skipped, and rejected counts with row references and reasons. Retain the audit summary and pending changes needed for review; do not retain raw uploads by default.

Equivalent CSV and JSON fixtures must produce equivalent data. Reapplying an unchanged file must not create duplicate listings or duplicate pending changes. If a batch partly fails, show what was written and make a retry safe.

## 10. Enquiries and corrections

### Business enquiries

- Show the form only for published businesses with an approved recipient. Otherwise, show available public contact alternatives.
- Ask for name, reply email, and message. Identify the receiving business before submission. Do not accept attachments.
- Validate and rate-limit submissions. Resolve the recipient server-side from the listing ID, never from an address supplied by the browser.
- Send from the directory's sending domain and use the validated visitor address as `Reply-To`.
- Distinguish form submission, provider acceptance, confirmed delivery, failure, and bounce. Never claim delivery based on provider acceptance alone.
- Do not persist message bodies in D1 or routine logs by default. Surface failed deliveries to admins.

### Corrections

- Let visitors privately report inaccurate listing information, with an optional reply email.
- Add reports to the admin queue. Admins can update the listing separately and resolve or dismiss the report.
- Never expose reports publicly or turn them into public comments.

## 11. SEO, GEO, and AI discovery

- Render meaningful business facts as visible HTML: name, services, base town, towns served, public contacts, and last checked date where known.
- Use one canonical URL per business and per published site page. Set a consistent production origin and trailing-slash policy.
- Keep internal search results and arbitrary filter combinations out of the index. Use town and category hubs as the main directory landing pages at launch.
- Include only canonical, public, indexable URLs in the sitemap. Do not include admin pages, previews, drafts, or archived listings.
- Centralise metadata, canonical links, social previews, and indexing controls in a shared SEO component.
- Use applicable `LocalBusiness` structured data that matches visible facts. Do not invent addresses, hours, ratings, or reviews. Do not expose home addresses or private contact information by default.
- Use `en-NZ`, preserve te reo Māori macrons in display text, and keep public slugs stable.
- Treat `llms.txt` and AI-specific markup as non-goals for launch. Prioritise accurate local facts and useful, crawlable pages.

## 12. Repository layout

    king-country-directory/
    ├── PROJECT-SCOPE.md
    ├── README.md
    ├── astro.config.mjs
    ├── wrangler.jsonc
    ├── package.json
    ├── tsconfig.json
    ├── migrations/
    ├── seeds/
    │   ├── taxonomy.sql
    │   ├── site-pages.sql
    │   └── demo-listings.sql
    ├── public/
    │   └── templates/
    │       ├── listing-import.csv
    │       └── listing-import.json
    ├── src/
    │   ├── middleware.ts
    │   ├── pages/                        # Public, admin, and API routes above
    │   ├── layouts/
    │   │   ├── PublicLayout.astro
    │   │   └── AdminLayout.astro
    │   ├── components/
    │   │   ├── shared/                   # SEO, breadcrumbs, pagination
    │   │   ├── directory/                # Filters, town/category links, cards, forms
    │   │   └── admin/                    # Listing editor, site page editor, import UI
    │   ├── lib/
    │   │   ├── validation/
    │   │   └── server/
    │   │       ├── auth/
    │   │       ├── db/
    │   │       ├── repositories/         # Listings, taxonomy, site pages, workflow data
    │   │       ├── imports/              # CSV/JSON parsing, preview, apply
    │   │       └── services/             # Publication, enquiries, email
    │   └── styles/
    └── tests/
        ├── fixtures/imports/
        └── integration/

Use the current repository conventions if working in an existing codebase. This is a target layout, not a requirement to create empty folders. Keep real uploads out of Git and `public/`; only templates and fictional test fixtures belong in the repository.

## 13. Security, privacy, and operations

- Validate at server boundaries. Use prepared SQL, safe output rendering, secure sessions, and protection against cross-site request forgery for authenticated writes.
- Rate-limit sign-in, forms, and other abuse-prone routes. Keep private recipients, credentials, personal data, and raw provider payloads out of public responses and routine logs.
- Review the NZ privacy notice, collection disclosures, retention periods, provider storage, and access/correction process before launch.
- Test email delivery and bounce handling in staging. Document deployment, migrations, backup and recovery, and rollback.
- Test keyboard navigation, form labels, validation errors, focus handling, and mobile layouts.
- If tracking analytics, distinguish click-to-call, form submission, provider acceptance, and confirmed delivery. None are completed jobs.

## 14. Build order

1. **Public discovery:** Configure Astro, Cloudflare, and local D1. Add core migrations and a fictional builder based in Te Kūiti that serves Piopio. Build `/businesses/` and the canonical profile. Prove the service-area match.
2. **Admin and listing imports:** Add admin authentication, the shared listing editor, and the CSV/JSON pipeline. Prove sign in → preview file → create draft → publish → find by town served.
3. **Site page publishing:** Add the D1 schema, site page editor, protected preview, public slug route, and footer controls. Prove create About → preview → publish → add to footer → edit without redeploying. Seed Contact and Privacy.
4. **Enquiries and corrections:** Add both profile forms, email delivery, and the correction queue. Test success and failure paths in staging.
5. **Homepage and launch checks:** Assemble the LocalFinds-inspired homepage, town/category hubs, sitemap, and custom 404. Verify accessibility, public data boundaries, indexing rules, and recovery procedures.

## 15. Phase 1 acceptance criteria

- The homepage leads with town and category discovery; users can browse and filter without a client framework.
- A published builder based in Te Kūiti and explicitly assigned Piopio appears in Piopio results, shows the correct base town, and has only one public profile.
- Visitors can browse, paginate, contact eligible businesses, and report inaccuracies without signing in.
- Equivalent CSV and JSON fixtures produce equivalent data. Dry runs never change listings. Reimports do not create duplicates. Changes to live listings require explicit approval.
- An admin can create, preview, publish, edit, and unpublish a site page without redeploying. Footer placement is opt-in. Reserved slugs cannot be claimed.
- About, Contact, and Privacy resolve at their expected URLs. Site Contact is for the directory operator and is separate from listing enquiries.
- Unauthorised requests cannot access admin data, previews, imports, or protected write handlers. Unpublished records and private recipients never leak into public output.
- A staged enquiry reaches the approved inbox. Missing recipients, rejected submissions, and delivery failures produce testable outcomes without false delivery confirmations.
- Type checks, tests, and the production build pass. Setup, seed, migration, and deployment instructions are documented.

## 16. Later-phase requirements

- **Owner accounts:** A user can manage multiple businesses, and a business can have multiple authorised users. Admins review claims. Every business-scoped action checks membership on the server. Sensitive edits, including recipient changes, require review.
- **Payments:** Keep basic listings free. Sell clearly labelled placements or enhanced profiles, not verification. Use hosted checkout. Decide NZD pricing, tax treatment, refund rules, and subscription terms before taking payments. Verify signed webhooks and process them idempotently; never grant benefits from the checkout success page alone.
- **Public feedback:** Decide between discussion comments and customer reviews before building either. Define moderation, reporting, right of reply, and dispute handling. Keep private corrections regardless of whether public feedback launches.

## 17. Instructions for an AI coding assistant

- Treat this scope as product intent. Treat the current repository and installed versions as implementation truth.
- Inspect `package.json`, Astro and Cloudflare configuration, existing migrations, and relevant routes before changing code. Do not guess runtime binding syntax.
- Implement only the requested feature or slice. Flag decisions that change public URLs, data integrity, privacy, permissions, or billing before implementing them.
- Use exact repository-relative paths. Keep `.astro` frontmatter separate from markup. Put reusable data access and workflows in typed server modules.
- Prefer native HTML and minimal client JavaScript. Do not add a framework just to render cards, forms, or the import preview table.
- Provide complete new files or focused patches as requested. Include migrations, environment variables, setup commands, and verification steps when applicable. Label anything not run.
- Use fictional fixtures and placeholders for credentials. Do not run production migrations, send real enquiries, or enable live billing without explicit authorisation.
- Ask before choosing the auth provider, production email setup, personal-data retention policy, or live payment configuration. For smaller reversible decisions, state the assumption and proceed.

## 18. Decisions to confirm before launch

- Initial towns, categories, listing sources, and how public contact details will be verified.
- Auth provider, transactional email provider, sending domain, and who handles abuse and failed delivery.
- Directory operator contact address and whether `/contact/` needs a form or only an email link.
- Initial copy for About, Contact, and Privacy, and which pages should appear in the footer.
- Import file limits, retention periods, correction/removal process, and incident contact.
