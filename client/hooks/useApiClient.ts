import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  configureApiClient,
  getApiClientConfig,
  mapConfigRowToClient,
  request,
} from "@/lib/httpapiclient/apiClient";
import type { ApiClientConfig, ApiClientConfigRow, RequestFn } from "@/lib/httpapiclient/types";

type UseApiClientResult = {
  config: ApiClientConfig;
  request: RequestFn;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

/**
 * Loads API client config from Supabase (api_client_config table),
 * applies it to the module runtime, and exposes a typed request function.
 */
export function useApiClient(): UseApiClientResult {
  const [config, setConfig] = useState<ApiClientConfig>(getApiClientConfig());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const envBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL as string | undefined;
    if (envBaseUrl) {
      configureApiClient({ baseUrl: envBaseUrl });
    }

    try {
      const { data, error: dbError } = await supabase
        .from("api_client_config")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (dbError) {
        setError(dbError.message);
      } else if (data) {
        const mapped = mapConfigRowToClient(data as ApiClientConfigRow);
        configureApiClient(mapped);
        setConfig(mapped);
      } else {
        setConfig(getApiClientConfig());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const boundRequest = useMemo<RequestFn>(() => (path, options) => request(path, options), [config]);

  return {
    config,
    request: boundRequest,
    loading,
    error,
    reload: load,
  };
}
