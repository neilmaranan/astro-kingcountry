PRAGMA foreign_keys = ON;

CREATE TABLE towns (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published'))
);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published'))
);

CREATE TABLE businesses (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_description TEXT,
  base_town_id INTEGER REFERENCES towns(id),
  public_email TEXT,
  phone TEXT,
  website TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  last_checked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE business_categories (
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  PRIMARY KEY (business_id, category_id)
);

CREATE TABLE business_service_areas (
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  town_id INTEGER NOT NULL REFERENCES towns(id),
  PRIMARY KEY (business_id, town_id)
);

CREATE INDEX idx_business_service_areas_town ON business_service_areas (town_id, business_id);
CREATE INDEX idx_business_categories_category ON business_categories (category_id, business_id);
CREATE INDEX idx_businesses_status_name ON businesses (status, name);
