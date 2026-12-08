<script>
  import Sheet from '../ui/Sheet.svelte';
  import { app, save, toast } from '../state.svelte.js';
  let { id = null, close } = $props();
  const orig = id ? app.categories.find((c) => c.id === id) : null;
  const ICONS = ['🛒', '☕', '🍔', '🍕', '🚲', '🚇', '🏠', '🔁', '💊', '📚', '🎟️', '🎮', '🎵', '🛍️', '👕', '💶', '🎁', '✈️', '🏋️', '📱', '💡', '🐾', '🍺', '✳️'];
  const COLORS = ['#7FB3FF', '#FFB86B', '#6BE4FF', '#B79CFF', '#FF8FD0', '#5CE1B0', '#FFE16B', '#FF7A6B', '#C3A6FF', '#A0A8C0'];
  let f = $state(orig ? { ...orig } : { name: '', icon: '✳️', color: COLORS[0], order: app.categories.length, archived: false, useCount: 0 });

  async function submit(e) {
    e.preventDefault();
    if (!f.name.trim()) return toast('Donne un nom');
    await save('categories', { ...f, name: f.name.trim() });
    close();
  }
  async function archive() {
    await save('categories', { ...orig, archived: !orig.archived });
    close();
    toast(orig.archived ? 'Catégorie réactivée' : 'Catégorie archivée (l’historique est conservé)');
  }
</script>

<Sheet onclose={close} title={orig ? 'Catégorie' : 'Nouvelle catégorie'}>
  <form class="stack" onsubmit={submit}>
    <label class="field"><span>Nom</span><input bind:value={f.name} /></label>
    <div class="field"><span>Icône</span>
      <div class="grid">{#each ICONS as i}<button type="button" class="ic" class:on={f.icon === i} onclick={() => (f.icon = i)}>{i}</button>{/each}</div></div>
    <div class="field"><span>Couleur</span>
      <div class="row" style="flex-wrap:wrap">{#each COLORS as c}<button type="button" class="sw" class:on={f.color === c} style="background:{c}" aria-label={c} onclick={() => (f.color = c)}></button>{/each}</div></div>
    <div class="row between">
      {#if orig}<button type="button" class="btn small" onclick={archive}>{orig.archived ? 'Réactiver' : 'Archiver'}</button>{:else}<span></span>{/if}
      <button class="btn primary">Enregistrer</button>
    </div>
  </form>
</Sheet>

<style>
  .grid { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
  .ic { aspect-ratio: 1; border-radius: 10px; font-size: 20px; background: rgba(255, 255, 255, 0.05); border: 1px solid transparent; }
  .ic.on { border-color: var(--accent); background: rgba(255, 255, 255, 0.12); }
  .sw { width: 28px; height: 28px; border-radius: 50%; border: 2px solid transparent; }
  .sw.on { border-color: #fff; }
</style>
