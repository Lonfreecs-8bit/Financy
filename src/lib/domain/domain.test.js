import { describe, it, expect } from 'vitest';
import { periodFor, computeBudget } from './budget.js';
import { occurrencesIn } from './recurrence.js';
import { goalProgress } from './savings.js';
import { computeStreak } from './streak.js';
import { toCents } from './money.js';
import { mergeData } from '../db/backup.js';

describe('périodes', () => {
  it('mois calendaire', () => expect(periodFor('2026-12-08', 1)).toEqual({ start: '2026-12-01', end: '2026-12-31' }));
  it('début le 5, avant le 5', () => expect(periodFor('2026-12-03', 5)).toEqual({ start: '2026-11-05', end: '2026-12-04' }));
  it('début le 5, après', () => expect(periodFor('2026-12-08', 5)).toEqual({ start: '2026-12-05', end: '2027-01-04' }));
  it('début le 31 en février', () => expect(periodFor('2027-02-28', 31)).toEqual({ start: '2027-02-28', end: '2027-03-30' }));
  it('passage d’année', () => expect(periodFor('2027-01-02', 5)).toEqual({ start: '2026-12-05', end: '2027-01-04' }));
});

describe('récurrents', () => {
  it('mensuel au 31 tronqué', () => {
    expect(occurrencesIn({ rule: { freq: 'monthly', day: 31 } }, '2027-02-01', '2027-03-31')).toEqual(['2027-02-28', '2027-03-31']);
  });
  it('hebdo lundi', () => {
    expect(occurrencesIn({ rule: { freq: 'weekly', weekday: 1 } }, '2026-12-01', '2026-12-15')).toEqual(['2026-12-07', '2026-12-14']);
  });
});

describe('reste à vivre', () => {
  const base = {
    recurrings: [
      { id: 'r1', type: 'income', amount: 60000, rule: { freq: 'monthly', day: 5 } },
      { id: 'r2', type: 'expense', amount: 40000, rule: { freq: 'monthly', day: 10 } }
    ],
    plans: [{ id: 'p1', date: '2026-12-20', budget: 3000, status: 'planned' }],
    settings: { monthStartDay: 1, savingRulePct: 10 }
  };
  it('compte attendus, prévus et règle', () => {
    const b = computeBudget({ ...base, transactions: [{ type: 'expense', amount: 1250, date: '2026-12-02' }] }, '2026-12-02');
    // 600 - 12.50 - 400 - 30 - 60 (10 %) = 97.50
    expect(b.remaining).toBe(9750);
    expect(b.daysLeft).toBe(30);
    expect(b.perDay).toBe(325);
  });
  it('revenu reçu remplace l’attendu ; activité dépassée', () => {
    const tx = [
      { type: 'income', amount: 60000, date: '2026-12-05', recurringId: 'r1' },
      { type: 'expense', amount: 4500, date: '2026-12-20', planId: 'p1' },
      { type: 'saving', amount: 2000, date: '2026-12-06', goalId: 'g' }
    ];
    const b = computeBudget({ ...base, transactions: tx }, '2026-12-20');
    // 600 - 45 - 400 - 0 - 20 - 40 = 95
    expect(b.remaining).toBe(9500);
  });
});

describe('épargne et série', () => {
  it('rythme et retard', () => {
    const g = { id: 'g', target: 50000, targetDate: '2027-03-15' };
    const gp = goalProgress(g, [{ type: 'saving', goalId: 'g', amount: 10000, date: '2026-11-10' }], '2026-12-08');
    expect(gp.saved).toBe(10000);
    expect(gp.perMonth).toBe(10000);
    expect(gp.late).toBe(true);
  });
  it('série avec jour calme', () => {
    const s = computeStreak([{ date: '2026-12-07' }, { date: '2026-12-08' }], ['2026-12-06'], '2026-12-08');
    expect(s.count).toBe(3);
  });
  it('saisie de montant', () => {
    expect(toCents('12,5')).toBe(1250);
    expect(Number.isNaN(toCents('1,234'))).toBe(true);
  });
});

describe('fusion import', () => {
  it('le plus récent gagne', () => {
    const a = { transactions: [{ id: '1', amount: 1, updatedAt: '2026-01-01' }] };
    const b = { transactions: [{ id: '1', amount: 2, updatedAt: '2026-02-01' }, { id: '2', amount: 3, updatedAt: '2026-01-01' }] };
    expect(mergeData(a, b).transactions.map((t) => t.amount).sort()).toEqual([2, 3]);
  });
});

import { schedule } from './commitments.js';
describe('paiement en plusieurs fois', () => {
  it('4x mensuel, centimes sur la 1re', () => {
    const s = schedule({ total: 10001, count: 4, firstDate: '2026-12-31' });
    expect(s.map((e) => e.amount)).toEqual([2501, 2500, 2500, 2500]);
    expect(s.map((e) => e.date)).toEqual(['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31']);
  });
  it('réservé dans le reste à vivre', () => {
    const b = computeBudget({ transactions: [], installments: [{ id: 'i', total: 12000, count: 3, firstDate: '2026-12-01' }], settings: {} }, '2026-12-10');
    expect(b.remaining).toBe(-4000);
  });
});
