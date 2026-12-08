import { SCHEMA_VERSION } from './db.js';

export const DATA_STORES = ['transactions', 'categories', 'recurrings', 'plans', 'goals', 'installments', 'trials'];

/** Fusion par id : le plus récent updatedAt gagne. */
export function mergeData(current, incoming) {
  const out = {};
  for (const s of DATA_STORES) {
    const map = new Map();
    for (const it of current[s] || []) map.set(it.id, it);
    for (const it of incoming[s] || []) {
      const ex = map.get(it.id);
      if (!ex || (it.updatedAt || '') > (ex.updatedAt || '')) map.set(it.id, it);
    }
    out[s] = [...map.values()];
  }
  return out;
}

export function buildExport(state) {
  const data = { app: 'financy', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), settings: state.settings };
  for (const s of DATA_STORES) data[s] = state[s];
  data.quietDays = state.quietDays || [];
  return data;
}

export function validateImport(obj) {
  if (!obj || obj.app !== 'financy') throw new Error("Ce fichier n'est pas une sauvegarde Financy.");
  if ((obj.schemaVersion || 0) > SCHEMA_VERSION) throw new Error('Sauvegarde créée par une version plus récente de Financy.');
  for (const s of DATA_STORES) if (!Array.isArray(obj[s] || [])) throw new Error('Sauvegarde corrompue.');
  return obj;
}
