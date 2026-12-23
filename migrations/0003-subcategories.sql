ALTER TABLE categories ADD COLUMN parent_id INTEGER REFERENCES categories(id);
CREATE INDEX idx_categories_parent ON categories (parent_id);

-- Paid placements: featured listing cards and category/subcategory/town sponsors.
CREATE TABLE listing_placements (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  placement TEXT NOT NULL CHECK (placement IN ('featured', 'sponsored')),
  category_id INTEGER REFERENCES categories(id),
  town_id INTEGER REFERENCES towns(id),
  starts_at TEXT,
  ends_at TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'expired')),
  CHECK (
    (placement = 'featured' AND category_id IS NULL AND town_id IS NULL)
    OR (placement = 'sponsored' AND ((category_id IS NOT NULL) <> (town_id IS NOT NULL)))
  )
);
CREATE INDEX idx_listing_placements_business ON listing_placements (business_id);
CREATE INDEX idx_listing_placements_category ON listing_placements (category_id, status);
CREATE INDEX idx_listing_placements_town ON listing_placements (town_id, status);
