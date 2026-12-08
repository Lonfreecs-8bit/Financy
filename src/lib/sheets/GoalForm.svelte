<script>
  import Sheet from '../ui/Sheet.svelte';
  import { app, save, remove, toast } from '../state.svelte.js';
  import { toCents, centsToInput } from '../domain/money.js';
  let { id = null, close, onsaved } = $props();
  const orig = id ? app.goals.find((g) => g.id === id) : null;
  const COLORS = ['#5CE1B0', '#7FA8FF', '#B79CFF', '#FFB86B', '#FF8FD0', '#6BE4FF'];
  let f = $state(orig ? { ...orig, targetStr: centsToInput(orig.target) } :
    { name: '', targetStr: '', targetDate: '', color: COLORS[app.goals.length % COLORS.length], archived: false });

  async function submit(e) {
    e.preventDefault();
    const target = toCents(f.targetStr);
    if (!f.name.trim()) return toast('Donne un nom à l’objectif');
    if (!target || Number.isNaN(target)) return toast('Montant cible invalide');
    const { targetStr, ...rest } = f;
    const g = await save('goals', { ...rest, name: f.name.trim(), target, targetDate: f.targetDate || null });
    close();
    onsaved?.(g);
    if (!onsaved) toast(orig ? 'Objectif modifié' : 'Objectif créé');
  }
  async function del() {
    if (!confirm('Supprimer cet objectif ? Les versements resteront dans l’historique.')) return;
    await remove('goals', orig.id); close(); toast('Objectif supprimé');
  }
</script>

<Sheet onclose={close} title={orig ? 'Objectif' : 'Nouvel objectif'}>
  <form class="stack" onsubmit={submit}>
    <label class="field"><span>Nom</span><input bind:value={f.name} placeholder="Vélo de course" /></label>
    <div class="row">
      <label class="field" style="flex:1"><span>Montant cible (€)</span><input inputmode="decimal" bind:value={f.targetStr} placeholder="500" /></label>
      <label class="field" style="flex:1"><span>Pour quand ? (facultatif)</span><input type="date" bind:value={f.targetDate} /></label>
    </div>
    <div class="field"><span>Couleur</span>
      <div class="row">{#each COLORS as c}<button type="button" class="sw" class:on={f.color === c} style="background:{c}" aria-label={c} onclick={() => (f.color = c)}></button>{/each}</div>
    </div>
    <div class="row between">
      {#if orig}<div class="row"><button type="button" class="btn danger small" onclick={del}>Supprimer</button>
        <button type="button" class="btn small" onclick={() => (f.archived = !f.archived)}>{f.archived ? 'Désarchiver' : 'Archiver'}</button></div>{:else}<span></span>{/if}
      <button class="btn primary">{orig ? 'Enregistrer' : 'Créer'}</button>
    </div>
  </form>
</Sheet>

<style>
  .sw { width: 30px; height: 30px; border-radius: 50%; border: 2px solid transparent; }
  .sw.on { border-color: #fff; box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.2); }
</style>
