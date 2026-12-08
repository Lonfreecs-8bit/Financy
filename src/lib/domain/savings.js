import { parse } from './dates.js';
import { periodFor } from './budget.js';

const sum = (a) => a.reduce((s, x) => s + x, 0);

export function goalProgress(goal, transactions, date, startDay = 1) {
  const txs = transactions.filter((t) => t.type === 'saving' && t.goalId === goal.id);
  const saved = sum(txs.map((t) => t.amount));
  const left = Math.max(0, goal.target - saved);
  const ratio = goal.target > 0 ? Math.min(1, saved / goal.target) : 0;
  const done = saved >= goal.target && goal.target > 0;
  let monthsLeft = null, perMonth = null, late = false;
  const { start, end } = periodFor(date, startDay);
  const thisMonth = sum(txs.filter((t) => t.date >= start && t.date <= end).map((t) => t.amount));
  if (goal.targetDate && !done) {
    const a = parse(date), b = parse(goal.targetDate);
    monthsLeft = Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1);
    perMonth = Math.ceil((left + thisMonth) / monthsLeft);
    late = thisMonth < perMonth;
  }
  return { saved, left, ratio, done, monthsLeft, perMonth, thisMonth, late, lateBy: late ? perMonth - thisMonth : 0 };
}
