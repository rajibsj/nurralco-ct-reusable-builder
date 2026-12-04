import React, { createContext, useContext, type ReactNode } from "react";
import { useApiClient } from "@/hooks/useApiClient";
import type { ApiClientConfig, RequestFn } from "@/lib/httpapiclient/types";

type ApiClientContextValue = {
  config: ApiClientConfig;
  request: RequestFn;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

const ApiClientContext = createContext<ApiClientContextValue | undefined>(undefined);

export type ApiClientProviderProps = {
  children: ReactNode;
  fallback?: ReactNode;
};

export function ApiClientProvider({ children, fallback }: ApiClientProviderProps) {
  const value = useApiClient();

  if (value.loading) {
    return <>{fallback ?? <p>Initializing API client…</p>}</>;
  }

  if (value.error) {
    return (
      <p role="alert">
        API client config error: {value.error}
      </p>
    );
  }

  return (
    <ApiClientContext.Provider value={value}>
      {children}
    </ApiClientContext.Provider>
  );
}

export function useApiClientContext(): ApiClientContextValue {
  const context = useContext(ApiClientContext);
  if (!context) {
    throw new Error("useApiClientContext must be used within ApiClientProvider");
  }
  return context;
}
