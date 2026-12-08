import { parse, iso, clampDay, addDays } from './dates.js';

/** Échéancier d'un paiement en N fois : montants répartis, le premier absorbe les centimes. */
export function schedule(p) {
  const base = Math.floor(p.total / p.count);
  const first = p.total - base * (p.count - 1);
  const d0 = parse(p.firstDate);
  const step = p.everyDays || 0; // 0 = mensuel
  return Array.from({ length: p.count }, (_, i) => {
    let date;
    if (step) date = addDays(p.firstDate, i * step);
    else {
      const y = d0.getFullYear() + Math.floor((d0.getMonth() + i) / 12);
      const m = (d0.getMonth() + i) % 12;
      date = iso(new Date(y, m, clampDay(y, m, d0.getDate())));
    }
    return { plan: p, index: i, date, amount: i === 0 ? first : base };
  });
}
export function installmentsIn(plans, start, end) {
  return plans.flatMap(schedule).filter((e) => e.date >= start && e.date <= end).sort((a, b) => a.date.localeCompare(b.date));
}
export function installmentStatus(p, date) {
  const s = schedule(p);
  const paid = s.filter((e) => e.date <= date);
  const left = s.filter((e) => e.date > date);
  return { s, paidCount: paid.length, remaining: left.reduce((a, e) => a + e.amount, 0), next: left[0] || null, done: left.length === 0 };
}
export const trialEnd = (t) => addDays(t.startDate, t.days);
