-- Fictional taxonomy fixtures for local development.

INSERT OR IGNORE INTO towns (id, slug, name, status) VALUES
  (1, 'te-kuiti', 'Te Kūiti', 'published'),
  (2, 'otorohanga', 'Ōtorohanga', 'published'),
  (3, 'piopio', 'Piopio', 'published'),
  (4, 'taumarunui', 'Taumarunui', 'published');

INSERT OR IGNORE INTO categories (id, slug, name, status) VALUES
  (1, 'builders', 'Builders', 'published'),
  (2, 'electricians', 'Electricians', 'published'),
  (3, 'plumbers', 'Plumbers', 'published');
