import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { getListingBySlug, listListings, listRelatedListings } from '../../src/lib/server/repositories/listings';
import { getCategoryPath, listCategories } from '../../src/lib/server/repositories/taxonomy';
import { parseListingFilters } from '../../src/lib/validation/filters';
import piopioSql from '../../seeds/piopio-drafts.sql?raw';
import piopioPublishSql from '../../seeds/piopio-publish.sql?raw';
import taumarunuiSql from '../../seeds/taumarunui-drafts.sql?raw';
import taumarunuiPublishSql from '../../seeds/taumarunui-publish.sql?raw';
import teKuitiSql from '../../seeds/te-kuiti-drafts.sql?raw';
import teKuitiPublishSql from '../../seeds/te-kuiti-publish.sql?raw';
import otorohangaSql from '../../seeds/otorohanga-drafts.sql?raw';
import otorohangaPublishSql from '../../seeds/otorohanga-publish.sql?raw';

const db = env.DB;
const slugs = (items: { slug: string }[]) => items.map((item) => item.slug);

describe('service-area coverage', () => {
  it('returns an example builder serving Piopio with base town metadata', async () => {
    const result = await listListings(db, { town: 'piopio', category: null, q: null, page: 1, invalid: false });

    expect(slugs(result.items)).toEqual(['example-builders']);
    expect(result.items[0].base_town_name).toBe('Te Kūiti');
    expect([...result.items[0].served_town_names].sort()).toEqual(['Piopio', 'Te Kūiti']);
  });

  it('excludes example-builders from a town it does not serve', async () => {
    const result = await listListings(db, { town: 'taumarunui', category: null, q: null, page: 1, invalid: false });

    expect(slugs(result.items)).not.toContain('example-builders');
  });

  it('does not treat base town as coverage', async () => {
    const result = await listListings(db, { town: 'te-kuiti', category: null, q: null, page: 1, invalid: false });

    expect(slugs(result.items)).toEqual(['example-builders']);
    expect(slugs(result.items)).not.toContain('base-town-only-builders');
  });

  it('excludes draft businesses from category listings', async () => {
    const result = await listListings(db, { town: null, category: 'builders-construction', q: null, page: 1, invalid: false });

    expect(slugs(result.items)).not.toContain('draft-builders');
  });

  it('returns a published profile by slug and null otherwise', async () => {
    const profile = await getListingBySlug(db, 'example-builders');
    expect(profile?.slug).toBe('example-builders');
    expect(profile?.categories).toEqual([
      { slug: 'builders-construction', name: 'Builders & Construction', parent: null },
      {
        slug: 'house-builders',
        name: 'House Builders',
        parent: { slug: 'builders-construction', name: 'Builders & Construction' },
      },
    ]);
    expect(profile?.description).toContain('fictional building crew');
    expect(profile?.services).toEqual(['House building', 'Renovations', 'Roofing']);
    expect(profile?.street_address).toBeNull();
    expect(profile?.opening_hours).toBeNull();
    expect(profile?.latitude).toBeNull();
    expect(profile?.facebook_url).toBeNull();
    expect(profile?.served_towns).toEqual([
      { slug: 'piopio', name: 'Piopio' },
      { slug: 'te-kuiti', name: 'Te Kūiti' },
    ]);

    expect(await getListingBySlug(db, 'draft-builders')).toBeNull();
    expect(await getListingBySlug(db, 'missing')).toBeNull();
  });

  it('returns an empty page for an unknown town slug', async () => {
    const result = await listListings(db, { town: 'unknown-slug', category: null, q: null, page: 1, invalid: false });

    expect(result).toEqual({ items: [], total: 0, page: 1, pageCount: 0 });
  });

  it('matches names with q, including macrons', async () => {
    const byName = await listListings(db, { town: null, category: null, q: 'example', page: 1, invalid: false });
    expect(slugs(byName.items)).toContain('example-builders');

    const byMacron = await listListings(db, { town: null, category: null, q: 'Kūiti', page: 1, invalid: false });
    expect(slugs(byMacron.items)).toContain('kuiti-electrical');
  });

  it('hides draft base town names in public listing queries', async () => {
    await db.batch([
      db.prepare("INSERT INTO towns (id, slug, name, status) VALUES (1000, 'hidden-town', 'Hidden Town', 'draft')"),
      db.prepare(
        "INSERT INTO businesses (id, slug, name, short_description, base_town_id, status) VALUES (1000, 'hidden-base-business', 'Hidden Base Business', NULL, 1000, 'published')",
      ),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (1000, 1)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (1000, 3)'),
    ]);
    try {
      const result = await listListings(db, { town: 'piopio', category: null, q: null, page: 1, invalid: false });
      const listed = result.items.find((item) => item.slug === 'hidden-base-business');
      expect(listed?.base_town_name).toBeNull();

      const profile = await getListingBySlug(db, 'hidden-base-business');
      expect(profile?.base_town_name).toBeNull();
    } finally {
      await db.batch([
        db.prepare('DELETE FROM business_service_areas WHERE business_id = 1000'),
        db.prepare('DELETE FROM business_categories WHERE business_id = 1000'),
        db.prepare('DELETE FROM businesses WHERE id = 1000'),
        db.prepare('DELETE FROM towns WHERE id = 1000'),
      ]);
    }
  });

  it('clamps invalid and out-of-range page numbers', async () => {
    expect(parseListingFilters(new URL('https://x/businesses/?page=0')).page).toBe(1);
    expect(parseListingFilters(new URL('https://x/businesses/?page=abc')).page).toBe(1);

    const first = await listListings(db, { town: 'piopio', category: 'builders-construction', q: null, page: 1, invalid: false });
    const beyond = await listListings(db, { town: 'piopio', category: 'builders-construction', q: null, page: 99, invalid: false });
    expect(first.items.length).toBe(1);
    expect(beyond.page).toBe(1);
    expect(slugs(beyond.items)).toEqual(slugs(first.items));
  });

  it('rejects malformed town slugs and truncates long queries', () => {
    const malformed = parseListingFilters(new URL('https://x/businesses/?town=Bad Slug!'));
    expect(malformed.town).toBeNull();
    expect(malformed.invalid).toBe(true);
    expect(parseListingFilters(new URL('https://x/businesses/?q=' + 'a'.repeat(200))).q?.length).toBe(100);
  });

  it('returns an empty page for a malformed town filter', async () => {
    const filters = parseListingFilters(new URL('https://x/businesses/?town=Bad Slug!'));
    const result = await listListings(db, filters);

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('treats LIKE wildcard characters in q literally', async () => {
    const result = await listListings(db, { town: null, category: null, q: '%', page: 1, invalid: false });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('excludes draft and archived listings from empty-filter results', async () => {
    await db.batch([
      db.prepare(
        "INSERT INTO businesses (id, slug, name, short_description, base_town_id, status) VALUES (1001, 'archived-builders', 'Archived Builders', NULL, 1, 'archived')",
      ),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (1001, 1)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (1001, 3)'),
    ]);
    try {
      const result = await listListings(db, { town: null, category: null, q: null, page: 1, invalid: false });
      const found = slugs(result.items);
      expect(found).not.toContain('draft-builders');
      expect(found).not.toContain('archived-builders');
    } finally {
      await db.batch([
        db.prepare('DELETE FROM business_service_areas WHERE business_id = 1001'),
        db.prepare('DELETE FROM business_categories WHERE business_id = 1001'),
        db.prepare('DELETE FROM businesses WHERE id = 1001'),
      ]);
    }
  });

  it('returns nested published categories and resolves category paths', async () => {
    const categories = await listCategories(db);
    expect(categories).toHaveLength(15);
    expect(categories.map((category) => category.slug)).not.toContain('house-builders');

    const builders = categories.find((category) => category.slug === 'builders-construction');
    expect(builders?.subcategories.map((sub) => sub.slug)).toContain('house-builders');
    expect(builders?.subcategories).toHaveLength(9);

    expect(await getCategoryPath(db, 'house-builders')).toEqual({
      main: { slug: 'builders-construction', name: 'Builders & Construction' },
      sub: { slug: 'house-builders', name: 'House Builders' },
    });
    expect(await getCategoryPath(db, 'builders-construction')).toEqual({
      main: { slug: 'builders-construction', name: 'Builders & Construction' },
      sub: null,
    });
    expect(await getCategoryPath(db, 'missing')).toBeNull();
  });

  it('matches main category filters across subcategories and subcategory filters exactly', async () => {
    const main = await listListings(db, { town: null, category: 'builders-construction', q: null, page: 1, invalid: false });
    expect(slugs(main.items)).toEqual(
      expect.arrayContaining(['example-builders', 'base-town-only-builders']),
    );

    const sub = await listListings(db, { town: null, category: 'house-builders', q: null, page: 1, invalid: false });
    expect(slugs(sub.items)).toEqual(['example-builders']);
  });

  it('hides draft subcategories from filters, listings, and paths', async () => {
    await db.batch([
      db.prepare(
        "INSERT INTO categories (id, slug, name, parent_id, status) VALUES (950, 'draft-roofers', 'Draft Roofers', (SELECT id FROM categories WHERE slug = 'builders-construction'), 'draft')",
      ),
      db.prepare(
        "INSERT INTO businesses (id, slug, name, status) VALUES (2100, 'draft-sub-business', 'Draft Sub Business', 'published')",
      ),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2100, 950)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2100, 3)'),
    ]);
    try {
      const byDraft = await listListings(db, { town: null, category: 'draft-roofers', q: null, page: 1, invalid: false });
      expect(byDraft.items).toEqual([]);

      const byMain = await listListings(db, { town: null, category: 'builders-construction', q: null, page: 1, invalid: false });
      expect(slugs(byMain.items)).not.toContain('draft-sub-business');

      expect(await getCategoryPath(db, 'draft-roofers')).toBeNull();
      const categories = await listCategories(db);
      const subSlugs = categories.flatMap((category) => category.subcategories.map((sub) => sub.slug));
      expect(subSlugs).not.toContain('draft-roofers');
    } finally {
      await db.batch([
        db.prepare('DELETE FROM business_service_areas WHERE business_id = 2100'),
        db.prepare('DELETE FROM business_categories WHERE business_id = 2100'),
        db.prepare('DELETE FROM businesses WHERE id = 2100'),
        db.prepare('DELETE FROM categories WHERE id = 950'),
      ]);
    }
  });

  it('ranks exact category ahead of same main category, then shared town', async () => {
    await db.batch([
      db.prepare("INSERT INTO categories (id, slug, name, status) VALUES (902, 'test-main', 'Test Main', 'published')"),
      db.prepare("INSERT INTO categories (id, slug, name, parent_id, status) VALUES (903, 'test-sub-a', 'Test Sub A', 902, 'published')"),
      db.prepare("INSERT INTO categories (id, slug, name, parent_id, status) VALUES (904, 'test-sub-b', 'Test Sub B', 902, 'published')"),
      db.prepare("INSERT INTO categories (id, slug, name, status) VALUES (905, 'test-other-main', 'Test Other Main', 'published')"),
      db.prepare("INSERT INTO towns (id, slug, name, status) VALUES (801, 'test-town', 'Test Town', 'published')"),
      db.prepare(
        `INSERT INTO businesses (id, slug, name, status) VALUES
          (2101, 'rank-current', 'Rank Current', 'published'),
          (2102, 'aaa-sibling', 'Aaa Sibling', 'published'),
          (2103, 'aab-town', 'Aab Town', 'published'),
          (2104, 'zzz-exact', 'Zzz Exact', 'published')`,
      ),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2101, 903)'),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2102, 904)'),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2103, 905)'),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2104, 903)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2101, 801)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2102, 4)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2103, 801)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2104, 4)'),
    ]);
    try {
      const related = await listRelatedListings(db, 2101, 3);
      expect(slugs(related)).toEqual(['zzz-exact', 'aaa-sibling', 'aab-town']);
    } finally {
      await db.batch([
        db.prepare('DELETE FROM business_service_areas WHERE business_id BETWEEN 2101 AND 2104'),
        db.prepare('DELETE FROM business_categories WHERE business_id BETWEEN 2101 AND 2104'),
        db.prepare('DELETE FROM businesses WHERE id BETWEEN 2101 AND 2104'),
        db.prepare('DELETE FROM categories WHERE id IN (902, 903, 904, 905)'),
        db.prepare('DELETE FROM towns WHERE id = 801'),
      ]);
    }
  });

  it('enforces listing placement scopes', async () => {
    await db
      .prepare(
        "INSERT INTO listing_placements (business_id, placement, status) VALUES (1, 'featured', 'active')",
      )
      .run();
    await db
      .prepare(
        "INSERT INTO listing_placements (business_id, placement, category_id, status) VALUES (1, 'sponsored', (SELECT id FROM categories WHERE slug = 'house-builders'), 'active')",
      )
      .run();
    await expect(
      db
        .prepare(
          "INSERT INTO listing_placements (business_id, placement, status) VALUES (1, 'sponsored', 'active')",
        )
        .run(),
    ).rejects.toThrow();

    await db.prepare('DELETE FROM listing_placements WHERE business_id = 1').run();
  });

  it('imports Piopio scrape rows as idempotent drafts with provenance and hides them publicly', async () => {
    const statements = piopioSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .map((line) => line.trim());
    const runImport = () => db.batch(statements.map((statement) => db.prepare(statement)));

    await runImport();
    await runImport();

    const counts = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses WHERE slug IN ('fat-pigeon-cafe', 'tlc-charging-station', 'tlc-charging-station-2')) AS named,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-piopio' AND b.status = 'draft') AS drafts,
          (SELECT COUNT(*) FROM listing_sources WHERE source = 'google-maps-piopio') AS sources,
          (SELECT COUNT(*) FROM business_service_areas sa JOIN businesses b ON b.id = sa.business_id JOIN towns t ON t.id = sa.town_id WHERE t.slug = 'piopio' AND b.status = 'draft' AND b.id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-piopio')) AS served`,
      )
      .first<{ named: number; drafts: number; sources: number; served: number }>();
    expect(counts).toEqual({ named: 3, drafts: 38, sources: 38, served: 38 });

    const detail = await db
      .prepare("SELECT street_address, opening_hours, facebook_url, latitude, website FROM businesses WHERE slug = 'dc-auto-repairs'")
      .first<{ street_address: string | null; opening_hours: string | null; facebook_url: string | null; latitude: number | null; website: string | null }>();
    expect(detail?.street_address).toContain('11 Huia Street');
    expect(detail?.opening_hours).toContain('Thursday: 8 AM–5 PM');
    expect(detail?.facebook_url).toContain('facebook.com');
    expect(detail?.website).toBeNull();
    expect(detail?.latitude).toBeCloseTo(-38.4677638);

    const listed = await listListings(db, { town: 'piopio', category: null, q: null, page: 1, invalid: false });
    expect(slugs(listed.items)).not.toContain('fat-pigeon-cafe');
    expect(await getListingBySlug(db, 'fat-pigeon-cafe')).toBeNull();

    const publishSql = piopioPublishSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .join('\n');
    await db.prepare(publishSql).run();
    const published = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-piopio' AND b.status = 'published') AS live,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-piopio' AND b.status = 'draft') AS drafts`,
      )
      .first<{ live: number; drafts: number }>();
    expect(published).toEqual({ live: 37, drafts: 1 });

    const publicPiopio = await listListings(db, { town: 'piopio', category: null, q: 'fat pigeon', page: 1, invalid: false });
    expect(slugs(publicPiopio.items)).toEqual(['fat-pigeon-cafe']);
    expect((await getListingBySlug(db, 'fat-pigeon-cafe'))?.street_address).toContain('41 Moa Street');
    expect(await getListingBySlug(db, 'farm-source-piopio')).toBeNull();

    await db
      .prepare("UPDATE businesses SET status = 'draft' WHERE id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-piopio')")
      .run();
  });

  it('imports Te Kūiti scrape rows as idempotent drafts and publishes reviewed rows', async () => {
    const statements = teKuitiSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .map((line) => line.trim());
    for (let index = 0; index < statements.length; index += 100) {
      await db.batch(statements.slice(index, index + 100).map((statement) => db.prepare(statement)));
    }
    for (let index = 0; index < statements.length; index += 100) {
      await db.batch(statements.slice(index, index + 100).map((statement) => db.prepare(statement)));
    }

    const counts = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-te-kuiti') AS total,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-te-kuiti' AND b.status = 'draft') AS drafts,
          (SELECT COUNT(*) FROM listing_sources WHERE source = 'google-maps-te-kuiti') AS sources,
          (SELECT COUNT(*) FROM business_service_areas sa JOIN businesses b ON b.id = sa.business_id JOIN towns t ON t.id = sa.town_id WHERE t.slug = 'te-kuiti' AND b.id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-te-kuiti')) AS served`,
      )
      .first<{ total: number; drafts: number; sources: number; served: number }>();
    expect(counts).toEqual({ total: 113, drafts: 113, sources: 113, served: 113 });

    const publishSql = teKuitiPublishSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .join('\n');
    await db.prepare(publishSql).run();

    const published = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-te-kuiti' AND b.status = 'published') AS live,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-te-kuiti' AND b.status = 'draft') AS drafts`,
      )
      .first<{ live: number; drafts: number }>();
    expect(published).toEqual({ live: 113, drafts: 0 });

    const publicKuiti = await listListings(db, { town: 'te-kuiti', category: null, q: 'Muster', page: 1, invalid: false });
    expect(slugs(publicKuiti.items)).toEqual(['the-muster-bar-te-kuiti']);
    expect(await getListingBySlug(db, 'the-muster-bar-te-kuiti')).not.toBeNull();

    await db
      .prepare("UPDATE businesses SET status = 'draft' WHERE id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-te-kuiti')")
      .run();
  });

  it('imports Ōtorohanga scrape rows as idempotent drafts and publishes reviewed rows', async () => {
    const statements = otorohangaSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .map((line) => line.trim());
    for (let index = 0; index < statements.length; index += 100) {
      await db.batch(statements.slice(index, index + 100).map((statement) => db.prepare(statement)));
    }
    for (let index = 0; index < statements.length; index += 100) {
      await db.batch(statements.slice(index, index + 100).map((statement) => db.prepare(statement)));
    }

    const counts = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-otorohanga') AS total,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-otorohanga' AND b.status = 'draft') AS drafts,
          (SELECT COUNT(*) FROM listing_sources WHERE source = 'google-maps-otorohanga') AS sources,
          (SELECT COUNT(*) FROM business_service_areas sa JOIN businesses b ON b.id = sa.business_id JOIN towns t ON t.id = sa.town_id WHERE t.slug = 'otorohanga' AND b.id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-otorohanga')) AS served`,
      )
      .first<{ total: number; drafts: number; sources: number; served: number }>();
    expect(counts).toEqual({ total: 119, drafts: 119, sources: 119, served: 119 });

    const publishSql = otorohangaPublishSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .join('\n');
    await db.prepare(publishSql).run();

    const published = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-otorohanga' AND b.status = 'published') AS live,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-otorohanga' AND b.status = 'draft') AS drafts`,
      )
      .first<{ live: number; drafts: number }>();
    expect(published).toEqual({ live: 119, drafts: 0 });

    const publicOtorohanga = await listListings(db, { town: 'otorohanga', category: null, q: 'Otorohanga Club', page: 1, invalid: false });
    expect(slugs(publicOtorohanga.items)).toEqual(['otorohanga-club-inc']);
    expect(await getListingBySlug(db, 'otorohanga-club-inc')).not.toBeNull();

    await db
      .prepare("UPDATE businesses SET status = 'draft' WHERE id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-otorohanga')")
      .run();
  });

  it('imports Taumarunui scrape rows as idempotent drafts and publishes only reviewed rows', async () => {
    const statements = taumarunuiSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .map((line) => line.trim());
    for (let index = 0; index < statements.length; index += 100) {
      await db.batch(statements.slice(index, index + 100).map((statement) => db.prepare(statement)));
    }
    for (let index = 0; index < statements.length; index += 100) {
      await db.batch(statements.slice(index, index + 100).map((statement) => db.prepare(statement)));
    }

    const counts = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-taumarunui') AS total,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-taumarunui' AND b.status = 'draft') AS drafts,
          (SELECT COUNT(*) FROM listing_sources WHERE source = 'google-maps-taumarunui') AS sources,
          (SELECT COUNT(*) FROM business_service_areas sa JOIN businesses b ON b.id = sa.business_id JOIN towns t ON t.id = sa.town_id WHERE t.slug = 'taumarunui' AND b.id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-taumarunui')) AS served`,
      )
      .first<{ total: number; drafts: number; sources: number; served: number }>();
    expect(counts).toEqual({ total: 135, drafts: 135, sources: 135, served: 135 });

    const publishSql = taumarunuiPublishSql
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('--'))
      .join('\n');
    await db.prepare(publishSql).run();

    const published = await db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-taumarunui' AND b.status = 'published') AS live,
          (SELECT COUNT(*) FROM businesses b JOIN listing_sources s ON s.business_id = b.id WHERE s.source = 'google-maps-taumarunui' AND b.status = 'draft') AS drafts`,
      )
      .first<{ live: number; drafts: number }>();
    expect(published).toEqual({ live: 134, drafts: 1 });

    const hidden = await listListings(db, { town: 'taumarunui', category: null, q: 'Bartlett', page: 1, invalid: false });
    expect(hidden.items).toEqual([]);
    expect(await getListingBySlug(db, 'bartlett-welding-and-fabrication')).toBeNull();

    await db
      .prepare("UPDATE businesses SET status = 'draft' WHERE id IN (SELECT business_id FROM listing_sources WHERE source = 'google-maps-taumarunui')")
      .run();
  });

  it('stores import provenance and enforces one source record per source id', async () => {
    const run = await db
      .prepare("INSERT INTO import_runs (source, status, records_seen, records_created) VALUES ('google-maps', 'completed', 10, 3)")
      .run();
    expect(Number(run.meta.last_row_id)).toBeGreaterThan(0);

    await db
      .prepare(
        "INSERT INTO listing_sources (business_id, source, source_id, source_url) VALUES (1, 'google-maps', 'place-1', 'https://maps.example/place-1')",
      )
      .run();
    await expect(
      db
        .prepare(
          "INSERT INTO listing_sources (business_id, source, source_id) VALUES (1, 'google-maps', 'place-1')",
        )
        .run(),
    ).rejects.toThrow();

    await db.prepare("DELETE FROM listing_sources WHERE source = 'google-maps' AND source_id = 'place-1'").run();
    await db.prepare("DELETE FROM import_runs WHERE source = 'google-maps'").run();
  });

  it('lists related businesses by shared category first, then shared town, excluding current and drafts', async () => {
    await db.batch([
      db.prepare("INSERT INTO categories (id, slug, name, status) VALUES (900, 'test-related-a', 'Related A', 'published')"),
      db.prepare("INSERT INTO categories (id, slug, name, status) VALUES (901, 'test-related-b', 'Related B', 'published')"),
      db.prepare("INSERT INTO towns (id, slug, name, status) VALUES (800, 'test-related-town', 'Related Town', 'published')"),
      db.prepare(
        `INSERT INTO businesses (id, slug, name, status) VALUES
          (2001, 'related-current', 'Related Current', 'published'),
          (2002, 'related-same-cat', 'Related Same Cat', 'published'),
          (2003, 'related-town-alpha', 'Related Town Alpha', 'published'),
          (2004, 'related-town-beta', 'Related Town Beta', 'published'),
          (2005, 'related-draft', 'Related Draft', 'draft')`,
      ),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2001, 900)'),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2002, 900)'),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2003, 901)'),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2004, 901)'),
      db.prepare('INSERT INTO business_categories (business_id, category_id) VALUES (2005, 900)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2001, 800)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2002, 4)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2003, 800)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2004, 800)'),
      db.prepare('INSERT INTO business_service_areas (business_id, town_id) VALUES (2005, 800)'),
    ]);
    try {
      const related = await listRelatedListings(db, 2001, 3);
      expect(slugs(related)).toEqual(['related-same-cat', 'related-town-alpha', 'related-town-beta']);
      expect(slugs(await listRelatedListings(db, 2001, 2))).toEqual(['related-same-cat', 'related-town-alpha']);
      expect(await listRelatedListings(db, 999999, 3)).toEqual([]);
    } finally {
      await db.batch([
        db.prepare('DELETE FROM business_service_areas WHERE business_id BETWEEN 2001 AND 2005'),
        db.prepare('DELETE FROM business_categories WHERE business_id BETWEEN 2001 AND 2005'),
        db.prepare('DELETE FROM businesses WHERE id BETWEEN 2001 AND 2005'),
        db.prepare('DELETE FROM categories WHERE id IN (900, 901)'),
        db.prepare('DELETE FROM towns WHERE id = 800'),
      ]);
    }
  });
});
