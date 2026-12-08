<script>
  import Sheet from '../ui/Sheet.svelte';
  import Money from '../ui/Money.svelte';
  import { app, calc, addTransaction, toast } from '../state.svelte.js';
  import { euros } from '../domain/money.js';
  let { income, close } = $props();
  const goals = $derived(app.goals.filter((g) => !g.archived && !calc.goal(g).done));
  const amount = Math.round((income * app.settings.savingRulePct) / 100);
  let goalId = $state(app.goals.find((g) => !g.archived)?.id);

  async function ok() {
    await addTransaction({ type: 'saving', amount, goalId, date: app.date, categoryId: null, note: 'Règle d’épargne' });
    close();
    const g = app.goals.find((x) => x.id === goalId);
    if (g && calc.goal(g).done) { app.celebrate++; toast(`Objectif « ${g.name} » atteint !`); }
    else toast(`${euros(amount)} mis de côté`);
  }
</script>

<Sheet onclose={close} title="Mettre de côté ?">
  <div class="stack">
    <p style="margin:0" class="muted">Ta règle : {app.settings.savingRulePct} % de chaque revenu.</p>
    <div style="font-size:40px;font-weight:650;text-align:center"><Money cents={amount} /></div>
    {#if goals.length > 1}
      <div class="row" style="flex-wrap:wrap;justify-content:center">
        {#each goals as g}<button class="chip" class:on={goalId === g.id} onclick={() => (goalId = g.id)}>{g.name}</button>{/each}
      </div>
    {:else if goals[0]}<p style="text-align:center;margin:0">vers <b>{goals[0].name}</b></p>{/if}
    <div class="row"><button class="btn block" onclick={close}>Plus tard</button><button class="btn primary block" onclick={ok}>Verser</button></div>
  </div>
</Sheet>
