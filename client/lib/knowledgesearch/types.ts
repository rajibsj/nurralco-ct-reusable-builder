export type DocumentCategory = "global" | "national" | "project";

export interface KnowledgeDocument {
  id: string;
  title: string;
  author: string | null;
  source: string | null;
  document_type: string | null;
  uploaded_at: string;
  updated_at: string;
  uploaded_by: string;
  published_date: string | null;
  source_url: string | null;
  bucket_url: string | null;
  file_hash?: string;
  collection?: string | null;
  chunk_count?: number | null;
  summary?: string | null;
  metadata?: Record<string, unknown>;
}

export interface ListDocumentsParams {
  page?: number;
  limit?: number;
  token: string;
  filters?: Record<string, string | undefined>;
}

export interface ListDocumentsResponse {
  documents: KnowledgeDocument[];
  page: number;
  limit: number;
  total: number | null;
}

export type UploadResponse =
  | { task_id: string; message?: string; document?: KnowledgeDocument }
  | KnowledgeDocument
  | { document: KnowledgeDocument; success?: boolean };

export interface UploadFromUrlPayload {
  url: string;
  category?: DocumentCategory;
  country_code?: string;
  [key: string]: string | undefined;
}

export interface WebSearchResult {
  url: string;
  title: string;
  excerpt: string;
  source?: string;
}

export interface WebSearchRequest {
  query: string;
  max_results?: number;
}

export interface WebImportRequest {
  url: string;
  title: string;
  excerpt: string;
  source?: string;
  project_id?: string;
  category?: DocumentCategory;
  country_code?: string;
  ingest_to_documents?: boolean;
}

export type UploadStatusValue = "pending" | "processing" | "completed" | "failed";

export interface UploadStatus {
  status: UploadStatusValue;
  progress?: number;
  document?: KnowledgeDocument;
  error?: string;
  message?: string;
  task_id?: string;
}

export interface KnowledgeServiceDocumentRow {
  id: string;
  external_id: string | null;
  title: string;
  author: string | null;
  source: string | null;
  document_type: string | null;
  category: DocumentCategory;
  country_code: string | null;
  source_url: string | null;
  bucket_url: string | null;
  chunk_count: number | null;
  summary: string | null;
  uploaded_by: string | null;
  synced_at: string;
  created_at: string;
}

export interface KnowledgeUploadTaskRow {
  id: string;
  task_id: string;
  status: UploadStatusValue;
  progress: number;
  message: string | null;
  error_message: string | null;
  document_id: string | null;
  user_id: string | null;
  created_at: string;
  updated_at: string;
}
