-- HTTP API Client module â config + request audit log

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS api_client_config (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_url            TEXT NOT NULL DEFAULT 'https://dxg-api.managedcoder.com',
  auth_storage_key    TEXT NOT NULL DEFAULT 'dx-global-auth-session',
  session_duration_ms BIGINT NOT NULL DEFAULT 86400000,
  timeout_ms          INT NOT NULL DEFAULT 30000,
  log_requests        BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS api_request_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  method        TEXT NOT NULL,
  path          TEXT NOT NULL,
  status_code   INT,
  duration_ms   INT,
  error_message TEXT,
  user_id       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_request_logs_created_at
  ON api_request_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_api_request_logs_user_id
  ON api_request_logs (user_id);

-- Row-level security
ALTER TABLE api_client_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_request_logs ENABLE ROW LEVEL SECURITY;

-- Config: authenticated users can read; only service role writes (via server module)
CREATE POLICY "Authenticated users can read api config"
  ON api_client_config FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Service role manages api config"
  ON api_client_config FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Logs: users see own logs; admins see all (via is_admin on profiles if present)
CREATE POLICY "Users can read own request logs"
  ON api_request_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Service role manages request logs"
  ON api_request_logs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Seed default config row (only when table is empty)
INSERT INTO api_client_config (base_url, auth_storage_key)
SELECT 'https://dxg-api.managedcoder.com', 'dx-global-auth-session'
WHERE NOT EXISTS (SELECT 1 FROM api_client_config LIMIT 1);
