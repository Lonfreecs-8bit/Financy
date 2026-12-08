<script>
  import Sheet from '../ui/Sheet.svelte';
  import Money from '../ui/Money.svelte';
  import { app, calc, save, remove, toast } from '../state.svelte.js';
  import { toCents, centsToInput } from '../domain/money.js';
  import { schedule } from '../domain/commitments.js';
  import { fmtShort } from '../domain/dates.js';
  let { id = null, close } = $props();
  const orig = id ? app.installments.find((x) => x.id === id) : null;
  const shop = app.categories.find((c) => c.name === 'Shopping');
  let f = $state(orig ? { ...orig, totalStr: centsToInput(orig.total) } :
    { label: '', provider: '', totalStr: '', count: 4, firstDate: app.date, everyDays: 0, categoryId: shop?.id || null });
  const preview = $derived.by(() => {
    const total = toCents(f.totalStr);
    return total > 0 ? schedule({ ...f, total, count: +f.count, everyDays: +f.everyDays }) : [];
  });
  async function submit(e) {
    e.preventDefault();
    const total = toCents(f.totalStr);
    if (!f.label.trim()) return toast('Donne un nom à l’achat');
    if (!total || Number.isNaN(total)) return toast('Montant invalide');
    const { totalStr, ...rest } = f;
    await save('installments', { ...rest, label: f.label.trim(), total, count: +f.count, everyDays: +f.everyDays });
    close(); toast(orig ? 'Paiement modifié' : `Échéancier en ${f.count}x créé`);
  }
  async function del() { await remove('installments', orig.id); close(); toast('Paiement supprimé'); }
</script>

<Sheet onclose={close} title={orig ? 'Paiement en plusieurs fois' : 'Nouveau paiement fractionné'}>
  <form class="stack" onsubmit={submit}>
    <div class="row">
      <label class="field" style="flex:2"><span>Achat</span><input bind:value={f.label} placeholder="Casque, vélo…" /></label>
      <label class="field" style="flex:1"><span>Via</span><input bind:value={f.provider} placeholder="Klarna, Alma…" /></label>
    </div>
    <div class="row">
      <label class="field" style="flex:1"><span>Montant total (€)</span><input inputmode="decimal" bind:value={f.totalStr} /></label>
      <label class="field" style="flex:1"><span>En</span>
        <select bind:value={f.count}>{#each [2, 3, 4, 5, 6, 10, 12] as n}<option value={n}>{n} fois</option>{/each}</select></label>
    </div>
    <div class="row">
      <label class="field" style="flex:1"><span>1re échéance</span><input type="date" bind:value={f.firstDate} /></label>
      <label class="field" style="flex:1"><span>Rythme</span>
        <select bind:value={f.everyDays}><option value={0}>Chaque mois</option><option value={30}>Tous les 30 jours</option><option value={14}>Toutes les 2 semaines</option></select></label>
    </div>
    <label class="field"><span>Catégorie</span>
      <select bind:value={f.categoryId}>{#each calc.activeCategories as c}<option value={c.id}>{c.icon} {c.name}</option>{/each}</select></label>
    {#if preview.length}
      <div class="sched">{#each preview as e}<div class:past={e.date <= app.date}><span>{e.index + 1}. {fmtShort(e.date)}</span><Money cents={e.amount} /></div>{/each}</div>
    {/if}
    <div class="row between">
      {#if orig}<button type="button" class="btn danger" onclick={del}>Supprimer</button>{:else}<span></span>{/if}
      <button class="btn primary">Enregistrer</button>
    </div>
  </form>
</Sheet>

<style>
  .sched { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 6px; }
  .sched div { display: flex; justify-content: space-between; padding: 8px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.05); font-size: 13px; }
  .sched .past { opacity: 0.5; text-decoration: line-through; }
</style>
