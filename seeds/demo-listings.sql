-- Fictional business fixtures for local development. All listings are invented.

INSERT OR IGNORE INTO businesses (id, slug, name, short_description, description, services, base_town_id, public_email, phone, website, status) VALUES
  (1, 'example-builders', 'Example Builders', 'Fictional builder for Te Kūiti and Piopio.',
    'Example Builders is a fictional building crew serving Te Kūiti and Piopio. This longer description exists to show how a profile reads on the page.',
    'House building' || char(10) || 'Renovations' || char(10) || 'Roofing',
    1, NULL, NULL, NULL, 'published'),
  (2, 'kuiti-electrical', 'Kūiti Electrical', NULL, NULL,
    'Wiring' || char(10) || 'Solar installation',
    2, NULL, NULL, NULL, 'published'),
  (3, 'taumarunui-plumbing', 'Taumarunui Plumbing', NULL, NULL, NULL, 4, NULL, NULL, NULL, 'published'),
  (4, 'base-town-only-builders', 'Base Town Only Builders', NULL, NULL, NULL, 1, NULL, NULL, NULL, 'published'),
  (5, 'draft-builders', 'Draft Builders', NULL, NULL, NULL, 3, NULL, NULL, NULL, 'draft');

INSERT OR IGNORE INTO business_categories (business_id, category_id) VALUES
  (1, (SELECT id FROM categories WHERE slug = 'builders-construction')),
  (1, (SELECT id FROM categories WHERE slug = 'house-builders')),
  (2, (SELECT id FROM categories WHERE slug = 'electrical-solar')),
  (2, (SELECT id FROM categories WHERE slug = 'electricians')),
  (3, (SELECT id FROM categories WHERE slug = 'plumbing-gas-drainage')),
  (3, (SELECT id FROM categories WHERE slug = 'plumbers')),
  (4, (SELECT id FROM categories WHERE slug = 'builders-construction')),
  (5, (SELECT id FROM categories WHERE slug = 'builders-construction'));

INSERT OR IGNORE INTO business_service_areas (business_id, town_id) VALUES
  (1, 1),
  (1, 3),
  (2, 2),
  (3, 4),
  (5, 3);
