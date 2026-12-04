const config = {
  enabled: process.env.KNOWLEDGE_SERVICE_ENABLED !== 'false',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  apiBaseUrl: process.env.DXG_API_BASE_URL || process.env.VITE_API_BASE_URL || 'https://dxg-api.managedcoder.com',
  syncDocuments: process.env.KNOWLEDGE_SERVICE_SYNC_DOCUMENTS !== 'false',
  trackUploadTasks: process.env.KNOWLEDGE_SERVICE_TRACK_UPLOADS !== 'false',
};

module.exports = config;
