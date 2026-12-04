const config = require('./config');

let db;

function init(supabaseClient) {
  db = supabaseClient;
}

function extractErrorMessage(errorBody, fallback) {
  if (typeof errorBody === 'string') return errorBody;
  if (errorBody && typeof errorBody === 'object') {
    if (errorBody.error?.message) return errorBody.error.message;
    if (errorBody.message) return errorBody.message;
    if (errorBody.detail) return errorBody.detail;
  }
  return fallback;
}

async function getConfig() {
  const { data, error } = await db.from('api_client_config').select('*').limit(1).maybeSingle();
  if (error) throw new Error(`[http-api-client/service] getConfig failed: ${error.message}`);
  return data;
}

async function upsertConfig(payload) {
  const existing = await getConfig();
  const row = {
    base_url: payload.base_url ?? config.apiBaseUrl,
    auth_storage_key: payload.auth_storage_key ?? 'dx-global-auth-session',
    session_duration_ms: payload.session_duration_ms ?? 86400000,
    timeout_ms: payload.timeout_ms ?? config.defaultTimeoutMs,
    log_requests: payload.log_requests ?? config.logRequests,
    updated_at: new Date().toISOString(),
  };

  if (existing?.id) {
    const { data, error } = await db
      .from('api_client_config')
      .update(row)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw new Error(`[http-api-client/service] upsertConfig failed: ${error.message}`);
    return data;
  }

  const { data, error } = await db.from('api_client_config').insert(row).select().single();
  if (error) throw new Error(`[http-api-client/service] upsertConfig failed: ${error.message}`);
  return data;
}

async function logRequest(entry) {
  if (!config.logRequests) return null;

  const { data, error } = await db.from('api_request_logs').insert({
    method: entry.method,
    path: entry.path,
    status_code: entry.status_code ?? null,
    duration_ms: entry.duration_ms ?? null,
    error_message: entry.error_message ?? null,
    user_id: entry.user_id ?? null,
  }).select().single();

  if (error) throw new Error(`[http-api-client/service] logRequest failed: ${error.message}`);
  return data;
}

async function getRequestLogs(filters = {}) {
  let query = db.from('api_request_logs').select('*').order('created_at', { ascending: false }).limit(100);

  if (filters.user_id) query = query.eq('user_id', filters.user_id);
  if (filters.path) query = query.ilike('path', `%${filters.path}%`);

  const { data, error } = await query;
  if (error) throw new Error(`[http-api-client/service] getRequestLogs failed: ${error.message}`);
  return data;
}

async function proxyRequest({ path, method = 'GET', body, token, userId }) {
  const runtimeConfig = (await getConfig()) || {};
  const baseUrl = runtimeConfig.base_url || config.apiBaseUrl;
  const timeoutMs = runtimeConfig.timeout_ms || config.defaultTimeoutMs;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined && !isFormData ? JSON.stringify(body) : body,
      signal: controller.signal,
    });

    const durationMs = Date.now() - startedAt;

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`;
      try {
        const errorBody = await response.json();
        message = extractErrorMessage(errorBody, message);
      } catch {
        // fallback
      }

      await logRequest({
        method,
        path,
        status_code: response.status,
        duration_ms: durationMs,
        error_message: message,
        user_id: userId ?? null,
      });

      const err = new Error(message);
      err.status = response.status;
      throw err;
    }

    await logRequest({
      method,
      path,
      status_code: response.status,
      duration_ms: durationMs,
      error_message: null,
      user_id: userId ?? null,
    });

    if (response.status === 204) return {};
    return response.json();
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    const message = error instanceof Error ? error.message : 'Unknown proxy error';

    await logRequest({
      method,
      path,
      status_code: error.status ?? null,
      duration_ms: durationMs,
      error_message: message,
      user_id: userId ?? null,
    }).catch(() => {});

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = {
  init,
  getConfig,
  upsertConfig,
  logRequest,
  getRequestLogs,
  proxyRequest,
};
