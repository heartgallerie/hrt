CREATE TABLE IF NOT EXISTS profiles (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  display_name TEXT NOT NULL DEFAULT 'heartgallerie',
  bio TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  note_color TEXT NOT NULL DEFAULT '#ffffff',
  note_media TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'online',
  avatar TEXT NOT NULL DEFAULT '',
  banner TEXT NOT NULL DEFAULT '',
  avatar_frame TEXT NOT NULL DEFAULT '',
  pronouns TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  occupation TEXT NOT NULL DEFAULT '',
  layout TEXT NOT NULL DEFAULT 'classic',
  socials TEXT NOT NULL DEFAULT '[]',
  pills TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_sessions (
  token_hash TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_profile_sessions_expiry ON profile_sessions(expires_at);

INSERT OR IGNORE INTO profiles (
  username, display_name, bio, note, note_color, note_media, status,
  avatar, banner, avatar_frame, pronouns, location, occupation, layout,
  socials, pills, updated_at
) VALUES (
  'heartgallerie', 'heartgallerie', 'a little corner of the internet ♡', '',
  '#ffffff', '', 'online', '', '', '', '', '', '', 'classic', '[]', '[]',
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
);