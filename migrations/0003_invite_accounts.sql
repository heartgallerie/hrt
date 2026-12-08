-- Add invitation-only account claiming and forced password changes.
ALTER TABLE accounts ADD COLUMN claim_status TEXT NOT NULL DEFAULT 'claimed' CHECK (claim_status IN ('claimed', 'unclaimed'));
ALTER TABLE accounts ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;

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
