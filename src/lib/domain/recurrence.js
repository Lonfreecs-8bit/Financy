import { parse, iso, clampDay, addDays } from './dates.js';

/**
 * Occurrences d'un récurrent entre start et end inclus.
 * rule: { freq: 'monthly'|'weekly'|'yearly', day?: 1-31, weekday?: 0-6, month?: 0-11 }
 */
export function occurrencesIn(rec, start, end) {
  const out = [];
  const from = rec.startDate && rec.startDate > start ? rec.startDate : start;
  const to = rec.endDate && rec.endDate < end ? rec.endDate : end;
  if (from > to) return out;
  const r = rec.rule || { freq: 'monthly', day: 1 };
  if (r.freq === 'weekly') {
    let d = from;
    const wd = r.weekday ?? 1;
    while (parse(d).getDay() !== wd) d = addDays(d, 1);
    for (; d <= to; d = addDays(d, 7)) out.push(d);
    return out;
  }
  const f = parse(from);
  const t = parse(to);
  for (let y = f.getFullYear(); y <= t.getFullYear(); y++) {
    const months = r.freq === 'yearly' ? [r.month ?? 0] : [...Array(12).keys()];
    for (const m of months) {
      const d = iso(new Date(y, m, clampDay(y, m, r.day ?? 1)));
      if (d >= from && d <= to) out.push(d);
    }
  }
  return out.sort();
}

/** Occurrences d'une période, avec statut payé (transaction liée à cette occurrence ou ce récurrent dans la période). */
export function recurringStatus(recurrings, transactions, start, end) {
  const list = [];
  for (const rec of recurrings) {
    const occ = occurrencesIn(rec, start, end);
    const paid = transactions.filter(
      (t) => t.recurringId === rec.id && t.date >= start && t.date <= end
    );
    occ.forEach((date, i) => {
      list.push({ rec, date, paid: i < paid.length, tx: paid[i] || null });
    });
  }
  return list.sort((a, b) => a.date.localeCompare(b.date));
}
