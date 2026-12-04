const config = require('./config');

let db;

function init(supabaseClient) {
  db = supabaseClient;
}

function extractDocuments(payload) {
  if (Array.isArray(payload)) return payload;
  return payload.documents ?? payload.items ?? payload.data ?? payload.results ?? [];
}

async function apiFetch(path, { method = 'GET', token, body, isFormData = false } = {}) {
  const response = await fetch(`${config.apiBaseUrl}${path}`, {
    method,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody?.error?.message) message = errorBody.error.message;
      else if (errorBody?.message) message = errorBody.message;
    } catch {
      // fallback
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  if (response.status === 204) return {};
  return response.json();
}

async function syncDocumentRow(document, userId) {
  if (!config.syncDocuments || !document?.id) return null;

  const row = {
    external_id: document.id,
    title: document.title ?? 'Untitled',
    author: document.author ?? null,
    source: document.source ?? null,
    document_type: document.document_type ?? null,
    category: document.metadata?.category ?? document.collection ?? 'global',
    country_code: document.metadata?.country_code ?? null,
    source_url: document.source_url ?? null,
    bucket_url: document.bucket_url ?? null,
    chunk_count: document.chunk_count ?? null,
    summary: document.summary ?? null,
    uploaded_by: userId ?? null,
    synced_at: new Date().toISOString(),
  };

  const { data: existing } = await db
    .from('knowledge_service_documents')
    .select('id')
    .eq('external_id', document.id)
    .maybeSingle();

  if (existing?.id) {
    const { data, error } = await db
      .from('knowledge_service_documents')
      .update(row)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(`[knowledge-service/service] syncDocumentRow failed: ${error.message}`);
    return data;
  }

  const { data, error } = await db
    .from('knowledge_service_documents')
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(`[knowledge-service/service] syncDocumentRow failed: ${error.message}`);
  return data;
}

async function upsertUploadTask(taskId, patch, userId) {
  if (!config.trackUploadTasks) return null;

  const { data: existing } = await db
    .from('knowledge_service_upload_tasks')
    .select('id')
    .eq('task_id', taskId)
    .maybeSingle();

  const row = {
    task_id: taskId,
    status: patch.status ?? 'pending',
    progress: patch.progress ?? 0,
    message: patch.message ?? null,
    error_message: patch.error ?? patch.error_message ?? null,
    document_id: patch.document?.id ?? patch.document_id ?? null,
    user_id: userId ?? null,
    updated_at: new Date().toISOString(),
  };

  if (existing?.id) {
    const { data, error } = await db
      .from('knowledge_service_upload_tasks')
      .update(row)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(`[knowledge-service/service] upsertUploadTask failed: ${error.message}`);
    return data;
  }

  const { data, error } = await db
    .from('knowledge_service_upload_tasks')
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(`[knowledge-service/service] upsertUploadTask failed: ${error.message}`);
  return data;
}

async function listDocuments({ page = 1, limit = 50, token, filters = {} }) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.append(key, value);
  });

  const payload = await apiFetch(`/api/v1/knowledge?${params.toString()}`, { token });
  const documents = extractDocuments(payload);

  if (config.syncDocuments) {
    await Promise.all(documents.map((doc) => syncDocumentRow(doc)));
  }

  return {
    documents,
    page: payload.page ?? page,
    limit: payload.limit ?? limit,
    total: payload.total ?? payload.count ?? documents.length,
  };
}

async function uploadDocument({ fileBuffer, fileName, mimeType, token, userId, extraFields = {} }) {
  const formData = new FormData();
  const blob = new Blob([fileBuffer], { type: mimeType || 'application/octet-stream' });
  formData.append('file', blob, fileName);
  Object.entries(extraFields).forEach(([key, value]) => {
    if (value != null) formData.append(key, value);
  });

  const result = await apiFetch('/api/v1/knowledge', {
    method: 'POST',
    token,
    body: formData,
    isFormData: true,
  });

  if (result?.task_id) {
    await upsertUploadTask(result.task_id, { status: 'pending', message: result.message }, userId);
  } else if (result?.document || result?.id) {
    await syncDocumentRow(result.document ?? result, userId);
  }

  return result;
}

