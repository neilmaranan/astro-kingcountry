export type Term = {
  slug: string;
  name: string;
};

export type CategoryNode = Term & {
  subcategories: Term[];
};

export type CategoryPath = {
  main: Term;
  sub: Term | null;
};

export async function listTowns(db: D1Database): Promise<Term[]> {
  const { results } = await db
    .prepare(
      `SELECT slug, name FROM towns
      WHERE status = 'published'
      ORDER BY name COLLATE NOCASE, id`,
    )
    .all<Term>();
  return results;
}

export async function listCategories(db: D1Database): Promise<CategoryNode[]> {
  const { results } = await db
    .prepare(
      `SELECT id, slug, name, parent_id FROM categories
      WHERE status = 'published'
      ORDER BY name COLLATE NOCASE, id`,
    )
    .all<{ id: number; slug: string; name: string; parent_id: number | null }>();

  const subcategoriesByParent = new Map<number, Term[]>();
  for (const row of results) {
    if (row.parent_id === null) continue;
    const list = subcategoriesByParent.get(row.parent_id) ?? [];
    list.push({ slug: row.slug, name: row.name });
    subcategoriesByParent.set(row.parent_id, list);
  }

  return results
    .filter((row) => row.parent_id === null)
    .map((row) => ({
      slug: row.slug,
      name: row.name,
      subcategories: subcategoriesByParent.get(row.id) ?? [],
    }));
}

export async function getCategoryPath(db: D1Database, slug: string): Promise<CategoryPath | null> {
  const row = await db
    .prepare(
      `SELECT c.slug, c.name, c.parent_id,
        p.slug AS parent_slug, p.name AS parent_name
      FROM categories c
      LEFT JOIN categories p ON p.id = c.parent_id AND p.status = 'published'
      WHERE c.slug = ?1 AND c.status = 'published'`,
    )
    .bind(slug)
    .first<{
      slug: string;
      name: string;
      parent_id: number | null;
      parent_slug: string | null;
      parent_name: string | null;
    }>();

  if (!row) return null;
  if (row.parent_id !== null) {
    if (!row.parent_slug || !row.parent_name) return null;
    return {
      main: { slug: row.parent_slug, name: row.parent_name },
      sub: { slug: row.slug, name: row.name },
    };
  }
  return { main: { slug: row.slug, name: row.name }, sub: null };
}
