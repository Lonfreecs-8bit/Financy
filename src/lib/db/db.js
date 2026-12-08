import { openDB } from 'idb';

export const SCHEMA_VERSION = 2;
export const STORES = ['transactions', 'categories', 'recurrings', 'plans', 'goals', 'backgrounds', 'installments', 'trials'];

let dbp;
export function db() {
  if (!dbp) {
    dbp = openDB('financy', SCHEMA_VERSION, {
      upgrade(d) {
        for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      }
    });
  }
  return dbp;
}

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const now = () => new Date().toISOString();

export async function getAll(store) {
  return (await db()).getAll(store);
}
export async function put(store, obj) {
  const o = { ...obj, id: obj.id || uid(), createdAt: obj.createdAt || now(), updatedAt: now() };
  await (await db()).put(store, o);
  return o;
}
export async function del(store, id) {
  return (await db()).delete(store, id);
}
export async function kvGet(key) {
  return (await db()).get('kv', key);
}
export async function kvSet(key, value) {
  return (await db()).put('kv', value, key);
}
export async function clearAll() {
  const d = await db();
  for (const s of [...STORES, 'kv']) await d.clear(s);
}
export async function replaceStore(store, items) {
  const d = await db();
  const tx = d.transaction(store, 'readwrite');
  await tx.store.clear();
  for (const it of items) await tx.store.put(it);
  await tx.done;
}

export const DEFAULT_CATEGORIES = [
  ['Courses', '🛒', '#7FB3FF'],
  ['Resto / Café', '☕', '#FFB86B'],
  ['Transport', '🚲', '#6BE4FF'],
  ['Logement', '🏠', '#B79CFF'],
  ['Abonnements', '🔁', '#FF8FD0'],
  ['Santé', '💊', '#5CE1B0'],
  ['Études', '📚', '#FFE16B'],
  ['Loisirs', '🎟️', '#FF7A6B'],
  ['Shopping', '🛍️', '#C3A6FF'],
  ['Revenus', '💶', '#5CE1B0'],
  ['Autre', '✳️', '#A0A8C0']
].map(([name, icon, color], i) => ({ id: `cat-${i}`, name, icon, color, order: i, archived: false, useCount: 0 }));
