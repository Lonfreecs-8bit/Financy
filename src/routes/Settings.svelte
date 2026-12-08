<script>
  import Money from '../lib/ui/Money.svelte';
  import { app, calc, setSettings, save, remove, toast, exportData, readImport, applyImport, resetAll } from '../lib/state.svelte.js';
  import { THEMES, PINTEREST, compressImage, dominantAccent } from '../lib/bg/themes.js';
  import { fmtShort, fmtNumeric } from '../lib/domain/dates.js';

  let importData = $state(null);
  let fileInput = $state(), imgInput = $state();
  const sortedCats = $derived([...app.categories].sort((a, b) => a.archived - b.archived || a.order - b.order));
  const customUrls = $derived(Object.fromEntries(app.backgrounds.map((b) => [b.id, URL.createObjectURL(b.blob)])));

  async function onImport(e) {
    const f = e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!f) return;
    try { importData = await readImport(f); } catch (err) { toast(err.message); }
  }
  async function doImport(mode) {
    await applyImport(importData, mode);
    importData = null;
    toast(mode === 'merge' ? 'Données fusionnées' : 'Données restaurées');
  }
  async function onImage(e) {
    const f = e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!f) return;
    const blob = await compressImage(f);
    const url = URL.createObjectURL(blob);
    const accent = await dominantAccent(url);
    URL.revokeObjectURL(url);
    const bg = await save('backgrounds', { name: f.name, blob, accent });
    await setSettings({ bgId: bg.id });
    toast('Fond ajouté');
  }
  async function delBg(b) {
    if (app.settings.bgId === b.id) await setSettings({ bgId: 'abysse' });
    await remove('backgrounds', b.id);
  }
  async function move(c, dir) {
    const list = sortedCats.filter((x) => !x.archived);
    const i = list.indexOf(c), j = i + dir;
    if (j < 0 || j >= list.length) return;
    const other = list[j];
    await save('categories', { ...c, order: other.order });
    await save('categories', { ...other, order: c.order });
  }
  function reset() {
    if (confirm('Effacer toutes les données de Financy sur cet appareil ? Fais une sauvegarde avant.') && confirm('Vraiment tout effacer ?')) resetAll();
  }
</script>

<header><h1>Réglages</h1></header>

