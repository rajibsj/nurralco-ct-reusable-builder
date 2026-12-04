const config = {
  enabled: process.env.HTTP_API_CLIENT_ENABLED !== 'false',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  apiBaseUrl: process.env.DXG_API_BASE_URL || process.env.VITE_API_BASE_URL || 'https://dxg-api.managedcoder.com',
  defaultTimeoutMs: Number(process.env.HTTP_API_CLIENT_TIMEOUT_MS || 30000),
  logRequests: process.env.HTTP_API_CLIENT_LOG_REQUESTS !== 'false',
};

module.exports = config;
