export type Term = {
  slug: string;
  name: string;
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

export async function listCategories(db: D1Database): Promise<Term[]> {
  const { results } = await db
    .prepare(
      `SELECT slug, name FROM categories
      WHERE status = 'published'
      ORDER BY name COLLATE NOCASE, id`,
    )
    .all<Term>();
  return results;
}
