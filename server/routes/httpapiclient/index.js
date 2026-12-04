const { createClient } = require('@supabase/supabase-js');
const config = require('./config');
const service = require('./service');

let supabase;

const HttpApiClientModule = {
  name: 'http-api-client',

  async init() {
    if (!config.enabled) {
      console.info(`[${this.name}] disabled — skipping init`);
      return;
    }

    if (!config.supabaseUrl || !config.supabaseServiceKey) {
      throw new Error(`[${this.name}] SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required`);
    }

    supabase = createClient(config.supabaseUrl, config.supabaseServiceKey);
    service.init(supabase);

    const existing = await service.getConfig();
    if (!existing) {
      await service.upsertConfig({
        base_url: config.apiBaseUrl,
        timeout_ms: config.defaultTimeoutMs,
        log_requests: config.logRequests,
      });
    }

    console.info(`[${this.name}] initialized (baseUrl: ${config.apiBaseUrl})`);
  },

  async getConfig() {
    return service.getConfig();
  },

  async upsertConfig(payload) {
    return service.upsertConfig(payload);
  },

  async request({ path, method, body, token, userId }) {
    return service.proxyRequest({ path, method, body, token, userId });
  },

  async getRequestLogs(filters) {
    return service.getRequestLogs(filters);
  },

  async teardown() {
    console.info(`[${this.name}] torn down`);
  },
};

module.exports = HttpApiClientModule;
