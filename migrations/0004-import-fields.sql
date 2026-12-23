ALTER TABLE businesses ADD COLUMN street_address TEXT;
ALTER TABLE businesses ADD COLUMN opening_hours TEXT;
ALTER TABLE businesses ADD COLUMN latitude REAL;
ALTER TABLE businesses ADD COLUMN longitude REAL;
ALTER TABLE businesses ADD COLUMN facebook_url TEXT;
ALTER TABLE businesses ADD COLUMN instagram_url TEXT;

CREATE TABLE listing_sources (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  source_id TEXT NOT NULL,
  source_url TEXT,
  fetched_at TEXT,
  raw_data TEXT,
  UNIQUE (source, source_id)
);
CREATE INDEX idx_listing_sources_business ON listing_sources (business_id);

CREATE TABLE import_runs (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  status TEXT NOT NULL DEFAULT 'started' CHECK (status IN ('started', 'completed', 'failed')),
  records_seen INTEGER NOT NULL DEFAULT 0,
  records_created INTEGER NOT NULL DEFAULT 0,
  notes TEXT
);
