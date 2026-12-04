const config = require('./config');

let db;

function init(supabaseClient) {
  db = supabaseClient;
}

async function listPresets() {
  const { data, error } = await db
    .from('pdf_export_presets')
    .select('*')
    .order('name', { ascending: true });
  if (error) throw new Error(`[pdf-export/service] listPresets failed: ${error.message}`);
  return data;
}

async function getPreset(name) {
  const { data, error } = await db
    .from('pdf_export_presets')
    .select('*')
    .eq('name', name)
    .maybeSingle();
  if (error) throw new Error(`[pdf-export/service] getPreset failed: ${error.message}`);
  return data;
}

async function logExport({ sourceId, sourceType, filename, pageCount, userId }) {
  if (!config.logExports) return null;

  const { data, error } = await db.from('pdf_export_logs').insert({
    source_id: sourceId ?? null,
    source_type: sourceType ?? null,
    filename,
    page_count: pageCount ?? 1,
    user_id: userId ?? null,
  }).select().single();

  if (error) throw new Error(`[pdf-export/service] logExport failed: ${error.message}`);
  return data;
}

async function getExportLogs(filters = {}) {
  let query = db
    .from('pdf_export_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (filters.user_id) query = query.eq('user_id', filters.user_id);
  if (filters.source_type) query = query.eq('source_type', filters.source_type);

  const { data, error } = await query;
  if (error) throw new Error(`[pdf-export/service] getExportLogs failed: ${error.message}`);
  return data;
}

module.exports = {
  init,
  listPresets,
  getPreset,
  logExport,
  getExportLogs,
};
