import * as DB from './db/db.js';
import { DATA_STORES, mergeData, buildExport, validateImport } from './db/backup.js';
import { computeBudget, estimatedBalance } from './domain/budget.js';
import { computeReminders } from './domain/reminders.js';
import { computeStreak } from './domain/streak.js';
import { goalProgress } from './domain/savings.js';
import { today } from './domain/dates.js';

const DEFAULT_SETTINGS = {
  monthStartDay: 1,
  savingRulePct: 0,
  discreetMode: false,
  staticBg: false,
  bgId: 'abysse',
  onboardingDone: false,
  lastBackupAt: null,
  startingBalance: 0,
  startingBalanceDate: null
};

export const app = $state({
  ready: false,
  date: today(),
  transactions: [],
  categories: [],
  recurrings: [],
  plans: [],
  goals: [],
  installments: [],
  trials: [],
  backgrounds: [],
  quietDays: [],
  settings: { ...DEFAULT_SETTINGS },
  route: 'home',
  sheet: null, // { kind, ...props }
  toast: null,
  celebrate: 0,
  updateReady: null
});

export const calc = {
  get budget() { return computeBudget(app, app.date); },
  get balance() { return estimatedBalance(app); },
  get streak() { return computeStreak(app.transactions, app.quietDays, app.date); },
  get reminders() { return computeReminders({ ...app, budget: this.budget }, app.date); },
  get activeCategories() {
    return app.categories.filter((c) => !c.archived).sort((a, b) => a.order - b.order);
  },
  get quickCategories() {
    const act = this.activeCategories;
    const top = [...act].filter((c) => c.useCount > 0).sort((a, b) => b.useCount - a.useCount).slice(0, 3);
    return [...top, ...act.filter((c) => !top.includes(c))];
  },
  cat(id) { return app.categories.find((c) => c.id === id) || { name: 'Sans catégorie', icon: '•', color: '#A0A8C0' }; },
  goal(g) { return goalProgress(g, app.transactions, app.date, app.settings.monthStartDay); }
};

// Le jour change à minuit si l'app reste ouverte.
setInterval(() => { const d = today(); if (d !== app.date) app.date = d; }, 60000);

export async function load() {
  for (const s of [...DATA_STORES, 'backgrounds']) app[s] = await DB.getAll(s);
  const settings = await DB.kvGet('settings');
  app.settings = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  app.quietDays = (await DB.kvGet('quietDays')) || [];
  if (app.categories.length === 0) {
    for (const c of DB.DEFAULT_CATEGORIES) await DB.put('categories', c);
    app.categories = await DB.getAll('categories');
  }
  try { await navigator.storage?.persist?.(); } catch {}
  app.ready = true;
}

const snap = (o) => JSON.parse(JSON.stringify(o));

export async function save(store, obj) {
  const saved = await DB.put(store, snap(obj));
  const list = app[store];
  const i = list.findIndex((x) => x.id === saved.id);
  if (i >= 0) list[i] = saved; else list.push(saved);
  return saved;
}
export async function remove(store, id) {
  await DB.del(store, id);
  app[store] = app[store].filter((x) => x.id !== id);
}
export async function setSettings(patch) {
  app.settings = { ...app.settings, ...patch };
  await DB.kvSet('settings', snap(app.settings));
}

export function toast(text, action = null, ms = 5000) {
  const t = { id: Math.random(), text, action };
  app.toast = t;
  setTimeout(() => { if (app.toast?.id === t.id) app.toast = null; }, ms);
}

/** Enregistre une transaction et incrémente l'usage de la catégorie. */
export async function addTransaction(tx) {
  const saved = await save('transactions', tx);
  const c = app.categories.find((x) => x.id === tx.categoryId);
  if (c) await save('categories', { ...c, useCount: (c.useCount || 0) + 1 });
  return saved;
}

export async function markQuietDay() {
  if (!app.quietDays.includes(app.date)) {
    app.quietDays = [...app.quietDays, app.date];
    await DB.kvSet('quietDays', snap(app.quietDays));
  }
}

// ---------- Sauvegarde ----------
export async function exportData() {
  const data = buildExport(snap(app));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const name = `financy-${app.date}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  let shared = false;
  if (navigator.canShare?.({ files: [file] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    try { await navigator.share({ files: [file], title: 'Sauvegarde Financy' }); shared = true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  if (!shared) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  await setSettings({ lastBackupAt: new Date().toISOString() });
  return true;
}

export async function readImport(file) {
  return validateImport(JSON.parse(await file.text()));
}

export async function applyImport(data, mode) {
  const merged = mode === 'merge' ? mergeData(snap(app), data) : data;
  for (const s of DATA_STORES) {
    await DB.replaceStore(s, merged[s] || []);
    app[s] = merged[s] || [];
  }
  if (mode === 'replace' && data.settings) await setSettings({ ...data.settings, onboardingDone: true });
  const qd = mode === 'merge' ? [...new Set([...app.quietDays, ...(data.quietDays || [])])] : data.quietDays || [];
  app.quietDays = qd;
  await DB.kvSet('quietDays', qd);
  if (app.categories.length === 0) {
    for (const c of DB.DEFAULT_CATEGORIES) await save('categories', c);
  }
}

export async function resetAll() {
  await DB.clearAll();
  location.reload();
}
