-- Fictional taxonomy fixtures for local development.

INSERT OR IGNORE INTO towns (id, slug, name, status) VALUES
  (1, 'te-kuiti', 'Te Kūiti', 'published'),
  (2, 'otorohanga', 'Ōtorohanga', 'published'),
  (3, 'piopio', 'Piopio', 'published'),
  (4, 'taumarunui', 'Taumarunui', 'published');

-- Remove legacy three-category fixtures and their links before seeding the full taxonomy.
DELETE FROM business_categories
WHERE category_id IN (SELECT id FROM categories WHERE slug IN ('builders', 'electricians', 'plumbers'));
DELETE FROM categories WHERE slug IN ('builders', 'electricians', 'plumbers');

INSERT INTO categories (slug, name, status) VALUES
  ('builders-construction', 'Builders & Construction', 'published'),
  ('plumbing-gas-drainage', 'Plumbing, Gas & Drainage', 'published'),
  ('electrical-solar', 'Electrical & Solar', 'published'),
  ('property-maintenance', 'Property Maintenance & Landscaping', 'published'),
  ('rural-farming', 'Rural, Farming & Vet Services', 'published'),
  ('automotive-mechanical', 'Automotive, Tyres & Mechanical', 'published'),
  ('engineering-fabrication', 'Engineering & Fabrication', 'published'),
  ('transport-hire', 'Transport, Freight & Hire', 'published'),
  ('food-dining', 'Cafés, Restaurants & Takeaways', 'published'),
  ('accommodation', 'Accommodation', 'published'),
  ('tourism-activities', 'Tourism & Activities', 'published'),
  ('retail-shops', 'Retail & Local Shops', 'published'),
  ('health-medical', 'Health, Medical & Dental', 'published'),
  ('hair-beauty-fitness', 'Hair, Beauty & Fitness', 'published'),
  ('professional-services', 'Professional, Legal & Property', 'published')
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  status = excluded.status;
