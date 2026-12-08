import { addDays, daysInclusive, relDay } from './dates.js';
import { euros } from './money.js';
import { goalProgress } from './savings.js';

export function computeReminders({ budget, plans, goals, transactions, settings }, date) {
  const out = [];
  const soon = addDays(date, 3);
  for (const r of budget.recurrings) {
    if (!r.paid && r.date <= soon) {
      const overdue = r.date < date;
      out.push({
        kind: 'recurring', tone: overdue ? 'alert' : 'info', item: r,
        text: `${r.rec.label} ${r.rec.type === 'income' ? 'attendu' : 'à payer'} ${overdue ? `(prévu ${relDay(r.date, date)})` : relDay(r.date, date)} · ${euros(r.rec.amount)}`
      });
    }
  }
  const tomorrow = addDays(date, 1);
  for (const p of plans) {
    if (p.status === 'planned' && (p.date === date || p.date === tomorrow)) {
      out.push({ kind: 'plan', tone: 'info', item: p, text: `${p.title} ${relDay(p.date, date)} · ${euros(p.budget)} prévus` });
    }
  }
  for (const g of goals) {
    if (g.archived) continue;
    const gp = goalProgress(g, transactions, date, settings.monthStartDay);
    if (gp.late) out.push({ kind: 'goal', tone: 'alert', item: g, text: `Objectif ${g.name} : ${euros(gp.lateBy)} à verser ce mois` });
  }
  const last = settings.lastBackupAt;
  if (transactions.length > 0 && (!last || daysInclusive(last.slice(0, 10), date) > 14)) {
    out.push({ kind: 'backup', tone: 'info', text: last ? 'Dernière sauvegarde il y a plus de 2 semaines' : 'Pense à sauvegarder tes données' });
  }
  return out;
}
