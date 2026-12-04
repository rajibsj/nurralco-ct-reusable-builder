-- Knowledge Service module â document cache + upload task tracking

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE knowledge_document_category AS ENUM ('global', 'national', 'project');
CREATE TYPE knowledge_upload_status AS ENUM ('pending', 'processing', 'completed', 'failed');

-- Cached document metadata synced from DxGlobal API
CREATE TABLE IF NOT EXISTS knowledge_service_documents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id     TEXT UNIQUE,
  title           TEXT NOT NULL,
  author          TEXT,
  source          TEXT,
  document_type   TEXT,
  category        knowledge_document_category NOT NULL DEFAULT 'global',
  country_code    TEXT,
  source_url      TEXT,
  bucket_url      TEXT,
  chunk_count     INT,
  summary         TEXT,
  uploaded_by     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  synced_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_service_documents_category
  ON knowledge_service_documents (category);

CREATE INDEX IF NOT EXISTS idx_knowledge_service_documents_synced_at
  ON knowledge_service_documents (synced_at DESC);

-- Upload task tracking (supports SSE status updates)
CREATE TABLE IF NOT EXISTS knowledge_service_upload_tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         TEXT NOT NULL UNIQUE,
  status          knowledge_upload_status NOT NULL DEFAULT 'pending',
  progress        INT NOT NULL DEFAULT 0,
  message         TEXT,
  error_message   TEXT,
  document_id     TEXT,
  user_id         UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_service_upload_tasks_user_id
  ON knowledge_service_upload_tasks (user_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_service_upload_tasks_status
  ON knowledge_service_upload_tasks (status);

-- Updated_at trigger for upload tasks
CREATE OR REPLACE FUNCTION knowledge_service_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER knowledge_service_upload_tasks_updated_at
  BEFORE UPDATE ON knowledge_service_upload_tasks
  FOR EACH ROW EXECUTE FUNCTION knowledge_service_set_updated_at();

-- Row-level security
ALTER TABLE knowledge_service_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_service_upload_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read global documents cache"
  ON knowledge_service_documents FOR SELECT
  TO authenticated
  USING (category = 'global' OR uploaded_by = auth.uid());

CREATE POLICY "Users can read own upload tasks"
  ON knowledge_service_upload_tasks FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Service role manages knowledge documents cache"
  ON knowledge_service_documents FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role manages upload tasks"
  ON knowledge_service_upload_tasks FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
