<script>
  import Sheet from '../ui/Sheet.svelte';
  import { app, calc, save, remove, toast } from '../state.svelte.js';
  import { toCents, centsToInput } from '../domain/money.js';
  let { id, close } = $props();
  const orig = app.transactions.find((t) => t.id === id);
  let f = $state(orig ? { ...orig, amountStr: centsToInput(orig.amount) } : null);
  const plans = $derived(app.plans.filter((p) => p.status !== 'cancelled').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30));

  async function submit(e) {
    e.preventDefault();
    const amount = toCents(f.amountStr);
    if (!amount || Number.isNaN(amount)) return toast('Montant invalide');
    const { amountStr, ...rest } = f;
    await save('transactions', { ...rest, amount });
    close();
    toast('Modifié');
  }
  async function del() {
    const backup = { ...orig };
    await remove('transactions', id);
    close();
    toast('Supprimé', { label: 'Annuler', run: () => save('transactions', backup) });
  }
</script>

{#if f}
<Sheet onclose={close} title="Modifier">
  <form class="stack" onsubmit={submit}>
    <div class="row">
      <label class="field" style="flex:1"><span>Montant (€)</span><input inputmode="decimal" bind:value={f.amountStr} /></label>
      <label class="field" style="flex:1"><span>Date</span><input type="date" bind:value={f.date} /></label>
    </div>
    <label class="field"><span>Type</span>
      <select bind:value={f.type}><option value="expense">Dépense</option><option value="income">Revenu</option><option value="saving">Épargne</option></select>
    </label>
    {#if f.type === 'saving'}
      <label class="field"><span>Objectif</span>
        <select bind:value={f.goalId}>{#each app.goals as g}<option value={g.id}>{g.name}</option>{/each}</select></label>
    {:else}
      <label class="field"><span>Catégorie</span>
        <select bind:value={f.categoryId}>{#each calc.activeCategories as c}<option value={c.id}>{c.icon} {c.name}</option>{/each}</select></label>
    {/if}
    {#if f.type === 'expense'}
      <label class="field"><span>Activité liée</span>
        <select bind:value={f.planId}><option value={null}>Aucune</option>{#each plans as p}<option value={p.id}>{p.title} · {p.date}</option>{/each}</select></label>
    {/if}
    <label class="field"><span>Note</span><input bind:value={f.note} placeholder="Facultatif" /></label>
    <div class="row between">
      <button type="button" class="btn danger" onclick={del}>Supprimer</button>
      <button class="btn primary">Enregistrer</button>
    </div>
  </form>
</Sheet>
{/if}
