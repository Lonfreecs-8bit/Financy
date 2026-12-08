import { parse, iso, clampDay, daysInclusive } from './dates.js';
import { recurringStatus } from './recurrence.js';
import { installmentsIn } from './commitments.js';

/** Période budgétaire contenant `date`, selon le jour de début du mois. */
export function periodFor(date, startDay = 1) {
  const d = parse(date);
  let y = d.getFullYear();
  let m = d.getMonth();
  if (d.getDate() < clampDay(y, m, startDay)) {
    m -= 1;
    if (m < 0) { m = 11; y -= 1; }
  }
  const start = iso(new Date(y, m, clampDay(y, m, startDay)));
  let ny = y, nm = m + 1;
  if (nm > 11) { nm = 0; ny += 1; }
  const nextStart = new Date(ny, nm, clampDay(ny, nm, startDay));
  nextStart.setDate(nextStart.getDate() - 1);
  return { start, end: iso(nextStart) };
}

export const shiftPeriod = (period, dir, startDay) => {
  const ref = parse(dir > 0 ? period.end : period.start);
  ref.setDate(ref.getDate() + (dir > 0 ? 1 : -1));
  return periodFor(iso(ref), startDay);
};

const sum = (arr) => arr.reduce((s, x) => s + x, 0);

/**
 * Calcul complet du reste à vivre.
 * state: { transactions, recurrings, plans, settings }
 */
export function computeBudget(state, date) {
  const { transactions = [], recurrings = [], plans = [], installments = [], settings = {} } = state;
  const startDay = settings.monthStartDay || 1;
  const { start, end } = periodFor(date, startDay);
  const inP = transactions.filter((t) => t.date >= start && t.date <= end);

  const incomeReceived = sum(inP.filter((t) => t.type === 'income').map((t) => t.amount));
  const spent = sum(inP.filter((t) => t.type === 'expense').map((t) => t.amount));
  const saved = sum(inP.filter((t) => t.type === 'saving').map((t) => t.amount));

  const recs = recurringStatus(recurrings, inP, start, end);
  const pendingIncome = sum(recs.filter((r) => !r.paid && r.rec.type === 'income').map((r) => r.rec.amount));
  const pendingBills = sum(recs.filter((r) => !r.paid && r.rec.type === 'expense').map((r) => r.rec.amount));

  // Paiements en plusieurs fois : échéances de la période (prélevées automatiquement).
  const inst = installmentsIn(installments, start, end);
  const instPaid = sum(inst.filter((e) => e.date <= date).map((e) => e.amount));
  const instPending = sum(inst.filter((e) => e.date > date).map((e) => e.amount));

  // Activités prévues : réservent max(budget, dépenses liées) tant qu'elles ne sont pas faites.
  let plannedReserve = 0;
  const periodPlans = plans.filter((p) => p.date >= start && p.date <= end && p.status === 'planned');
  for (const p of periodPlans) {
    const linked = sum(inP.filter((t) => t.planId === p.id && t.type === 'expense').map((t) => t.amount));
    plannedReserve += Math.max(0, p.budget - linked);
  }

  // Règle d'épargne : % des revenus (reçus + attendus) pas encore versé ce mois.
  const pct = settings.savingRulePct || 0;
  const ruleTarget = Math.round(((incomeReceived + pendingIncome) * pct) / 100);
  const ruleRemaining = Math.max(0, ruleTarget - saved);

  const remaining =
    incomeReceived + pendingIncome - spent - instPaid - instPending - pendingBills - plannedReserve - saved - ruleRemaining;
  const ref = date < start ? start : date > end ? end : date;
  const daysLeft = daysInclusive(ref, end);
  const perDay = daysLeft > 0 ? Math.floor(remaining / daysLeft) : remaining;

  const byCategory = {};
  for (const t of inP) if (t.type === 'expense') byCategory[t.categoryId] = (byCategory[t.categoryId] || 0) + t.amount;
  for (const e of inst) if (e.date <= date) byCategory[e.plan.categoryId] = (byCategory[e.plan.categoryId] || 0) + e.amount;

  return {
    start, end, daysLeft, remaining, perDay,
    incomeReceived, pendingIncome, spent: spent + instPaid, instPending, saved, pendingBills, plannedReserve,
    ruleTarget, ruleRemaining, recurrings: recs, installments: inst, byCategory
  };
}

/** Solde estimé = solde de départ + revenus − dépenses − épargne depuis la date de départ. */
export function estimatedBalance(state) {
  const { transactions = [], settings = {} } = state;
  const from = settings.startingBalanceDate || '0000-00-00';
  let b = settings.startingBalance || 0;
  for (const t of transactions) {
    if (t.date < from) continue;
    b += t.type === 'income' ? t.amount : -t.amount;
  }
  return b;
}
