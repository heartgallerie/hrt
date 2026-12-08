-- Add invitation-only account claiming and forced password changes.
PRAGMA foreign_keys = OFF;

CREATE TABLE accounts_new (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  username_change_allowed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'unclaimed')),
  must_change_password INTEGER NOT NULL DEFAULT 0,
  profile_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);

INSERT INTO accounts_new (
  id, username, display_name, password_hash, password_salt, role,
  username_change_allowed, status, profile_json, created_at, updated_at, last_login_at
)
SELECT
  id, username, display_name, password_hash, password_salt, role,
  username_change_allowed, status, profile_json, created_at, updated_at, last_login_at
FROM accounts;

DROP TABLE accounts;
ALTER TABLE accounts_new RENAME TO accounts;

CREATE TABLE IF NOT EXISTS account_invitations (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_account_invitations_account ON account_invitations(account_id);
CREATE INDEX IF NOT EXISTS idx_account_invitations_expiry ON account_invitations(expires_at);

PRAGMA foreign_keys = ON;
