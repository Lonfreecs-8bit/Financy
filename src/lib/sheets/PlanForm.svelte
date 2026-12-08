<script>
  import Sheet from '../ui/Sheet.svelte';
  import Money from '../ui/Money.svelte';
  import { app, calc, save, remove, toast } from '../state.svelte.js';
  import { toCents, centsToInput } from '../domain/money.js';
  import { fmtDay } from '../domain/dates.js';
  let { id = null, date = null, close } = $props();
  const orig = id ? app.plans.find((p) => p.id === id) : null;
  const loisirs = app.categories.find((c) => c.name === 'Loisirs');
  let f = $state(orig ? { ...orig, budgetStr: centsToInput(orig.budget) } :
    { title: '', date: date || app.date, budgetStr: '', categoryId: loisirs?.id || null, note: '', status: 'planned' });
  const linked = $derived(orig ? app.transactions.filter((t) => t.planId === orig.id) : []);
  const linkedSum = $derived(linked.reduce((s, t) => s + t.amount, 0));

  async function submit(e) {
    e.preventDefault();
    const budget = f.budgetStr === '' ? 0 : toCents(f.budgetStr);
    if (!f.title.trim()) return toast('Donne un nom à l’activité');
    if (Number.isNaN(budget)) return toast('Budget invalide');
    const { budgetStr, ...rest } = f;
    await save('plans', { ...rest, title: f.title.trim(), budget });
    close();
    toast(orig ? 'Activité modifiée' : `Activité prévue le ${fmtDay(f.date)}`);
  }
  async function setStatus(status) { await save('plans', { ...orig, status }); close(); toast(status === 'done' ? 'Activité faite' : 'Activité annulée'); }
  async function del() { await remove('plans', orig.id); close(); toast('Activité supprimée'); }
</script>

<Sheet onclose={close} title={orig ? 'Activité' : 'Nouvelle activité'}>
  <form class="stack" onsubmit={submit}>
    <label class="field"><span>Quoi ?</span><input bind:value={f.title} placeholder="Ciné, resto, week-end…" autofocus /></label>
    <div class="row">
      <label class="field" style="flex:1"><span>Date</span><input type="date" bind:value={f.date} /></label>
      <label class="field" style="flex:1"><span>Budget prévu (€)</span><input inputmode="decimal" bind:value={f.budgetStr} placeholder="0" /></label>
    </div>
    <label class="field"><span>Catégorie</span>
      <select bind:value={f.categoryId}>{#each calc.activeCategories as c}<option value={c.id}>{c.icon} {c.name}</option>{/each}</select></label>
    <label class="field"><span>Note</span><input bind:value={f.note} placeholder="Facultatif" /></label>
    {#if orig}
      <div class="card" style="padding:14px">
        <div class="row between"><span class="muted">Dépensé pour l’activité</span><b><Money cents={linkedSum} /> / <Money cents={orig.budget} /></b></div>
        {#if linkedSum > orig.budget}<p class="alert" style="margin:6px 0 0">Budget dépassé de <Money cents={linkedSum - orig.budget} /></p>{/if}
      </div>
      {#if orig.status === 'planned'}
        <div class="row">
          <button type="button" class="btn block" onclick={() => { close(); app.sheet = { kind: 'add', planId: orig.id }; }}>+ Dépense liée</button>
          <button type="button" class="btn block" onclick={() => setStatus('done')}>✓ Faite</button>
        </div>
      {/if}
    {/if}
    <div class="row between">
      {#if orig}
        <div class="row">
          <button type="button" class="btn danger small" onclick={del}>Supprimer</button>
          {#if orig.status === 'planned'}<button type="button" class="btn small" onclick={() => setStatus('cancelled')}>Annuler l’activité</button>
          {:else}<button type="button" class="btn small" onclick={() => setStatus('planned')}>Rouvrir</button>{/if}
        </div>
      {:else}<span></span>{/if}
      <button class="btn primary">{orig ? 'Enregistrer' : 'Planifier'}</button>
    </div>
  </form>
</Sheet>
