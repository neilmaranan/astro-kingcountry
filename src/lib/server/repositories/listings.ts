import type { ListingFilters } from '../../validation/filters';

export const PAGE_SIZE = 20;

export type ListingCard = {
  id: number;
  slug: string;
  name: string;
  short_description: string | null;
  base_town_name: string | null;
  served_town_names: string[];
};

export type BusinessProfile = ListingCard & {
  public_email: string | null;
  phone: string | null;
  website: string | null;
  last_checked_at: string | null;
  category_names: string[];
};

export type ListingPage = {
  items: ListingCard[];
  total: number;
  page: number;
  pageCount: number;
};

const PREDICATES = `
  WHERE b.status = 'published'
    AND (
      ?1 IS NULL
      OR EXISTS (
        SELECT 1 FROM business_service_areas sa
        JOIN towns t ON t.id = sa.town_id
        WHERE sa.business_id = b.id AND t.slug = ?1 AND t.status = 'published'
      )
    )
    AND (
      ?2 IS NULL
      OR EXISTS (
        SELECT 1 FROM business_categories bc
        JOIN categories c ON c.id = bc.category_id
        WHERE bc.business_id = b.id AND c.slug = ?2 AND c.status = 'published'
      )
    )
    AND (?3 IS NULL OR b.name LIKE '%' || ?3 || '%' ESCAPE '\\')
`;

type ItemRow = {
  id: number;
  slug: string;
  name: string;
  short_description: string | null;
  base_town_name: string | null;
  served_towns: string | null;
};

const SEPARATOR = String.fromCharCode(31);

function sortNames(names: string[]): string[] {
  return names.sort((a, b) => a.localeCompare(b));
}

function splitServed(served: string | null): string[] {
  return sortNames((served ?? '').split(SEPARATOR).filter(Boolean));
}

export async function listListings(db: D1Database, filters: ListingFilters): Promise<ListingPage> {
  if (filters.invalid) {
    return { items: [], total: 0, page: 1, pageCount: 0 };
  }

  // shortcut: SQLite LIKE is ASCII case-insensitive only; upgrade to macron-aware search when needed.
  const escapedQ = filters.q?.replace(/[\\%_]/g, '\\$&') ?? null;

  const countRow = await db
    .prepare(`SELECT COUNT(*) AS total FROM businesses b ${PREDICATES}`)
    .bind(filters.town, filters.category, escapedQ)
    .first<{ total: number }>();
  const total = countRow?.total ?? 0;
  const pageCount = Math.ceil(total / PAGE_SIZE);
  const page = Math.max(1, Math.min(filters.page, Math.max(1, pageCount)));
  const offset = (page - 1) * PAGE_SIZE;

  const { results } = await db
    .prepare(
      `SELECT b.id, b.slug, b.name, b.short_description,
        bt.name AS base_town_name,
        (
          SELECT group_concat(t2.name, char(31))
          FROM business_service_areas sa2
          JOIN towns t2 ON t2.id = sa2.town_id
          WHERE sa2.business_id = b.id AND t2.status = 'published'
        ) AS served_towns
      FROM businesses b
      LEFT JOIN towns bt ON bt.id = b.base_town_id AND bt.status = 'published'
      ${PREDICATES}
      ORDER BY b.name COLLATE NOCASE, b.id
      LIMIT ?4 OFFSET ?5`,
    )
    .bind(filters.town, filters.category, escapedQ, PAGE_SIZE, offset)
    .all<ItemRow>();

  const items: ListingCard[] = results.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    short_description: row.short_description,
    base_town_name: row.base_town_name,
    served_town_names: splitServed(row.served_towns),
  }));

  return { items, total, page, pageCount };
}

export async function getListingBySlug(db: D1Database, slug: string): Promise<BusinessProfile | null> {
  const row = await db
    .prepare(
      `SELECT b.id, b.slug, b.name, b.short_description,
        bt.name AS base_town_name,
        b.public_email, b.phone, b.website, b.last_checked_at
      FROM businesses b
      LEFT JOIN towns bt ON bt.id = b.base_town_id AND bt.status = 'published'
      WHERE b.slug = ?1 AND b.status = 'published'`,
    )
    .bind(slug)
    .first<Omit<BusinessProfile, 'served_town_names' | 'category_names'> & { id: number }>();

  if (!row) return null;

  const [servedResult, categoryResult] = await Promise.all([
    db
      .prepare(
        `SELECT t.name
        FROM business_service_areas sa
        JOIN towns t ON t.id = sa.town_id
        WHERE sa.business_id = ?1 AND t.status = 'published'
        ORDER BY t.name COLLATE NOCASE, t.id`,
      )
      .bind(row.id)
      .all<{ name: string }>(),
    db
      .prepare(
        `SELECT c.name
        FROM business_categories bc
        JOIN categories c ON c.id = bc.category_id
        WHERE bc.business_id = ?1 AND c.status = 'published'
        ORDER BY c.name COLLATE NOCASE, c.id`,
      )
      .bind(row.id)
      .all<{ name: string }>(),
  ]);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    short_description: row.short_description,
    base_town_name: row.base_town_name,
    served_town_names: sortNames(servedResult.results.map((r) => r.name)),
    public_email: row.public_email,
    phone: row.phone,
    website: row.website,
    last_checked_at: row.last_checked_at,
    category_names: categoryResult.results.map((r) => r.name),
  };
}
