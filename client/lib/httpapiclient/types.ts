export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiClientConfig {
  baseUrl: string;
  authStorageKey: string;
  sessionDurationMs: number;
  timeoutMs: number;
  logRequests: boolean;
}

export interface RequestOptions extends Omit<RequestInit, "headers"> {
  token?: string;
  baseUrl?: string;
  headers?: Record<string, string>;
  onUnauthorized?: () => void;
}

export interface ApiErrorBody {
  message?: string;
  detail?: string;
  error?: { message?: string };
}

export interface ApiRequestLog {
  id: string;
  method: string;
  path: string;
  status_code: number | null;
  duration_ms: number | null;
  error_message: string | null;
  user_id: string | null;
  created_at: string;
}

export interface ApiClientConfigRow {
  id: string;
  base_url: string;
  auth_storage_key: string;
  session_duration_ms: number;
  timeout_ms: number;
  log_requests: boolean;
  updated_at: string;
}

export type RequestFn = <TResponse>(
  path: string,
  options?: RequestOptions,
) => Promise<TResponse>;