<section class="card stack">
  <h2>Fond</h2>
  <div class="bgs">
    {#each THEMES as t}
      <button class="bgc" class:on={app.settings.bgId === t.id} onclick={() => setSettings({ bgId: t.id })}
        style="background:radial-gradient(circle at 30% 80%, {t.blobs[0][0]}, transparent 60%), radial-gradient(circle at 80% 30%, {t.blobs[1][0]}, transparent 55%), {t.base}">
        <span>{t.name}</span></button>
    {/each}
    {#each PINTEREST as p}
      <button class="bgc" class:on={app.settings.bgId === p.id} onclick={() => setSettings({ bgId: p.id })}
        style="background-image:url('{import.meta.env.BASE_URL + p.src}')"><span>{p.name}</span></button>
    {/each}
    {#each app.backgrounds as b (b.id)}
      <div class="bgc custom" class:on={app.settings.bgId === b.id} style="background-image:url('{customUrls[b.id]}')">
        <button class="pick" onclick={() => setSettings({ bgId: b.id })} aria-label="Choisir ce fond"></button>
        <button class="del" onclick={() => delBg(b)} aria-label="Supprimer ce fond">✕</button>
      </div>
    {/each}
    <button class="bgc add" onclick={() => imgInput.click()}><span>+ Importer</span></button>
    <input type="file" accept="image/*" hidden bind:this={imgInput} onchange={onImage} />
  </div>
  <label class="row between toggle"><span>Fond statique <small class="muted">(économise la batterie)</small></span>
    <input type="checkbox" checked={app.settings.staticBg} onchange={(e) => setSettings({ staticBg: e.currentTarget.checked })} /></label>
  <label class="row between toggle"><span>Mode discret <small class="muted">(masque les montants · touche D)</small></span>
    <input type="checkbox" checked={app.settings.discreetMode} onchange={(e) => setSettings({ discreetMode: e.currentTarget.checked })} /></label>
</section>

<section class="card stack">
  <h2>Budget</h2>
  <label class="row between"><span>Le mois commence le</span>
    <select style="width:auto" value={app.settings.monthStartDay} onchange={(e) => setSettings({ monthStartDay: +e.currentTarget.value })}>
      {#each Array(28) as _, i}<option value={i + 1}>{i + 1}{i === 0 ? 'er' : ''}</option>{/each}
    </select></label>
  <div class="row between"><span>Solde de départ</span>
    <span class="muted"><Money cents={app.settings.startingBalance} />{app.settings.startingBalanceDate ? ` au ${fmtNumeric(app.settings.startingBalanceDate)}` : ''} · estimé aujourd’hui : <Money cents={calc.balance} /></span></div>
  <button class="btn small" style="align-self:flex-start" onclick={() => (app.sheet = { kind: 'balance' })}>Modifier le solde</button>
</section>

<section class="card stack">
  <div class="row between"><h2>Récurrents</h2>
    <div class="row"><button class="btn small" onclick={() => (app.sheet = { kind: 'recurring', type: 'income' })}>+ Revenu</button>
      <button class="btn small" onclick={() => (app.sheet = { kind: 'recurring', type: 'expense' })}>+ Dépense</button></div></div>
  {#each app.recurrings as r (r.id)}
    <button class="line" onclick={() => (app.sheet = { kind: 'recurring', id: r.id })}>
      <span>{calc.cat(r.categoryId).icon} {r.label}</span>
      <span class="muted">{r.rule.freq === 'weekly' ? 'chaque semaine' : r.rule.freq === 'yearly' ? 'chaque année' : `le ${r.rule.day} du mois`}</span>
      <Money cents={r.type === 'income' ? r.amount : -r.amount} sign class={r.type === 'income' ? 'mint' : ''} />
    </button>
  {:else}<p class="muted" style="margin:0">Ajoute ta bourse, ton loyer, tes abonnements : ils seront déduits automatiquement.</p>{/each}
</section>

<section class="card stack">
  <div class="row between"><h2>Catégories</h2><button class="btn small" onclick={() => (app.sheet = { kind: 'category' })}>+ Catégorie</button></div>
  <div>
    {#each sortedCats as c (c.id)}
      <div class="line cat" class:arch={c.archived}>
        <button class="name" onclick={() => (app.sheet = { kind: 'category', id: c.id })}><span class="icon-dot" style="background:{c.color}26;width:30px;height:30px">{c.icon}</span>{c.name}{c.archived ? ' (archivée)' : ''}</button>
        {#if !c.archived}<span class="row"><button class="mv" onclick={() => move(c, -1)} aria-label="Monter">↑</button><button class="mv" onclick={() => move(c, 1)} aria-label="Descendre">↓</button></span>{/if}
      </div>
    {/each}
  </div>
</section>

<section class="card stack">
  <h2>Sauvegarde</h2>
  <p class="muted" style="margin:0">Tes données restent sur cet appareil. Exporte-les régulièrement (Safari peut effacer le stockage d’une app peu ouverte) et pour passer de l’iPad au PC.
    {app.settings.lastBackupAt ? `Dernière sauvegarde : ${fmtShort(app.settings.lastBackupAt.slice(0, 10))}.` : 'Aucune sauvegarde pour l’instant.'}</p>
  <div class="row" style="flex-wrap:wrap">
    <button class="btn primary" onclick={exportData}>Exporter (.json)</button>
    <button class="btn" onclick={() => fileInput.click()}>Importer</button>
    <input type="file" accept="application/json,.json" hidden bind:this={fileInput} onchange={onImport} />
  </div>
  {#if importData}
    <div class="card" style="padding:14px">
      <p style="margin:0 0 10px">Sauvegarde du {fmtShort(importData.exportedAt.slice(0, 10))} : {importData.transactions?.length || 0} opérations, {importData.goals?.length || 0} objectifs, {importData.plans?.length || 0} activités.</p>
      <div class="row" style="flex-wrap:wrap">
        <button class="btn primary small" onclick={() => doImport('merge')}>Fusionner</button>
        <button class="btn small danger" onclick={() => doImport('replace')}>Remplacer tout</button>
        <button class="btn small" onclick={() => (importData = null)}>Annuler</button>
      </div>
    </div>
  {/if}
</section>

<section class="card stack">
  <h2>Raccourcis clavier</h2>
  <p class="muted" style="margin:0"><b>N</b> nouvelle dépense · <b>R</b> revenu · <b>A</b> activité · <b>1–5</b> sections · <b>D</b> mode discret · <b>Échap</b> fermer</p>
  <button class="btn danger small" style="align-self:flex-start" onclick={reset}>Effacer toutes les données</button>
  <small class="muted">Financy · hors-ligne · aucune donnée ne quitte ton appareil.</small>
</section>

<style>
  .bgs { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 10px; }
  .bgc { position: relative; aspect-ratio: 4/3; border-radius: 14px; background-size: cover; background-position: center; border: 2px solid transparent; overflow: hidden; display: flex; align-items: flex-end; }
  .bgc span { font-size: 12px; font-weight: 600; padding: 6px 8px; text-shadow: 0 1px 4px #000; }
  .bgc.on { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent); }
  .bgc.add { border: 1px dashed var(--line-2); justify-content: center; align-items: center; color: var(--text-2); }
  .pick { position: absolute; inset: 0; }
  .del { position: absolute; top: 4px; right: 4px; width: 22px; height: 22px; border-radius: 50%; background: rgba(0, 0, 0, 0.6); font-size: 11px; }
  .toggle input { width: 46px; height: 26px; appearance: none; -webkit-appearance: none; border-radius: 99px; padding: 0; background: rgba(255, 255, 255, 0.15); position: relative; flex: none; transition: background 0.2s; border: 0; }
  .toggle input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.2s var(--ease); }
  .toggle input:checked { background: var(--accent); }
  .toggle input:checked::after { transform: translateX(20px); }
  .line { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; width: 100%; padding: 9px 0; border-bottom: 1px solid var(--line); text-align: left; }
  .line:last-child { border-bottom: 0; }
  .cat { grid-template-columns: 1fr auto; }
  .cat.arch { opacity: 0.5; }
  .name { display: flex; align-items: center; gap: 10px; text-align: left; }
  .mv { width: 30px; height: 30px; border-radius: 8px; background: rgba(255, 255, 255, 0.06); color: var(--text-2); }
</style>
