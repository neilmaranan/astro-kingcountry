import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { getListingBySlug, listListings } from '../../src/lib/server/repositories/listings';

const db = env.DB;
const slugs = (items: { slug: string }[]) => items.map((item) => item.slug);

describe('service-area coverage', () => {
  it('returns an example builder serving Piopio with base town metadata', async () => {
    const result = await listListings(db, { town: 'piopio', category: null, q: null, page: 1 });

    expect(slugs(result.items)).toEqual(['example-builders']);
    expect(result.items[0].base_town_name).toBe('Te Kūiti');
    expect([...result.items[0].served_town_names].sort()).toEqual(['Piopio', 'Te Kūiti']);
  });

  it('excludes example-builders from a town it does not serve', async () => {
    const result = await listListings(db, { town: 'taumarunui', category: null, q: null, page: 1 });

    expect(slugs(result.items)).not.toContain('example-builders');
  });

  it('does not treat base town as coverage', async () => {
    const result = await listListings(db, { town: 'te-kuiti', category: null, q: null, page: 1 });

    expect(slugs(result.items)).toEqual(['example-builders']);
    expect(slugs(result.items)).not.toContain('base-town-only-builders');
  });

  it('excludes draft businesses from category listings', async () => {
    const result = await listListings(db, { town: null, category: 'builders', q: null, page: 1 });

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
    const result = await listListings(db, { town: 'unknown-slug', category: null, q: null, page: 1 });

    expect(result).toEqual({ items: [], total: 0, page: 1, pageCount: 0 });
  });

  it('matches names with q, including macrons', async () => {
    const byName = await listListings(db, { town: null, category: null, q: 'example', page: 1 });
    expect(slugs(byName.items)).toContain('example-builders');

    const byMacron = await listListings(db, { town: null, category: null, q: 'Kūiti', page: 1 });
    expect(slugs(byMacron.items)).toContain('kuiti-electrical');
  });
});
