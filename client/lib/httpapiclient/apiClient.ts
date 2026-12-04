import type { ApiClientConfig, ApiErrorBody, RequestOptions } from "./types";

const DEFAULT_CONFIG: ApiClientConfig = {
  baseUrl: "https://dxg-api.managedcoder.com",
  authStorageKey: "dx-global-auth-session",
  sessionDurationMs: 24 * 60 * 60 * 1000,
  timeoutMs: 30_000,
  logRequests: false,
};

let runtimeConfig: ApiClientConfig = { ...DEFAULT_CONFIG };

export const configureApiClient = (partial: Partial<ApiClientConfig>): ApiClientConfig => {
  runtimeConfig = { ...runtimeConfig, ...partial };
  return runtimeConfig;
};

export const getApiClientConfig = (): Readonly<ApiClientConfig> => runtimeConfig;

export const mapConfigRowToClient = (row: {
  base_url: string;
  auth_storage_key: string;
  session_duration_ms: number;
  timeout_ms: number;
  log_requests: boolean;
}): ApiClientConfig => ({
  baseUrl: row.base_url,
  authStorageKey: row.auth_storage_key,
  sessionDurationMs: row.session_duration_ms,
  timeoutMs: row.timeout_ms,
  logRequests: row.log_requests,
});

export const extractErrorMessage = (errorBody: unknown, fallback: string): string => {
  if (typeof errorBody === "string") return errorBody;
  if (errorBody && typeof errorBody === "object") {
    const body = errorBody as ApiErrorBody;
    if (body.error?.message) return body.error.message;
    if (body.message) return body.message;
    if (body.detail) return body.detail;
  }
  return fallback;
};

export const clearAuthSession = (storageKey?: string): void => {
  const key = storageKey ?? runtimeConfig.authStorageKey;
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
  window.dispatchEvent(new Event("auth-storage-updated"));
};

export async function request<TResponse>(
  path: string,
  options: RequestOptions = {},
): Promise<TResponse> {
  const { token, headers, baseUrl, onUnauthorized, signal, ...rest } = options;
  const config = runtimeConfig;
  const isFormData = rest.body instanceof FormData;
  const apiBase = baseUrl ?? config.baseUrl;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

  if (signal) {
    signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch(`${apiBase}${path}`, {
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      signal: controller.signal,
      ...rest,
    });

    if (!response.ok) {
      if (response.status === 401) {
        clearAuthSession(config.authStorageKey);
        onUnauthorized?.();
        if (typeof window !== "undefined" && window.location.pathname !== "/") {
          window.location.href = "/";
        }
      }

      let message = `Request failed with status ${response.status}`;
      try {
        const errorBody = await response.json();
        message = extractErrorMessage(errorBody, message);
      } catch {
        // fallback to default message
      }
      throw new Error(message);
    }

    if (response.status === 204) {
      return {} as TResponse;
    }

    return response.json() as Promise<TResponse>;
  } finally {
    clearTimeout(timeoutId);
  }
}
