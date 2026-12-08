<script>
  import Sheet from '../ui/Sheet.svelte';
  import AmountInput from '../ui/AmountInput.svelte';
  import Money from '../ui/Money.svelte';
  import { app, calc, addTransaction, remove, toast } from '../state.svelte.js';
  import { toCents, euros } from '../domain/money.js';

  let { type: initialType = 'expense', planId = null, goalId = null, recurring = null, close } = $props();
  let type = $state(initialType);
  let amount = $state(recurring ? String(recurring.rec.amount / 100).replace('.', ',') : '');
  let linkPlan = $state(planId);
  let shake = $state(false);

  const cents = $derived(toCents(amount));
  const todaysPlans = $derived(app.plans.filter((p) => p.status === 'planned' && p.date === app.date));
  const cats = $derived(
    type === 'income'
      ? [...calc.quickCategories].sort((a, b) => (b.name === 'Revenus') - (a.name === 'Revenus'))
      : calc.quickCategories.filter((c) => c.name !== 'Revenus')
  );
  const goals = $derived(app.goals.filter((g) => !g.archived));

  function invalid() {
    if (!cents || cents <= 0 || Number.isNaN(cents)) {
      shake = true; setTimeout(() => (shake = false), 400);
      return true;
    }
    return false;
  }

  async function commit(extra) {
    if (invalid()) return;
    const tx = await addTransaction({
      type, amount: cents, date: app.date, note: '',
      planId: type === 'expense' ? linkPlan : null,
      recurringId: recurring?.rec.id || null,
      ...extra
    });
    close();
    if (type === 'saving') {
      const g = app.goals.find((x) => x.id === tx.goalId);
      if (g && calc.goal(g).done) { app.celebrate++; toast(`Objectif « ${g.name} » atteint !`); return; }
    }
    const actions = [
      { label: 'Modifier', run: () => (app.sheet = { kind: 'edit', id: tx.id }) },
      { label: 'Annuler', run: () => remove('transactions', tx.id) }
    ];
    toast(type === 'expense' ? `Dépense de ${euros(cents)} ajoutée` : `${type === 'income' ? 'Revenu' : 'Versement'} de ${euros(cents)} ajouté`, actions);
    if (type === 'income' && app.settings.savingRulePct > 0 && goals.length) {
      setTimeout(() => (app.sheet = { kind: 'rule', income: cents }), 350);
    }
  }
</script>

<Sheet onclose={close} title="">
  <div class="seg" role="tablist">
    {#each [['expense', 'Dépense'], ['income', 'Revenu'], ['saving', 'Épargne']] as [k, l]}
      <button role="tab" aria-selected={type === k} class:on={type === k} onclick={() => (type = k)}>{l}</button>
    {/each}
  </div>

  <div class:shake>
    <AmountInput bind:value={amount} onenter={() => cats[0] && type !== 'saving' && commit({ categoryId: cats[0].id })} />
  </div>

  {#if recurring}
    <p class="hint">Pour : <b>{recurring.rec.label}</b></p>
  {/if}

  {#if type === 'expense' && todaysPlans.length}
    <div class="plans">
      {#each todaysPlans as p}
        <button class="chip" class:on={linkPlan === p.id} onclick={() => (linkPlan = linkPlan === p.id ? null : p.id)}>
          Pour : {p.title} · <Money cents={p.budget} round />
        </button>
      {/each}
    </div>
  {/if}

  {#if type === 'saving'}
    {#if goals.length}
      <div class="grid">
        {#each goals as g}
          <button class="cat" onclick={() => commit({ goalId: g.id, categoryId: null })}>
            <span class="icon-dot" style="background:{g.color}26;color:{g.color}">◎</span>
            <span>{g.name}</span>
          </button>
        {/each}
      </div>
    {:else}
      <div class="empty"><p>Crée d'abord un objectif d'épargne.</p>
        <button class="btn primary" onclick={() => (app.sheet = { kind: 'goal' })}>Nouvel objectif</button></div>
    {/if}
  {:else}
    <div class="grid">
      {#each cats as c (c.id)}
        <button class="cat" onclick={() => commit({ categoryId: c.id })}>
          <span class="icon-dot" style="background:{c.color}26">{c.icon}</span>
          <span>{c.name}</span>
        </button>
      {/each}
    </div>
  {/if}
</Sheet>

<style>
  .seg { display: flex; background: rgba(255, 255, 255, 0.06); border-radius: 999px; padding: 4px; margin: 0 auto 6px; width: fit-content; }
  .seg button { padding: 7px 16px; border-radius: 999px; font-size: 14px; font-weight: 600; color: var(--text-2); transition: all 0.2s var(--ease); }
  .seg button.on { background: rgba(255, 255, 255, 0.14); color: var(--text); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
  .cat {
    display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 6px;
    border-radius: 16px; background: rgba(255, 255, 255, 0.04); border: 1px solid var(--line);
    font-size: 12.5px; font-weight: 500; transition: transform 0.12s var(--ease), background 0.15s;
  }
  .cat:hover { background: rgba(255, 255, 255, 0.09); }
  .cat:active { transform: scale(0.94); }
  .plans { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-bottom: 14px; }
  .hint { text-align: center; margin: -6px 0 12px; color: var(--text-2); }
  .shake { animation: shake 0.35s; }
  @keyframes shake { 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
</style>
