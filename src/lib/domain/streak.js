import { addDays } from './dates.js';

/** Jours consécutifs (jusqu'à aujourd'hui, ou hier si rien encore aujourd'hui) avec une saisie ou un « rien dépensé ». */
export function computeStreak(transactions, quietDays, date) {
  const days = new Set(transactions.map((t) => (t.createdAt || '').slice(0, 10)).concat(transactions.map((t) => t.date)));
  for (const q of quietDays || []) days.add(q);
  let d = days.has(date) ? date : addDays(date, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return { count: n, today: days.has(date) };
}
