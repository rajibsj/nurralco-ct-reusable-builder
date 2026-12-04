const { createClient } = require('@supabase/supabase-js');
const config = require('./config');
const service = require('./service');

let supabase;

const PdfExportModule = {
  name: 'pdf-export',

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
    console.info(`[${this.name}] initialized`);
  },

  listPresets() {
    return service.listPresets();
  },

  getPreset(name) {
    return service.getPreset(name);
  },

  logExport(params) {
    return service.logExport(params);
  },

  getExportLogs(filters) {
    return service.getExportLogs(filters);
  },

  async teardown() {
    console.info(`[${this.name}] torn down`);
  },
};

module.exports = PdfExportModule;
