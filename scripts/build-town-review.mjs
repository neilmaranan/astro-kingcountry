import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const town = process.argv[2] ?? 'piopio';
const townLabel = { 'te-kuiti': 'Te Kūiti', otorohanga: 'Ōtorohanga', piopio: 'Piopio', taumarunui: 'Taumarunui' }[town] ?? town;
const input = JSON.parse(readFileSync(new URL(`data/${town}-scrape.json`, root), 'utf8'));
const source = `${input.source}-${town}`;
const taxonomySql = readFileSync(new URL('seeds/taxonomy.sql', root), 'utf8');
const categoryName = new Map(
  [...taxonomySql.matchAll(/\('([a-z0-9-]+)',\s*'([^']+)'/g)].map((match) => [match[1], match[2]]),
);

// Google Maps categories do not line up with our controlled taxonomy. Reviewers
// can correct these mappings in the generated CSV before publishing.
const BY_NAME = {
  '100% Appliances Taumarunui': ['retail-shops', 'appliances'],
  'Hairy Feet Waitomo - Hobbit Film Location Tour': ['tourism-activities', 'guided-tours'],
  'Mangaotaki Walk': ['tourism-activities', null],
  'Piopio Berry Orchard': ['retail-shops', null],
  'Piopio Cosmopolitan Club': ['food-dining', 'pubs'],
  'Piopio Foodmart & Takeaways': ['food-dining', 'takeaways'],
  'Taumarunui RSA': ['food-dining', 'pubs'],
  'The Ferrets Nest': ['builders-construction', 'architectural-design'],
  'The Village Bakery Cafe Piopio': ['food-dining', 'cafes'],
};

const BY_CATEGORY = {
  'Accounting firm': ['professional-services', 'accountants'],
  'Accountant': ['professional-services', 'accountants'],
  'Agricultural service': ['rural-farming', 'rural-supply-stores'],
  'Animal protection organization': ['health-medical', 'community-health'],
  'Appliance store': ['retail-shops', 'appliances'],
  'Aquatic center': ['hair-beauty-fitness', 'dance-fitness-studios'],
  'Architectural designer': ['builders-construction', 'architectural-design'],
  'Asian restaurant': ['food-dining', 'restaurants'],
  'Attorney': ['professional-services', 'lawyers'],
  'Attraction': ['food-dining', 'pubs'],
  'Auto body shop': ['automotive-mechanical', 'collision-repairs'],
  'Auto electrical service': ['automotive-mechanical', 'auto-electricians'],
  'Auto parts store': ['retail-shops', null],
  'Auto repair shop': ['automotive-mechanical', 'mechanics'],
  'Bakery': ['food-dining', 'bakeries'],
  'Bar & grill': ['food-dining', 'pubs'],
  'Barber shop': ['hair-beauty-fitness', 'barbers'],
  'Beauty salon': ['hair-beauty-fitness', 'skin-beauty-clinics'],
  'Bed & breakfast': ['accommodation', 'bed-and-breakfasts'],
  'Beverage distributor': ['retail-shops', null],
  'Book store': ['retail-shops', null],
  'Builder': ['builders-construction', 'house-builders'],
  'Building materials store': ['builders-construction', 'building-supplies'],
  'Building firm': ['builders-construction', 'house-builders'],
  'Business administration service': ['professional-services', 'business-consultants'],
  'Business center': ['professional-services', null],
  'Business management consultant': ['professional-services', 'business-consultants'],
  'Business to business service': ['engineering-fabrication', 'hydraulic-repairs'],
  'Butcher shop': ['retail-shops', 'butcheries'],
  'Cabinet maker': ['builders-construction', 'joinery'],
  'Cafe': ['food-dining', 'cafes'],
  'Camping cabin': ['accommodation', 'lodges'],
  'Campground': ['accommodation', 'holiday-parks'],
  'Canoe & kayak rental service': ['tourism-activities', 'canoe-adventures'],
  'Canoe & kayak tour agency': ['tourism-activities', 'canoe-adventures'],
  'Car repair and maintenance service': ['automotive-mechanical', 'mechanics'],
  'Carpenter': ['builders-construction', 'joinery'],
  'Caterer': ['food-dining', 'mobile-coffee-catering'],
  'Charity': ['professional-services', null],
  'Chartered accountant': ['professional-services', 'accountants'],
  'Chinese restaurant': ['food-dining', 'restaurants'],
  'Civil engineer': ['engineering-fabrication', 'civil-engineering'],
  'Civil engineering company': ['engineering-fabrication', 'civil-engineering'],
  'Club': ['food-dining', 'pubs'],
  'Clothing store': ['retail-shops', 'clothing'],
  'Certified public accountant': ['professional-services', 'accountants'],
  'Coffee shop': ['food-dining', 'cafes'],
  'Community health center': ['health-medical', 'community-health'],
  'Construction company': ['builders-construction', 'house-builders'],
  'Consultant': ['professional-services', 'lawyers'],
  'Contractor': ['builders-construction', 'house-builders'],
  'Convenience store': ['retail-shops', 'dairies'],
  'Cookie shop': ['food-dining', 'bakeries'],
  'Craft store': ['retail-shops', 'gift-shops'],
  'Cruise agency': ['tourism-activities', null],
  'Custom home builder': ['builders-construction', 'house-builders'],
  'Dairy farm equipment supplier': ['rural-farming', 'rural-supply-stores'],
  'Dental clinic': ['health-medical', 'dentists'],
  'Dentist': ['health-medical', 'dentists'],
  'Department store': ['retail-shops', null],
  'Diner': ['food-dining', 'restaurants'],
  'Drainage service': ['plumbing-gas-drainage', 'earthworks-drainage'],
  'Earth works company': ['plumbing-gas-drainage', 'earthworks-drainage'],
  'Electronics store': ['retail-shops', null],
  'Employment agency': ['professional-services', null],
  'Equipment rental agency': ['transport-hire', 'equipment-hire'],
  'Espresso bar': ['food-dining', 'cafes'],
  'Excavating contractor': ['plumbing-gas-drainage', 'earthworks-drainage'],
  'Farm': ['rural-farming', null],
  'Financial advisor': ['professional-services', null],
  'Fruit and vegetable store': ['retail-shops', null],
  'General practice attorney': ['professional-services', 'lawyers'],
  'Graphic designer': ['professional-services', null],
  'Home goods store': ['retail-shops', null],
  'Landscape designer': ['property-maintenance', 'garden-care'],
  'Motorcycle dealer': ['automotive-mechanical', 'car-dealers'],
  'Motorcycle repair shop': ['automotive-mechanical', 'mechanics'],
  'Nissan dealer': ['automotive-mechanical', 'car-dealers'],
  'Playground': ['tourism-activities', null],
  'RV park': ['accommodation', 'holiday-parks'],
  'Skin care clinic': ['hair-beauty-fitness', 'skin-beauty-clinics'],
  'Tattoo shop': ['hair-beauty-fitness', 'skin-beauty-clinics'],
  'Turkish restaurant': ['food-dining', 'restaurants'],
  'Electric utility company': ['electrical-solar', null],
  'Electric vehicle charging station': ['automotive-mechanical', null],
  'Electrical installation service': ['electrical-solar', 'electricians'],
  'Electrician': ['electrical-solar', 'electricians'],
  'Eyelash salon': ['hair-beauty-fitness', 'skin-beauty-clinics'],
  'Engineer': ['engineering-fabrication', 'general-engineering'],
  'Engineering consultant': ['engineering-fabrication', 'general-engineering'],
  'European restaurant': ['food-dining', 'restaurants'],
  'Farm equipment supplier': ['rural-farming', 'rural-supply-stores'],
  'Farmstay': ['accommodation', 'farmstays'],
  'Fast food restaurant': ['food-dining', 'takeaways'],
  'Fish & chips restaurant': ['food-dining', 'takeaways'],
  'Fish and chips takeaway': ['food-dining', 'takeaways'],
  'Freight forwarding service': ['transport-hire', 'general-freight'],
  'Fuel supplier': ['retail-shops', null],
  'Garage builder': ['builders-construction', 'house-builders'],
  'Gas station': ['retail-shops', null],
  'Garden center': ['retail-shops', 'nurseries'],
  'General contractor': ['builders-construction', 'house-builders'],
  'General store': ['retail-shops', 'dairies'],
  'Gift shop': ['retail-shops', 'gift-shops'],
  'Glass shop': ['property-maintenance', 'glaziers'],
  'Grocery store': ['retail-shops', 'supermarkets'],
  'Group accommodation': ['accommodation', 'lodges'],
  'Gym': ['hair-beauty-fitness', 'gyms'],
  'Hair salon': ['hair-beauty-fitness', 'hair-salons'],
  'Hairdresser': ['hair-beauty-fitness', 'hair-salons'],
  'Health spa': ['hair-beauty-fitness', 'skin-beauty-clinics'],
  'Home builder': ['builders-construction', 'house-builders'],
  'Home improvement store': ['retail-shops', 'hardware'],
  'Hospital': ['health-medical', 'community-health'],
  'Hotel': ['accommodation', 'lodges'],
  'Indian restaurant': ['food-dining', 'restaurants'],
  'Indian takeaway': ['food-dining', 'takeaways'],
  'Indoor lodging': ['accommodation', 'lodges'],
  'Interior designer': ['builders-construction', 'architectural-design'],
  'Joiner': ['builders-construction', 'joinery'],
  'Kitchen remodeler': ['builders-construction', 'kitchens'],
  'Lawn care service': ['property-maintenance', 'lawn-mowing'],
  'Lawn mower store': ['retail-shops', 'hardware'],
  'Law firm': ['professional-services', 'lawyers'],
  'Legal services': ['professional-services', 'lawyers'],
  'Liquor store': ['retail-shops', null],
  'Lodging': ['accommodation', 'lodges'],
  'Log cabins': ['accommodation', 'lodges'],
  'Lumber store': ['builders-construction', 'building-supplies'],
  'Manufacturer': ['builders-construction', null],
  'Martial arts school': ['hair-beauty-fitness', 'dance-fitness-studios'],
  'Meat packer': ['retail-shops', 'butcheries'],
  'Mechanic': ['automotive-mechanical', 'mechanics'],
  'Mechanical engineer': ['engineering-fabrication', 'general-engineering'],
  'Medical Center': ['health-medical', 'gp-clinics'],
  'Mobile phone repair shop': ['professional-services', 'it-support'],
  'Motel': ['accommodation', 'motels'],
  'Orchard': ['retail-shops', null],
  'Outdoor clothing and equipment shop': ['retail-shops', 'clothing'],
  'Painter': ['property-maintenance', 'painters'],
  'Pharmacy': ['health-medical', 'pharmacies'],
  'Pizza Takeout': ['food-dining', 'takeaways'],
  'Pizza restaurant': ['food-dining', 'restaurants'],
  'Plant and machinery hire': ['transport-hire', 'equipment-hire'],
  'Plumber': ['plumbing-gas-drainage', 'plumbers'],
  'Professional services': ['professional-services', null],
  'Real estate agency': ['professional-services', 'real-estate-agencies'],
  'Repair service': ['automotive-mechanical', 'farm-mechanics'],
  'Restaurant': ['food-dining', 'restaurants'],
  'Road construction company': ['engineering-fabrication', 'civil-engineering'],
  'Roofing contractor': ['builders-construction', 'roofing'],
  'Second hand store': ['retail-shops', 'clothing'],
  'Security guard service': ['electrical-solar', 'security-alarms'],
  'Serviced accommodation': ['accommodation', 'bed-and-breakfasts'],
  'Shed builder': ['builders-construction', 'house-builders'],
  'Sheep shearer': ['rural-farming', 'shearing'],
  'Shipping and mailing service': ['transport-hire', 'rural-couriers'],
  'Shopping mall': ['retail-shops', null],
  'Sports complex': ['hair-beauty-fitness', 'dance-fitness-studios'],
  'Store': ['retail-shops', null],
  'Thai restaurant': ['food-dining', 'restaurants'],
  'Thrift store': ['retail-shops', 'clothing'],
  'Tire shop': ['automotive-mechanical', 'tyre-shops'],
  'Tool store': ['retail-shops', 'hardware'],
  'Tour operator': ['tourism-activities', 'guided-tours'],
  'Tourist attraction': ['tourism-activities', 'guided-tours'],
  'Tourist information center': ['tourism-activities', null],
  'Towing service': ['automotive-mechanical', 'towing'],
  'Toy store': ['retail-shops', null],
  'Tractor repair shop': ['automotive-mechanical', 'farm-mechanics'],
  'Transportation service': ['transport-hire', 'general-freight'],
  'Trucking company': ['transport-hire', 'general-freight'],
  'Variety store': ['retail-shops', null],
  'Vehicle inspection service': ['automotive-mechanical', null],
  'Veterinarian': ['rural-farming', 'farm-vets'],
  'Villa': ['accommodation', 'lodges'],
  'Warehouse': ['rural-farming', 'rural-supply-stores'],
  'Welder': ['engineering-fabrication', 'welding'],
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
const existingSlugs = new Set();
for (const file of readdirSync(new URL('seeds/', root))) {
  if (!file.endsWith('-drafts.sql') || file === `${town}-drafts.sql`) continue;
  const sql = readFileSync(new URL(`seeds/${file}`, root), 'utf8');
  for (const match of sql.matchAll(/INSERT INTO businesses \(slug,.*?VALUES \('((?:[^']|'')*)'/g)) {
    existingSlugs.add(match[1].replace(/''/g, "'"));
  }
}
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
  const slug = existingSlugs.has(count === 1 ? baseSlug : `${baseSlug}-${count}`)
    ? `${baseSlug}-${town}${count === 1 ? '' : `-${count}`}`
    : count === 1 ? baseSlug : `${baseSlug}-${count}`;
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

const lines = [
  `-- ${townLabel} drafts generated by scripts/build-town-review.mjs.`,
  `-- All rows are draft. Review data/${town}-review.md or data/${town}-review.csv before publishing.`,
  `INSERT INTO import_runs (source, finished_at, status, records_seen, records_created, notes) VALUES (${sqlString(source)}, datetime('now'), 'completed', ${rows.length}, ${rows.length}, 'Draft ${townLabel} import from Bright Data Google Maps snapshot ${input.snapshot_id}; review data/${town}-review.csv before publishing.');`,
];

for (const row of rows) {
  const email = null;
  lines.push(
    `INSERT INTO businesses (slug, name, base_town_id, street_address, opening_hours, latitude, longitude, public_email, phone, website, facebook_url, instagram_url, status, last_checked_at) VALUES (${[
      sqlString(row.slug),
      sqlString(row.name),
      `(SELECT id FROM towns WHERE slug = ${sqlString(town)})`,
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

writeFileSync(new URL(`seeds/${town}-drafts.sql`, root), `${lines.join('\n')}\n`);

const approvedRows = rows.filter((row) => row.approved);
const publishLines = [
  `-- Publish reviewed ${townLabel} listings generated by scripts/build-town-review.mjs.`,
  '-- Re-running keeps the excluded listings as draft and does not duplicate businesses.',
];
if (approvedRows.length > 0) {
  const slugs = approvedRows.map((row) => sqlString(row.slug)).join(', ');
  publishLines.push(
    `UPDATE businesses SET status = 'published', updated_at = datetime('now') WHERE status = 'draft' AND slug IN (${slugs}) AND id IN (SELECT business_id FROM listing_sources WHERE source = ${sqlString(source)});`,
  );
}
writeFileSync(new URL(`seeds/${town}-publish.sql`, root), `${publishLines.join('\n')}\n`);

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
  new URL(`data/${town}-review.csv`, root),
  `${[csvHeader, ...csvRows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`,
);

const md = [
  `# ${townLabel} draft review`,
  '',
  `Source: Bright Data Google Maps snapshot \`${input.snapshot_id}\` (fetched ${input.fetched_at}).`,
  `Rows: ${rows.length} ${townLabel} businesses imported by \`seeds/${town}-drafts.sql\`; ${approvedRows.length} approved for publish by \`seeds/${town}-publish.sql\`.`,
  `Published: ${approvedRows.map((row) => row.name).join(', ') || 'none'}.`,
  `Remaining rows stay \`draft\` until checked. Tick a box here or set \`approved=yes\` in \`data/${town}-review.csv\`.`,
  '',
  `Skipped scraped records: ${(input.skipped_records ?? []).map((item) => `${item.name} (${item.reason})`).join('; ') || 'none'}`,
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
writeFileSync(new URL(`data/${town}-review.md`, root), md);

console.log(`Wrote ${rows.length} ${townLabel} listings (${approvedRows.length} approved for publish): seeds/${town}-drafts.sql, seeds/${town}-publish.sql, data/${town}-review.md, data/${town}-review.csv`);
