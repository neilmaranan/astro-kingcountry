export type ListingFilters = {
  town: string | null;
  category: string | null;
  q: string | null;
  page: number;
  invalid: boolean;
};

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function slugParam(url: URL, key: string): { value: string | null; invalid: boolean } {
  const raw = url.searchParams.get(key)?.trim() ?? '';
  if (raw === '') return { value: null, invalid: false };
  return SLUG_PATTERN.test(raw)
    ? { value: raw, invalid: false }
    : { value: null, invalid: true };
}

export function parseListingFilters(url: URL): ListingFilters {
  const qText = url.searchParams.get('q')?.trim() ?? '';
  const q = qText.length > 0 ? qText.slice(0, 100) : null;
  const rawPage = Number(url.searchParams.get('page'));
  const page = Math.max(1, Math.trunc(rawPage) || 1);

  const town = slugParam(url, 'town');
  const category = slugParam(url, 'category');

  return {
    town: town.value,
    category: category.value,
    q,
    page,
    invalid: town.invalid || category.invalid,
  };
}
