-- PDF Export module â presets + export audit log

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE pdf_orientation AS ENUM ('portrait', 'landscape');
CREATE TYPE pdf_page_format AS ENUM ('a4', 'letter');

CREATE TABLE IF NOT EXISTS pdf_export_presets (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                      TEXT NOT NULL UNIQUE,
  orientation               pdf_orientation NOT NULL DEFAULT 'portrait',
  format                    pdf_page_format NOT NULL DEFAULT 'a4',
  margin_mm                 INT NOT NULL DEFAULT 20,
  scale                     INT NOT NULL DEFAULT 2,
  respect_image_boundaries  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pdf_export_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id     TEXT,
  source_type   TEXT,
  filename      TEXT NOT NULL,
  page_count    INT NOT NULL DEFAULT 1,
  user_id       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pdf_export_logs_user_id
  ON pdf_export_logs (user_id);

CREATE INDEX IF NOT EXISTS idx_pdf_export_logs_created_at
  ON pdf_export_logs (created_at DESC);

ALTER TABLE pdf_export_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE pdf_export_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read pdf presets"
  ON pdf_export_presets FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can read own export logs"
  ON pdf_export_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own export logs"
  ON pdf_export_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Service role manages pdf presets"
  ON pdf_export_presets FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role manages pdf export logs"
  ON pdf_export_logs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

INSERT INTO pdf_export_presets (name, orientation, format, margin_mm, scale)
SELECT 'default', 'portrait', 'a4', 20, 2
WHERE NOT EXISTS (SELECT 1 FROM pdf_export_presets WHERE name = 'default');

INSERT INTO pdf_export_presets (name, orientation, format, margin_mm, scale, respect_image_boundaries)
SELECT 'policy-brief', 'portrait', 'a4', 20, 2, TRUE
WHERE NOT EXISTS (SELECT 1 FROM pdf_export_presets WHERE name = 'policy-brief');
