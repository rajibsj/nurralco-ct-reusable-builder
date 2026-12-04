const config = {
  enabled: process.env.PDF_EXPORT_ENABLED !== 'false',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  logExports: process.env.PDF_EXPORT_LOG_EXPORTS !== 'false',
};

module.exports = config;
