const { createClient } = require('@supabase/supabase-js');
const config = require('./config');
const service = require('./service');

let supabase;

const KnowledgeServiceModule = {
  name: 'knowledge-service',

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
    console.info(`[${this.name}] initialized (api: ${config.apiBaseUrl})`);
  },

  listDocuments(params) {
    return service.listDocuments(params);
  },

  uploadDocument(params) {
    return service.uploadDocument(params);
  },

  uploadDocumentFromUrl(params) {
    return service.uploadDocumentFromUrl(params);
  },

  getDocument(documentId, token) {
    return service.getDocument(documentId, token);
  },

  deleteDocument(documentId, token) {
    return service.deleteDocument(documentId, token);
  },

  searchWebFiles(params) {
    return service.searchWebFiles(params);
  },

  importWebFile(params) {
    return service.importWebFile(params);
  },

  getUploadStatus(taskId, token) {
    return service.getUploadStatus(taskId, token);
  },

  streamUploadStatus(taskId, token, onUpdate, userId) {
    return service.streamUploadStatus(taskId, token, onUpdate, userId);
  },

  getCachedDocuments(filters) {
    return service.getCachedDocuments(filters);
  },

  getUploadTasks(filters) {
    return service.getUploadTasks(filters);
  },

  async teardown() {
    console.info(`[${this.name}] torn down`);
  },
};

module.exports = KnowledgeServiceModule;
