import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { getListingBySlug, listListings } from '../../src/lib/server/repositories/listings';
import { parseListingFilters } from '../../src/lib/validation/filters';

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
    const result = await listListings(db, { town: null, category: 'builders', q: null, page: 1, invalid: false });

    expect(slugs(result.items)).not.toContain('draft-builders');
  });

  it('returns a published profile by slug and null otherwise', async () => {
    const profile = await getListingBySlug(db, 'example-builders');
    expect(profile?.slug).toBe('example-builders');
    expect(profile?.category_names).toEqual(['Builders']);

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

    const first = await listListings(db, { town: 'piopio', category: 'builders', q: null, page: 1, invalid: false });
    const beyond = await listListings(db, { town: 'piopio', category: 'builders', q: null, page: 99, invalid: false });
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
});
