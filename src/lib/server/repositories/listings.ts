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

export type TermRef = {
  slug: string;
  name: string;
};

export type BusinessCategoryRef = TermRef & {
  parent: TermRef | null;
};

export type BusinessProfile = Omit<ListingCard, 'served_town_names'> & {
  public_email: string | null;
  phone: string | null;
  website: string | null;
  street_address: string | null;
  opening_hours: string | null;
  latitude: number | null;
  longitude: number | null;
  facebook_url: string | null;
  instagram_url: string | null;
  last_checked_at: string | null;
  description: string | null;
  services: string[];
  served_towns: TermRef[];
  categories: BusinessCategoryRef[];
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
        LEFT JOIN categories p ON p.id = c.parent_id
        WHERE bc.business_id = b.id
          AND c.status = 'published'
          AND (
            c.slug = ?2
            OR (p.slug = ?2 AND p.status = 'published')
          )
      )
    )
    AND (?3 IS NULL OR b.name LIKE '%' || ?3 || '%' ESCAPE '\\')
`;

const CARD_SELECT = `
  SELECT b.id, b.slug, b.name, b.short_description,
    bt.name AS base_town_name,
    (
      SELECT group_concat(t2.name, char(31))
      FROM business_service_areas sa2
      JOIN towns t2 ON t2.id = sa2.town_id
      WHERE sa2.business_id = b.id AND t2.status = 'published'
    ) AS served_towns
  FROM businesses b
  LEFT JOIN towns bt ON bt.id = b.base_town_id AND bt.status = 'published'
`;

const SHARED_EXACT_CATEGORY = `
  EXISTS (
    SELECT 1 FROM business_categories bc
    JOIN categories c ON c.id = bc.category_id AND c.status = 'published'
    WHERE bc.business_id = b.id
      AND bc.category_id IN (
        SELECT bc1.category_id FROM business_categories bc1
        JOIN categories c1 ON c1.id = bc1.category_id AND c1.status = 'published'
        WHERE bc1.business_id = ?1
      )
  )
`;

const SHARED_MAIN_CATEGORY = `
  EXISTS (
    SELECT 1 FROM business_categories bc
    JOIN categories c ON c.id = bc.category_id AND c.status = 'published'
    JOIN categories p ON p.id = COALESCE(c.parent_id, c.id) AND p.status = 'published'
    WHERE bc.business_id = b.id
      AND p.id IN (
        SELECT COALESCE(c1.parent_id, c1.id)
        FROM business_categories bc1
        JOIN categories c1 ON c1.id = bc1.category_id AND c1.status = 'published'
        WHERE bc1.business_id = ?1
      )
  )
`;

const SHARED_TOWN = `
  EXISTS (
    SELECT 1 FROM business_service_areas sa
    JOIN towns t ON t.id = sa.town_id AND t.status = 'published'
    WHERE sa.business_id = b.id
      AND sa.town_id IN (
        SELECT sa1.town_id FROM business_service_areas sa1
        JOIN towns t1 ON t1.id = sa1.town_id AND t1.status = 'published'
        WHERE sa1.business_id = ?1
      )
  )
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

function splitServices(services: string | null): string[] {
  return (services ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function toCard(row: ItemRow): ListingCard {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    short_description: row.short_description,
    base_town_name: row.base_town_name,
    served_town_names: splitServed(row.served_towns),
  };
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
    .prepare(`${CARD_SELECT} ${PREDICATES} ORDER BY b.name COLLATE NOCASE, b.id LIMIT ?4 OFFSET ?5`)
    .bind(filters.town, filters.category, escapedQ, PAGE_SIZE, offset)
    .all<ItemRow>();

  return { items: results.map(toCard), total, page, pageCount };
}

export async function getListingBySlug(db: D1Database, slug: string): Promise<BusinessProfile | null> {
  const row = await db
    .prepare(
      `SELECT b.id, b.slug, b.name, b.short_description, b.description, b.services,
        bt.name AS base_town_name,
        b.public_email, b.phone, b.website, b.street_address, b.opening_hours,
        b.latitude, b.longitude, b.facebook_url, b.instagram_url, b.last_checked_at
      FROM businesses b
      LEFT JOIN towns bt ON bt.id = b.base_town_id AND bt.status = 'published'
      WHERE b.slug = ?1 AND b.status = 'published'`,
    )
    .bind(slug)
    .first<{
      id: number;
      slug: string;
      name: string;
      short_description: string | null;
      description: string | null;
      services: string | null;
      base_town_name: string | null;
      public_email: string | null;
      phone: string | null;
      website: string | null;
      street_address: string | null;
      opening_hours: string | null;
      latitude: number | null;
      longitude: number | null;
      facebook_url: string | null;
      instagram_url: string | null;
      last_checked_at: string | null;
    }>();

  if (!row) return null;

  const [servedResult, categoryResult] = await Promise.all([
    db
      .prepare(
        `SELECT t.slug, t.name
        FROM business_service_areas sa
        JOIN towns t ON t.id = sa.town_id
        WHERE sa.business_id = ?1 AND t.status = 'published'
        ORDER BY t.name COLLATE NOCASE, t.id`,
      )
      .bind(row.id)
      .all<TermRef>(),
    db
      .prepare(
        `SELECT c.slug, c.name,
          p.slug AS parent_slug, p.name AS parent_name
        FROM business_categories bc
        JOIN categories c ON c.id = bc.category_id
        LEFT JOIN categories p ON p.id = c.parent_id AND p.status = 'published'
        WHERE bc.business_id = ?1
          AND c.status = 'published'
          AND (c.parent_id IS NULL OR p.id IS NOT NULL)
        ORDER BY COALESCE(p.name, c.name) COLLATE NOCASE,
          CASE WHEN c.parent_id IS NULL THEN 0 ELSE 1 END,
          c.name COLLATE NOCASE, c.id`,
      )
      .bind(row.id)
      .all<{
        slug: string;
        name: string;
        parent_slug: string | null;
        parent_name: string | null;
      }>(),
  ]);

  const categories: BusinessCategoryRef[] = categoryResult.results.map((cat) => ({
    slug: cat.slug,
    name: cat.name,
    parent:
      cat.parent_slug && cat.parent_name
        ? { slug: cat.parent_slug, name: cat.parent_name }
        : null,
  }));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    short_description: row.short_description,
    description: row.description,
    services: splitServices(row.services),
    base_town_name: row.base_town_name,
    served_towns: servedResult.results,
    categories,
    public_email: row.public_email,
    phone: row.phone,
    website: row.website,
    street_address: row.street_address,
    opening_hours: row.opening_hours,
    latitude: row.latitude,
    longitude: row.longitude,
    facebook_url: row.facebook_url,
    instagram_url: row.instagram_url,
    last_checked_at: row.last_checked_at,
  };
}

export async function listRelatedListings(
  db: D1Database,
  businessId: number,
  limit = 3,
): Promise<ListingCard[]> {
  const { results } = await db
    .prepare(
      `${CARD_SELECT}
      WHERE b.status = 'published' AND b.id != ?1
        AND (
          ${SHARED_EXACT_CATEGORY}
          OR ${SHARED_MAIN_CATEGORY}
          OR ${SHARED_TOWN}
        )
      ORDER BY
        ${SHARED_EXACT_CATEGORY} DESC,
        ${SHARED_MAIN_CATEGORY} DESC,
        b.name COLLATE NOCASE, b.id
      LIMIT ?2`,
    )
    .bind(businessId, Math.max(1, Math.trunc(limit)))
    .all<ItemRow>();

  return results.map(toCard);
}
