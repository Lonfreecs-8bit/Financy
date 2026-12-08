<script>
  import Sheet from '../ui/Sheet.svelte';
  import { app, calc, save, remove, toast } from '../state.svelte.js';
  import { toCents, centsToInput } from '../domain/money.js';
  let { id = null, type = 'expense', close, onsaved } = $props();
  const orig = id ? app.recurrings.find((r) => r.id === id) : null;
  const defCat = app.categories.find((c) => c.name === (type === 'income' ? 'Revenus' : 'Logement'));
  let f = $state(orig ? { ...orig, amountStr: centsToInput(orig.amount), rule: { ...orig.rule } } :
    { type, label: '', amountStr: '', categoryId: defCat?.id || null, rule: { freq: 'monthly', day: 5, weekday: 1, month: 0 }, startDate: app.date, endDate: '' });
  const WD = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MO = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  async function submit(e) {
    e.preventDefault();
    const amount = toCents(f.amountStr);
    if (!f.label.trim()) return toast('Donne un nom');
    if (!amount || Number.isNaN(amount)) return toast('Montant invalide');
    const { amountStr, ...rest } = f;
    const r = await save('recurrings', { ...rest, label: f.label.trim(), amount, endDate: f.endDate || null, rule: { ...f.rule, day: Number(f.rule.day), weekday: Number(f.rule.weekday), month: Number(f.rule.month) } });
    close();
    onsaved?.(r);
    if (!onsaved) toast(orig ? 'Récurrent modifié' : 'Récurrent ajouté');
  }
  async function del() { await remove('recurrings', orig.id); close(); toast('Récurrent supprimé'); }
</script>

<Sheet onclose={close} title={orig ? 'Récurrent' : f.type === 'income' ? 'Revenu récurrent' : 'Dépense récurrente'}>
  <form class="stack" onsubmit={submit}>
    <div class="row">
      <label class="field" style="flex:2"><span>Nom</span><input bind:value={f.label} placeholder={f.type === 'income' ? 'Bourse, virement…' : 'Loyer, Spotify…'} /></label>
      <label class="field" style="flex:1"><span>Montant (€)</span><input inputmode="decimal" bind:value={f.amountStr} /></label>
    </div>
    <div class="row">
      <label class="field" style="flex:1"><span>Fréquence</span>
        <select bind:value={f.rule.freq}><option value="monthly">Chaque mois</option><option value="weekly">Chaque semaine</option><option value="yearly">Chaque année</option></select></label>
      {#if f.rule.freq === 'weekly'}
        <label class="field" style="flex:1"><span>Le</span><select bind:value={f.rule.weekday}>{#each WD as w, i}<option value={i}>{w}</option>{/each}</select></label>
      {:else}
        <label class="field" style="flex:1"><span>Le</span><select bind:value={f.rule.day}>{#each Array(31) as _, i}<option value={i + 1}>{i + 1}</option>{/each}</select></label>
        {#if f.rule.freq === 'yearly'}<label class="field" style="flex:1"><span>Mois</span><select bind:value={f.rule.month}>{#each MO as m, i}<option value={i}>{m}</option>{/each}</select></label>{/if}
      {/if}
    </div>
    <label class="field"><span>Catégorie</span>
      <select bind:value={f.categoryId}>{#each calc.activeCategories as c}<option value={c.id}>{c.icon} {c.name}</option>{/each}</select></label>
    <div class="row">
      <label class="field" style="flex:1"><span>À partir du</span><input type="date" bind:value={f.startDate} /></label>
      <label class="field" style="flex:1"><span>Jusqu’au (facultatif)</span><input type="date" bind:value={f.endDate} /></label>
    </div>
    <div class="row between">
      {#if orig}<button type="button" class="btn danger" onclick={del}>Supprimer</button>{:else}<span></span>{/if}
      <button class="btn primary">Enregistrer</button>
    </div>
  </form>
</Sheet>
