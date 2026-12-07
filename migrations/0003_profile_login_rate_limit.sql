CREATE TABLE IF NOT EXISTS profile_login_attempts (
  ip_hash TEXT NOT NULL,
  attempted_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_profile_login_attempts_ip_time ON profile_login_attempts(ip_hash, attempted_at);