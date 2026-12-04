import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { knowledgeService } from "@/lib/knowledgesearch/knowledgeService";
import type {
  KnowledgeDocument,
  KnowledgeServiceDocumentRow,
  KnowledgeUploadTaskRow,
  ListDocumentsResponse,
  UploadStatus,
  WebSearchResult,
} from "@/lib/knowledgesearch/types";

type UseKnowledgeOptions = {
  token?: string;
  page?: number;
  limit?: number;
  filters?: Record<string, string | undefined>;
  autoLoad?: boolean;
};

export function useKnowledge({
  token,
  page = 1,
  limit = 25,
  filters = {},
  autoLoad = true,
}: UseKnowledgeOptions) {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [cachedRows, setCachedRows] = useState<KnowledgeServiceDocumentRow[]>([]);
  const [uploadTasks, setUploadTasks] = useState<KnowledgeUploadTaskRow[]>([]);
  const [pagination, setPagination] = useState<Omit<ListDocumentsResponse, "documents">>({
    page,
    limit,
    total: null,
  });
  const [loading, setLoading] = useState(autoLoad);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadStatus | null>(null);
  const [webResults, setWebResults] = useState<WebSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const loadCachedDocuments = useCallback(async () => {
    const { data, error: dbError } = await supabase
      .from("knowledge_service_documents")
      .select("*")
      .order("synced_at", { ascending: false })
      .limit(100);

    if (dbError) {
      setError(dbError.message);
      return;
    }
    setCachedRows((data ?? []) as KnowledgeServiceDocumentRow[]);
  }, []);

  const loadUploadTasks = useCallback(async () => {
    const { data, error: dbError } = await supabase
      .from("knowledge_service_upload_tasks")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);

    if (dbError) {
      setError(dbError.message);
      return;
    }
    setUploadTasks((data ?? []) as KnowledgeUploadTaskRow[]);
  }, []);

  const loadDocuments = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError(null);

    try {
      const result = await knowledgeService.listDocuments({ page, limit, token, filters });
      setDocuments(result.documents);
      setPagination({ page: result.page, limit: result.limit, total: result.total });
      await loadCachedDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [token, page, limit, filters, loadCachedDocuments]);

  useEffect(() => {
    if (autoLoad) {
      loadDocuments();
      loadUploadTasks();
    }
  }, [autoLoad, loadDocuments, loadUploadTasks]);

  const uploadFile = useCallback(
    async (file: File, extraFields?: Record<string, string>) => {
      if (!token) throw new Error("Authentication required");

      const response = await knowledgeService.uploadDocument(file, token, extraFields);
      const taskId =
        response && typeof response === "object" && "task_id" in response
          ? response.task_id
          : null;

      if (taskId) {
        await trackUploadStream(taskId);
      } else {
        await loadDocuments();
      }

      return response;
    },
    [token],
  );

  const uploadFromUrl = useCallback(
    async (url: string, extraFields?: Record<string, string>) => {
      if (!token) throw new Error("Authentication required");
      const result = await knowledgeService.uploadDocumentFromUrl({ url, ...extraFields }, token);
      await loadDocuments();
      return result;
    },
    [token, loadDocuments],
  );

  const removeDocument = useCallback(
    async (documentId: string) => {
      if (!token) throw new Error("Authentication required");
      await knowledgeService.deleteDocument(documentId, token);
      setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));
    },
    [token],
  );

  const searchWeb = useCallback(
    async (query: string, maxResults = 5) => {
      if (!token) throw new Error("Authentication required");
      setSearching(true);
      try {
        const results = await knowledgeService.searchWebFiles({ query, max_results: maxResults }, token);
        setWebResults(results);
        return results;
      } finally {
        setSearching(false);
      }
    },
    [token],
  );

  const importWebResult = useCallback(
    async (payload: Parameters<typeof knowledgeService.importWebFile>[0]) => {
      if (!token) throw new Error("Authentication required");
      const result = await knowledgeService.importWebFile(payload, token);
      await loadDocuments();
      return result;
    },
    [token, loadDocuments],
  );

  const trackUploadStream = useCallback(
    async (taskId: string) => {
      if (!token) throw new Error("Authentication required");

      setUploadProgress({ status: "pending", task_id: taskId });

      await knowledgeService.streamUploadStatus(taskId, token, (status) => {
        setUploadProgress({ ...status, task_id: taskId });
      });

      await loadDocuments();
      await loadUploadTasks();
    },
    [token, loadDocuments, loadUploadTasks],
  );

  return {
    documents,
    cachedRows,
    uploadTasks,
    pagination,
    loading,
    error,
    uploadProgress,
    webResults,
    searching,
    loadDocuments,
    uploadFile,
    uploadFromUrl,
    removeDocument,
    searchWeb,
    importWebResult,
    trackUploadStream,
    reload: loadDocuments,
  };
}