async function uploadDocumentFromUrl({ payload, token, userId }) {
  const result = await apiFetch('/api/v1/knowledge/url', {
    method: 'POST',
    token,
    body: payload,
  });
  const document = result.document ?? result;
  await syncDocumentRow(document, userId);
  return result;
}

async function getDocument(documentId, token) {
  return apiFetch(`/api/v1/knowledge/${documentId}`, { token });
}

async function deleteDocument(documentId, token) {
  await apiFetch(`/api/v1/knowledge/${documentId}`, { method: 'DELETE', token });

  const { error } = await db
    .from('knowledge_service_documents')
    .delete()
    .eq('external_id', documentId);
  if (error) throw new Error(`[knowledge-service/service] deleteDocument cache failed: ${error.message}`);
}

async function searchWebFiles({ query, max_results = 5, token }) {
  const payload = await apiFetch('/api/v1/knowledge/web/search', {
    method: 'POST',
    token,
    body: { query, max_results },
  });
  return payload.results ?? payload.items ?? payload.data ?? [];
}

async function importWebFile({ payload, token, userId }) {
  const result = await apiFetch('/api/v1/knowledge/web/import', {
    method: 'POST',
    token,
    body: {
      url: payload.url,
      title: payload.title,
      excerpt: payload.excerpt,
      source: payload.source ?? '',
      project_id: payload.project_id ?? '',
      category: payload.category ?? 'global',
      country_code: payload.country_code ?? '',
      ingest_to_documents: payload.ingest_to_documents ?? true,
    },
  });
  await syncDocumentRow(result.document ?? result, userId);
  return result;
}

async function getUploadStatus(taskId, token) {
  return apiFetch(`/api/v1/knowledge/upload/status/${taskId}`, { token });
}

async function streamUploadStatus(taskId, token, onUpdate, userId) {
  const response = await fetch(
    `${config.apiBaseUrl}/api/v1/knowledge/upload/status/${taskId}/stream`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'text/event-stream',
      },
    },
  );

  if (!response.ok || !response.body) {
    throw new Error('Failed to stream upload status');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf('\n\n');

    while (boundary !== -1) {
      const chunk = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      const trimmed = chunk.trim();
      if (trimmed && trimmed !== 'data: [DONE]') {
        const normalized = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
        if (normalized) {
          try {
            const status = JSON.parse(normalized);
            onUpdate(status);
            await upsertUploadTask(taskId, status, userId);
            if (status.document) await syncDocumentRow(status.document, userId);
            if (status.status === 'completed' || status.status === 'failed') return;
          } catch (error) {
            console.error('Failed to parse SSE chunk', error);
          }
        }
      }

      boundary = buffer.indexOf('\n\n');
    }
  }
}

async function getCachedDocuments(filters = {}) {
  let query = db.from('knowledge_service_documents').select('*').order('synced_at', { ascending: false }).limit(100);
  if (filters.category) query = query.eq('category', filters.category);
  const { data, error } = await query;
  if (error) throw new Error(`[knowledge-service/service] getCachedDocuments failed: ${error.message}`);
  return data;
}

async function getUploadTasks(filters = {}) {
  let query = db.from('knowledge_service_upload_tasks').select('*').order('created_at', { ascending: false }).limit(50);
  if (filters.user_id) query = query.eq('user_id', filters.user_id);
  const { data, error } = await query;
  if (error) throw new Error(`[knowledge-service/service] getUploadTasks failed: ${error.message}`);
  return data;
}

module.exports = {
  init,
  listDocuments,
  uploadDocument,
  uploadDocumentFromUrl,
  getDocument,
  deleteDocument,
  searchWebFiles,
  importWebFile,
  getUploadStatus,
  streamUploadStatus,
  getCachedDocuments,
  getUploadTasks,
};
