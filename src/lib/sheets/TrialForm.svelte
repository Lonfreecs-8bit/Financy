<script>
  import Sheet from '../ui/Sheet.svelte';
  import { app, save, remove, toast } from '../state.svelte.js';
  import { toCents, centsToInput } from '../domain/money.js';
  import { trialEnd } from '../domain/commitments.js';
  import { fmtDay, parse } from '../domain/dates.js';
  let { id = null, close } = $props();
  const orig = id ? app.trials.find((x) => x.id === id) : null;
  let f = $state(orig ? { ...orig, priceStr: centsToInput(orig.price) } : { label: '', startDate: app.date, days: 30, priceStr: '', status: 'active' });
  const end = $derived(f.startDate ? trialEnd({ ...f, days: +f.days || 0 }) : null);
  async function submit(e) {
    e.preventDefault();
    const price = f.priceStr === '' ? 0 : toCents(f.priceStr);
    if (!f.label.trim()) return toast('Quel service ?');
    if (Number.isNaN(price)) return toast('Prix invalide');
    const { priceStr, ...rest } = f;
    await save('trials', { ...rest, label: f.label.trim(), days: +f.days, price });
    close(); toast(`Rappel 2 jours avant le prélèvement du ${fmtDay(end)}`);
  }
  async function cancelled() { await save('trials', { ...orig, status: 'cancelled' }); close(); toast('Noté : résilié à temps 👌'); }
  async function keep() {
    await save('trials', { ...orig, status: 'kept' });
    const abo = app.categories.find((c) => c.name === 'Abonnements');
    const e = trialEnd(orig);
    await save('recurrings', { type: 'expense', label: orig.label, amount: orig.price, categoryId: abo?.id, rule: { freq: 'monthly', day: parse(e).getDate() }, startDate: e, endDate: null });
    close(); toast('Ajouté à tes récurrents');
  }
  async function del() { await remove('trials', orig.id); close(); }
</script>

<Sheet onclose={close} title={orig ? 'Essai gratuit' : 'Nouvel essai gratuit'}>
  <form class="stack" onsubmit={submit}>
    <label class="field"><span>Service</span><input bind:value={f.label} placeholder="Netflix, Duolingo Max…" /></label>
    <div class="row">
      <label class="field" style="flex:1"><span>Début</span><input type="date" bind:value={f.startDate} /></label>
      <label class="field" style="flex:1"><span>Durée</span>
        <select bind:value={f.days}>{#each [3, 7, 14, 30, 60, 90] as d}<option value={d}>{d} jours</option>{/each}</select></label>
    </div>
    <label class="field"><span>Prix ensuite (€/mois)</span><input inputmode="decimal" bind:value={f.priceStr} placeholder="9,99" /></label>
    {#if end}<p class="muted" style="margin:0">Premier prélèvement le <b>{fmtDay(end)}</b>. Rappel 2 jours avant.</p>{/if}
    {#if orig?.status === 'active'}
      <div class="row"><button type="button" class="btn block" onclick={cancelled}>✓ Résilié</button><button type="button" class="btn block" onclick={keep}>Je le garde</button></div>
    {/if}
    <div class="row between">
      {#if orig}<button type="button" class="btn danger small" onclick={del}>Supprimer</button>{:else}<span></span>{/if}
      <button class="btn primary">Enregistrer</button>
    </div>
  </form>
</Sheet>
