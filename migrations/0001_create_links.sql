CREATE TABLE IF NOT EXISTS links (
  slug TEXT PRIMARY KEY COLLATE NOCASE,
  spotify_type TEXT NOT NULL,
  spotify_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_links_created_at ON links(created_at);
