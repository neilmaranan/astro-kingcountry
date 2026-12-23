import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const input = JSON.parse(readFileSync(new URL('data/piopio-scrape.json', root), 'utf8'));
const taxonomySql = readFileSync(new URL('seeds/taxonomy.sql', root), 'utf8');
const categoryName = new Map(
  [...taxonomySql.matchAll(/\('([a-z0-9-]+)',\s*'([^']+)'/g)].map((match) => [match[1], match[2]]),
);

// Google Maps categories do not line up with our controlled taxonomy. Reviewers
// can correct these mappings in the generated CSV before publishing.
const BY_NAME = {
  'Hairy Feet Waitomo - Hobbit Film Location Tour': ['tourism-activities', 'guided-tours'],
  'Mangaotaki Walk': ['tourism-activities', null],
  'Piopio Berry Orchard': ['retail-shops', null],
  'Piopio Cosmopolitan Club': ['food-dining', 'pubs'],
  'Piopio Foodmart & Takeaways': ['food-dining', 'takeaways'],
  'The Ferrets Nest': ['builders-construction', 'architectural-design'],
  'The Village Bakery Cafe Piopio': ['food-dining', 'cafes'],
};

const BY_CATEGORY = {
  'Agricultural service': ['rural-farming', 'rural-supply-stores'],
  'Attraction': ['food-dining', 'pubs'],
  'Auto repair shop': ['automotive-mechanical', 'mechanics'],
  'Beauty salon': ['hair-beauty-fitness', 'skin-beauty-clinics'],
  'Cafe': ['food-dining', 'cafes'],
  'Caterer': ['food-dining', 'mobile-coffee-catering'],
  'Convenience store': ['retail-shops', 'dairies'],
  'Cookie shop': ['food-dining', 'bakeries'],
  'Craft store': ['retail-shops', 'gift-shops'],
  'Dairy farm equipment supplier': ['rural-farming', 'rural-supply-stores'],
  'Dentist': ['health-medical', 'dentists'],
  'Electric vehicle charging station': ['automotive-mechanical', null],
  'Farmstay': ['accommodation', 'farmstays'],
  'Freight forwarding service': ['transport-hire', 'general-freight'],
  'General store': ['food-dining', 'takeaways'],
  'Gift shop': ['retail-shops', 'gift-shops'],
  'Hair salon': ['hair-beauty-fitness', 'hair-salons'],
  'Hairdresser': ['hair-beauty-fitness', 'hair-salons'],
  'Home builder': ['builders-construction', 'house-builders'],
  'Hotel': ['accommodation', 'lodges'],
  'Interior designer': ['builders-construction', 'architectural-design'],
  'Log cabins': ['accommodation', 'lodges'],
  'Mechanic': ['automotive-mechanical', 'mechanics'],
  'Motel': ['accommodation', 'motels'],
  'Orchard': ['retail-shops', null],
  'Plumber': ['plumbing-gas-drainage', 'plumbers'],
  'Second hand store': ['retail-shops', 'clothing'],
  'Tire shop': ['automotive-mechanical', 'tyre-shops'],
  'Tourist attraction': ['tourism-activities', 'guided-tours'],
  'Transportation service': ['transport-hire', 'bulk-haulage'],
  'Veterinarian': ['rural-farming', 'farm-vets'],
  'Warehouse': ['rural-farming', 'rural-supply-stores'],
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sqlString(value) {
  if (value === null || value === undefined || value === '') return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

function sqlMultiline(value) {
  if (!value) return 'NULL';
  return String(value)
    .split(/\r?\n/)
    .map((line) => `'${line.replace(/'/g, "''")}'`)
    .join(' || char(10) || ');
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function formatHours(hours) {
  if (!hours) return '';
  return DAYS.filter((day) => hours[day]).map((day) => `${day}: ${hours[day]}`).join('\n');
}

function splitWebsite(website) {
  if (!website) return { website: null, facebook_url: null, instagram_url: null };
  let host = '';
  try {
    host = new URL(website).hostname.toLowerCase();
  } catch {
    return { website, facebook_url: null, instagram_url: null };
  }
  if (host.endsWith('facebook.com')) return { website: null, facebook_url: website, instagram_url: null };
  if (host.endsWith('instagram.com')) return { website: null, facebook_url: null, instagram_url: website };
  return { website, facebook_url: null, instagram_url: null };
}

function assertTaxonomySlug(slug) {
  if (slug && !taxonomySql.includes(`'${slug}'`)) {
    throw new Error(`Unknown taxonomy slug: ${slug}`);
  }
}

const usedSlugs = new Map();
const approvedAllExcept = input.review?.approved_all_except ?? null;
const rows = input.records.map((record) => {
  const mapping = BY_NAME[record.name] ?? BY_CATEGORY[record.category];
  if (!mapping) throw new Error(`No category mapping for ${record.name} (${record.category})`);
  const [mainSlug, subSlug] = mapping;
  assertTaxonomySlug(mainSlug);
  assertTaxonomySlug(subSlug);

  const baseSlug = slugify(record.name);
  const count = (usedSlugs.get(baseSlug) ?? 0) + 1;
  usedSlugs.set(baseSlug, count);
  const slug = count === 1 ? baseSlug : `${baseSlug}-${count}`;
  const approved = approvedAllExcept === null ? false : !approvedAllExcept.includes(slug);

  const links = splitWebsite(record.website);
  const hours = formatHours(record.hours);
  const sourceUrl = `https://www.google.com/maps/place/?q=place_id:${record.place_id}`;
  const missing = [];
  if (!record.phone) missing.push('phone');
  if (!record.website) missing.push('website');
  if (!record.hours) missing.push('hours');
  if (!record.address || !/\d/.test(record.address)) missing.push('street address');
  if (!subSlug) missing.push('subcategory');
  if (record.category === 'General store' || record.category === 'Interior designer') missing.push('category');

  const notes = [];
  if (record.closed) notes.push('Google lists this place as permanently closed');
  if (count > 1) notes.push('duplicate name; verify address before publishing');
  if (!record.website && record.phone) notes.push('no website found on Google Maps');

  const raw = {
    place_id: record.place_id,
    name: record.name,
    category: record.category,
    address: record.address,
    phone: record.phone || null,
    website: record.website || null,
    lat: record.lat,
    lon: record.lon,
    hours: record.hours,
    permanently_closed: record.closed,
    snapshot_id: input.snapshot_id,
  };

  return {
    ...record,
    slug,
    approved,
    mainSlug,
    subSlug,
    ...links,
    openingHours: hours,
    sourceUrl,
    raw,
    missing,
    notes,
  };
});

const source = 'google-maps-piopio';
const lines = [
  '-- Piopio pilot drafts generated by scripts/build-piopio-review.mjs.',
  '-- All rows are draft. Review data/piopio-review.md or data/piopio-review.csv before publishing.',
  `INSERT INTO import_runs (source, finished_at, status, records_seen, records_created, notes) VALUES (${sqlString(source)}, datetime('now'), 'completed', ${rows.length}, ${rows.length}, 'Draft Piopio import from Bright Data Google Maps snapshot ${input.snapshot_id}; review data/piopio-review.csv before publishing.');`,
];

for (const row of rows) {
  const email = null;
  lines.push(
    `INSERT INTO businesses (slug, name, base_town_id, street_address, opening_hours, latitude, longitude, public_email, phone, website, facebook_url, instagram_url, status, last_checked_at) VALUES (${[
      sqlString(row.slug),
      sqlString(row.name),
      "(SELECT id FROM towns WHERE slug = 'piopio')",
      sqlString(row.address),
      sqlMultiline(row.openingHours),
      row.lat,
      row.lon,
      sqlString(email),
      sqlString(row.phone),
      sqlString(row.website),
      sqlString(row.facebook_url),
      sqlString(row.instagram_url),
      "'draft'",
      sqlString(input.fetched_at),
    ].join(', ')}) ON CONFLICT(slug) DO NOTHING;`,
  );
  lines.push(
    `INSERT OR IGNORE INTO business_categories (business_id, category_id) VALUES ((SELECT id FROM businesses WHERE slug = ${sqlString(row.slug)}), (SELECT id FROM categories WHERE slug = ${sqlString(row.mainSlug)}));`,
  );
  if (row.subSlug) {
    lines.push(
      `INSERT OR IGNORE INTO business_categories (business_id, category_id) VALUES ((SELECT id FROM businesses WHERE slug = ${sqlString(row.slug)}), (SELECT id FROM categories WHERE slug = ${sqlString(row.subSlug)}));`,
    );
  }
  lines.push(
    `INSERT OR IGNORE INTO business_service_areas (business_id, town_id) VALUES ((SELECT id FROM businesses WHERE slug = ${sqlString(row.slug)}), (SELECT id FROM towns WHERE slug = ${sqlString(input.town)}));`,
  );
  lines.push(
    `INSERT OR IGNORE INTO listing_sources (business_id, source, source_id, source_url, fetched_at, raw_data) VALUES ((SELECT id FROM businesses WHERE slug = ${sqlString(row.slug)}), ${sqlString(source)}, ${sqlString(row.place_id)}, ${sqlString(row.sourceUrl)}, ${sqlString(input.fetched_at)}, ${sqlString(JSON.stringify(row.raw))});`,
  );
}

writeFileSync(new URL('seeds/piopio-drafts.sql', root), `${lines.join('\n')}\n`);

const approvedRows = rows.filter((row) => row.approved);
const publishLines = [
  '-- Publish reviewed Piopio pilot listings generated by scripts/build-piopio-review.mjs.',
  '-- Re-running keeps the excluded listings as draft and does not duplicate businesses.',
];
if (approvedRows.length > 0) {
  const slugs = approvedRows.map((row) => sqlString(row.slug)).join(', ');
  publishLines.push(
    `UPDATE businesses SET status = 'published', updated_at = datetime('now') WHERE status = 'draft' AND slug IN (${slugs}) AND id IN (SELECT business_id FROM listing_sources WHERE source = ${sqlString(source)});`,
  );
}
writeFileSync(new URL('seeds/piopio-publish.sql', root), `${publishLines.join('\n')}\n`);

const csvHeader = [
  'approved',
  'name',
  'slug',
  'google_category',
  'main_category',
  'main_slug',
  'subcategory',
  'sub_slug',
  'street_address',
  'phone',
  'email',
  'website',
  'opening_hours',
  'missing_fields',
  'permanently_closed',
  'source_url',
  'notes',
];
const csvRows = rows.map((row) => [
  row.approved ? 'yes' : 'no',
  row.name,
  row.slug,
  row.category,
  categoryName.get(row.mainSlug) ?? row.mainSlug,
  row.mainSlug,
  row.subSlug ? categoryName.get(row.subSlug) ?? row.subSlug : '',
  row.subSlug ?? '',
  row.address,
  row.phone,
  '',
  row.website ?? row.facebook_url ?? row.instagram_url ?? '',
  row.openingHours,
  row.missing.join('; '),
  row.closed ? 'yes' : 'no',
  row.sourceUrl,
  row.notes.join('; '),
]);
writeFileSync(
  new URL('data/piopio-review.csv', root),
  `${[csvHeader, ...csvRows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`,
);

const md = [
  '# Piopio draft review',
  '',
  `Source: Bright Data Google Maps snapshot \`${input.snapshot_id}\` (fetched ${input.fetched_at}).`,
  `Rows: ${rows.length} Piopio businesses imported by \`seeds/piopio-drafts.sql\`; ${approvedRows.length} approved for publish by \`seeds/piopio-publish.sql\`.`,
  `Published: ${approvedRows.map((row) => row.name).join(', ') || 'none'}.`,
  'Remaining rows stay `draft` until checked. Tick a box here or set `approved=yes` in `data/piopio-review.csv`.',
  '',
  `Skipped scraped records: ${input.skipped_records.map((item) => `${item.name} (${item.reason})`).join('; ')}`,
  '',
  '| Approve | Name | Categories (main › sub) | Address | Phone | Website | Missing / notes | Source |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map((row) => {
    const mainName = categoryName.get(row.mainSlug) ?? row.mainSlug;
    const categories = row.subSlug
      ? `${mainName} › ${categoryName.get(row.subSlug) ?? row.subSlug}`
      : mainName;
    const site = row.website ?? row.facebook_url ?? row.instagram_url ?? '';
    const notes = [...row.missing, ...row.notes].join('; ');
    const siteCell = site ? `[link](${site})` : '';
    return `| ${row.approved ? '[x]' : '[ ]'} | ${row.name} | ${categories} | ${row.address} | ${row.phone || ''} | ${siteCell} | ${notes} | [Maps](${row.sourceUrl}) |`;
  }),
  '',
  '## Publish checklist',
  '',
  '1. Confirm name, address, phone, website, hours, and category mapping.',
  '2. Add an email, short description, long description, and services only from a trusted source.',
  '3. Change `status` to `published` only for approved slugs.',
  '',
].join('\n');
writeFileSync(new URL('data/piopio-review.md', root), md);

console.log(`Wrote ${rows.length} Piopio listings (${approvedRows.length} approved for publish): seeds/piopio-drafts.sql, seeds/piopio-publish.sql, data/piopio-review.md, data/piopio-review.csv`);
