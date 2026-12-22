-- Fictional demo listings for a populated deployed preview.
-- NOT part of the local test seed (tests assert exact fixture results).
-- Idempotent: fixed ids 101-110, INSERT OR IGNORE.
-- Apply after migrations/0001-core.sql and seeds/taxonomy.sql:
--   wrangler d1 execute DB --remote --file=seeds/demo-remote.sql

INSERT OR IGNORE INTO businesses (id, slug, name, short_description, base_town_id, status, last_checked_at) VALUES
  (101, 'piopio-painters', 'Piopio Painters', 'Fictional painter for interior and exterior jobs around Piopio.', (SELECT id FROM towns WHERE slug = 'piopio'), 'published', '2026-12-01'),
  (102, 'waitomo-wiring', 'Waitomo Wiring', 'Fictional electrician covering Ōtorohanga and Te Kūiti.', (SELECT id FROM towns WHERE slug = 'otorohanga'), 'published', '2026-12-01'),
  (103, 'taumarunui-trade-services', 'Taumarunui Trade Services', 'Fictional building crew working Taumarunui and Piopio.', (SELECT id FROM towns WHERE slug = 'taumarunui'), 'published', '2026-12-01'),
  (104, 'otorohanga-plumbing-co', 'Ōtorohanga Plumbing Co', 'Fictional plumber serving Ōtorohanga.', (SELECT id FROM towns WHERE slug = 'otorohanga'), 'published', '2026-12-01'),
  (105, 'piopio-plumbing', 'Piopio Plumbing', 'Fictional plumber for Piopio and Taumarunui.', (SELECT id FROM towns WHERE slug = 'piopio'), 'published', '2026-12-01'),
  (106, 'te-kuiti-sparkies', 'Te Kūiti Sparkies', 'Fictional electrician serving Te Kūiti and Ōtorohanga.', (SELECT id FROM towns WHERE slug = 'te-kuiti'), 'published', '2026-12-01'),
  (107, 'rohe-renovations', 'Rohe Renovations', 'Fictional renovation builder covering the King Country.', (SELECT id FROM towns WHERE slug = 'te-kuiti'), 'published', '2026-12-01'),
  (108, 'waitomo-electrical', 'Waitomo Electrical', 'Fictional electrician for Ōtorohanga and Piopio.', (SELECT id FROM towns WHERE slug = 'otorohanga'), 'published', '2026-12-01'),
  (109, 'taumarunui-drainage', 'Taumarunui Drainage', 'Fictional drainage and plumbing service in Taumarunui.', (SELECT id FROM towns WHERE slug = 'taumarunui'), 'published', '2026-12-01'),
  (110, 'kuiti-home-builders', 'Kūiti Home Builders', 'Fictional home builder based and working in Te Kūiti.', (SELECT id FROM towns WHERE slug = 'te-kuiti'), 'published', '2026-12-01');

INSERT OR IGNORE INTO business_categories (business_id, category_id) VALUES
  (101, (SELECT id FROM categories WHERE slug = 'builders')),
  (102, (SELECT id FROM categories WHERE slug = 'electricians')),
  (103, (SELECT id FROM categories WHERE slug = 'builders')),
  (104, (SELECT id FROM categories WHERE slug = 'plumbers')),
  (105, (SELECT id FROM categories WHERE slug = 'plumbers')),
  (106, (SELECT id FROM categories WHERE slug = 'electricians')),
  (107, (SELECT id FROM categories WHERE slug = 'builders')),
  (108, (SELECT id FROM categories WHERE slug = 'electricians')),
  (109, (SELECT id FROM categories WHERE slug = 'plumbers')),
  (110, (SELECT id FROM categories WHERE slug = 'builders'));

INSERT OR IGNORE INTO business_service_areas (business_id, town_id) VALUES
  (101, (SELECT id FROM towns WHERE slug = 'piopio')),
  (101, (SELECT id FROM towns WHERE slug = 'te-kuiti')),
  (102, (SELECT id FROM towns WHERE slug = 'otorohanga')),
  (102, (SELECT id FROM towns WHERE slug = 'te-kuiti')),
  (103, (SELECT id FROM towns WHERE slug = 'taumarunui')),
  (103, (SELECT id FROM towns WHERE slug = 'piopio')),
  (104, (SELECT id FROM towns WHERE slug = 'otorohanga')),
  (105, (SELECT id FROM towns WHERE slug = 'piopio')),
  (105, (SELECT id FROM towns WHERE slug = 'taumarunui')),
  (106, (SELECT id FROM towns WHERE slug = 'te-kuiti')),
  (106, (SELECT id FROM towns WHERE slug = 'otorohanga')),
  (107, (SELECT id FROM towns WHERE slug = 'te-kuiti')),
  (107, (SELECT id FROM towns WHERE slug = 'otorohanga')),
  (107, (SELECT id FROM towns WHERE slug = 'piopio')),
  (107, (SELECT id FROM towns WHERE slug = 'taumarunui')),
  (108, (SELECT id FROM towns WHERE slug = 'otorohanga')),
  (108, (SELECT id FROM towns WHERE slug = 'piopio')),
  (109, (SELECT id FROM towns WHERE slug = 'taumarunui')),
  (110, (SELECT id FROM towns WHERE slug = 'te-kuiti'));
