<script>
  import Money from './Money.svelte';
  import { app, calc } from '../state.svelte.js';
  let { tx } = $props();
  const cat = $derived(calc.cat(tx.categoryId));
  const goal = $derived(tx.goalId ? app.goals.find((g) => g.id === tx.goalId) : null);
  const plan = $derived(tx.planId ? app.plans.find((p) => p.id === tx.planId) : null);
  const rec = $derived(tx.recurringId ? app.recurrings.find((r) => r.id === tx.recurringId) : null);
  const title = $derived(tx.note || rec?.label || (tx.type === 'saving' ? `Épargne · ${goal?.name || 'objectif'}` : cat.name));
  const sub = $derived([plan && `Pour ${plan.title}`, (tx.note || rec) && cat.name].filter(Boolean).join(' · '));
</script>

<button class="tx" onclick={() => (app.sheet = { kind: 'edit', id: tx.id })}>
  <span class="icon-dot" style="background:{tx.type === 'saving' ? (goal?.color || '#5CE1B0') : cat.color}26">{tx.type === 'saving' ? '◎' : cat.icon}</span>
  <span class="t"><b>{title}</b>{#if sub}<small>{sub}</small>{/if}</span>
  <Money cents={tx.type === 'income' ? tx.amount : -tx.amount} sign class={tx.type === 'income' ? 'mint' : tx.type === 'saving' ? 'sav' : ''} />
</button>

<style>
  .tx { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 6px; border-radius: 14px; text-align: left; transition: background 0.15s; }
  .tx:hover { background: rgba(255, 255, 255, 0.05); }
  .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .t b { font-weight: 550; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .t small { color: var(--text-3); font-size: 12.5px; }
  .tx :global(.sav) { color: var(--accent); }
</style>
