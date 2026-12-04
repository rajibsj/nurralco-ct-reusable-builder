export function getApiClientConfig() {
  return {
    baseUrl:
      process.env.NEXT_PUBLIC_API_BASE_URL || process.env.VITE_API_BASE_URL || "https://dxg-api.managedcoder.com",
  };
}

export type RequestOptions = {
  method?: string;
  body?: any;
  token?: string;
};

export async function request<T = any>(path: string, opts: RequestOptions = {}): Promise<T> {
  const baseUrl = getApiClientConfig().baseUrl.replace(/\/+$/, "");
  const url = path.startsWith("http") ? path : `${baseUrl}${path}`;

  const headers: Record<string, string> = {};
  let body: any = undefined;

  if (opts.body instanceof FormData) {
    body = opts.body;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
  }

  if (opts.token) {
    headers["Authorization"] = `Bearer ${opts.token}`;
  }

  const res = await fetch(url, {
    method: opts.method ?? "GET",
    headers,
    body,
  });

  if (!res.ok) {
    let msg = `Request failed with status ${res.status}`;
    try {
      const json = await res.json();
      if (json?.error?.message) msg = json.error.message;
      else if (json?.message) msg = json.message;
    } catch (e) {
      // ignore
    }
    const err: any = new Error(msg);
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return {} as T;

  return (await res.json()) as T;
}
