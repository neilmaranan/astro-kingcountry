import { describe, expect, it } from 'vitest';
import { parseListingFilters } from '../../src/lib/validation/filters';

describe('parseListingFilters', () => {
  it('returns defaults for an empty URL', () => {
    expect(parseListingFilters(new URL('https://example.test/'))).toEqual({
      town: null,
      category: null,
      q: null,
      page: 1,
      invalid: false,
    });
  });

  it('trims values and flags invalid slugs', () => {
    const filters = parseListingFilters(
      new URL('https://example.test/?town=te-kuiti&category=Bad%20Slug&q=%20builders%20'),
    );
    expect(filters).toEqual({
      town: 'te-kuiti',
      category: null,
      q: 'builders',
      page: 1,
      invalid: true,
    });
  });

  it('leaves empty slug params valid', () => {
    const filters = parseListingFilters(new URL('https://example.test/?town=&category='));
    expect(filters.town).toBeNull();
    expect(filters.category).toBeNull();
    expect(filters.invalid).toBe(false);
  });

  it('parses page and truncates q to 100 characters', () => {
    const filters = parseListingFilters(
      new URL(`https://example.test/?page=3.9&q=${'a'.repeat(150)}`),
    );
    expect(filters.page).toBe(3);
    expect(filters.q).toBe('a'.repeat(100));
  });

  it('clamps invalid pages to 1', () => {
    expect(parseListingFilters(new URL('https://example.test/?page=-2')).page).toBe(1);
    expect(parseListingFilters(new URL('https://example.test/?page=abc')).page).toBe(1);
  });
});
