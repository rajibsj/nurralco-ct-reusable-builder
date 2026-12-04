import { getApiClientConfig, request } from "@/lib/apiClient";
import type {
  KnowledgeDocument,
  ListDocumentsParams,
  ListDocumentsResponse,
  UploadFromUrlPayload,
  UploadResponse,
  UploadStatus,
  WebImportRequest,
  WebSearchRequest,
  WebSearchResult,
} from "./types";

type DocumentListPayload = {
  documents?: KnowledgeDocument[];
  items?: KnowledgeDocument[];
  data?: KnowledgeDocument[];
  results?: KnowledgeDocument[];
  page?: number;
  limit?: number;
  total?: number;
  count?: number;
};

type WebSearchResponse = {
  results?: WebSearchResult[];
  items?: WebSearchResult[];
  data?: WebSearchResult[];
};

const normalizeDocumentPayload = (
  payload: DocumentListPayload | KnowledgeDocument[],
  fallback: { page: number; limit: number },
): ListDocumentsResponse => {
  if (Array.isArray(payload)) {
    return {
      documents: payload,
      page: fallback.page,
      limit: fallback.limit,
      total: payload.length,
    };
  }

  const documents =
    payload.documents ?? payload.items ?? payload.data ?? payload.results ?? [];
  const page = payload.page ?? fallback.page;
  const limit = payload.limit ?? fallback.limit;
  const total = payload.total ?? payload.count ?? null;

  return { documents, page, limit, total };
};

const listDocuments = async ({
  page = 1,
  limit = 50,
  token,
  filters = {},
}: ListDocumentsParams): Promise<ListDocumentsResponse> => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, value);
    }
  });

  const response = await request<DocumentListPayload | KnowledgeDocument[]>(
    `/api/v1/knowledge?${params.toString()}`,
    { token },
  );

  return normalizeDocumentPayload(response, { page, limit });
};

const uploadDocument = (
  file: File,
  token: string,
  extraFields?: Record<string, string>,
) => {
  const formData = new FormData();
  formData.append("file", file);
  Object.entries(extraFields ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });

  return request<UploadResponse>(`/api/v1/knowledge`, {
    method: "POST",
    body: formData,
    token,
  });
};

const uploadDocumentFromUrl = (payload: UploadFromUrlPayload, token: string) =>
  request<KnowledgeDocument | { document: KnowledgeDocument; success?: boolean }>(
    `/api/v1/knowledge/url`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      token,
    },
  );

const getDocument = (documentId: string, token: string) =>
  request<KnowledgeDocument>(`/api/v1/knowledge/${documentId}`, { token });

const deleteDocument = (documentId: string, token: string) =>
  request<void>(`/api/v1/knowledge/${documentId}`, { method: "DELETE", token });

const searchWebFiles = async (payload: WebSearchRequest, token: string) => {
  const response = await request<WebSearchResponse>(`/api/v1/knowledge/web/search`, {
    method: "POST",
    body: JSON.stringify({
      query: payload.query,
      max_results: payload.max_results ?? 5,
    }),
    token,
  });

  return response.results ?? response.items ?? response.data ?? [];
};

const importWebFile = (payload: WebImportRequest, token: string) =>
  request<KnowledgeDocument | { document: KnowledgeDocument; success?: boolean }>(
    `/api/v1/knowledge/web/import`,
    {
      method: "POST",
      body: JSON.stringify({
        url: payload.url,
        title: payload.title,
        excerpt: payload.excerpt,
        source: payload.source ?? "",
        project_id: payload.project_id ?? "",
        category: payload.category ?? "global",
        country_code: payload.country_code ?? "",
        ingest_to_documents: payload.ingest_to_documents ?? true,
      }),
      token,
    },
  );

const getUploadStatus = async (taskId: string, token: string) => {
  try {
    return await request<UploadStatus>(`/api/v1/knowledge/upload/status/${taskId}`, {
      method: "GET",
      token,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(errorMessage);
  }
};

const streamUploadStatus = async (
  taskId: string,
  token: string,
  onUpdate: (status: UploadStatus) => void,
  baseUrl?: string,
): Promise<void> => {
  const apiBase = baseUrl ?? getApiClientConfig().baseUrl;

  const response = await fetch(
    `${apiBase}/api/v1/knowledge/upload/status/${taskId}/stream`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "text/event-stream",
      },
    },
  );

  if (!response.ok || !response.body) {
    throw new Error("Failed to stream upload status");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");

    while (boundary !== -1) {
      const chunk = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      const trimmed = chunk.trim();
      if (trimmed && trimmed !== "data: [DONE]") {
        const normalized = trimmed.startsWith("data:")
          ? trimmed.slice(5).trim()
          : trimmed;
        if (normalized) {
          try {
            const status = JSON.parse(normalized) as UploadStatus;
            onUpdate(status);
            if (status.status === "completed" || status.status === "failed") {
              return;
            }
          } catch (error) {
            console.error("Failed to parse SSE chunk", error);
          }
        }
      }

      boundary = buffer.indexOf("\n\n");
    }
  }
};

export const knowledgeService = {
  listDocuments,
  uploadDocument,
  uploadDocumentFromUrl,
  getDocument,
  deleteDocument,
  searchWebFiles,
  importWebFile,
  getUploadStatus,
  streamUploadStatus,
};
