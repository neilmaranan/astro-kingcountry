export type ListingFilters = {
  town: string | null;
  category: string | null;
  q: string | null;
  page: number;
};

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function slugParam(url: URL, key: string): string | null {
  const value = url.searchParams.get(key)?.trim() ?? '';
  return SLUG_PATTERN.test(value) ? value : null;
}

export function parseListingFilters(url: URL): ListingFilters {
  const qText = url.searchParams.get('q')?.trim() ?? '';
  const q = qText.length > 0 ? qText.slice(0, 100) : null;
  const rawPage = Number(url.searchParams.get('page'));
  const page = Math.max(1, Math.trunc(rawPage) || 1);

  return {
    town: slugParam(url, 'town'),
    category: slugParam(url, 'category'),
    q,
    page,
  };
}
