CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS blocked_usernames (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS account_admin_notes (
  account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
INSERT INTO site_settings (key, value, updated_at)
VALUES ('maintenance_mode', '0', datetime('now'))
ON CONFLICT(key) DO NOTHING;
