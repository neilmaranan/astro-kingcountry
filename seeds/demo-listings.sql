-- Fictional business fixtures for local development. All listings are invented.

INSERT OR IGNORE INTO businesses (id, slug, name, short_description, base_town_id, public_email, phone, website, status) VALUES
  (1, 'example-builders', 'Example Builders', 'Fictional builder for Te Kūiti and Piopio.', 1, NULL, NULL, NULL, 'published'),
  (2, 'kuiti-electrical', 'Kūiti Electrical', NULL, 2, NULL, NULL, NULL, 'published'),
  (3, 'taumarunui-plumbing', 'Taumarunui Plumbing', NULL, 4, NULL, NULL, NULL, 'published'),
  (4, 'base-town-only-builders', 'Base Town Only Builders', NULL, 1, NULL, NULL, NULL, 'published'),
  (5, 'draft-builders', 'Draft Builders', NULL, 3, NULL, NULL, NULL, 'draft');

INSERT OR IGNORE INTO business_categories (business_id, category_id) VALUES
  (1, 1),
  (2, 2),
  (3, 3),
  (4, 1),
  (5, 1);

INSERT OR IGNORE INTO business_service_areas (business_id, town_id) VALUES
  (1, 1),
  (1, 3),
  (2, 2),
  (3, 4),
  (5, 3);
