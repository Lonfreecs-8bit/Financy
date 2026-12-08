<script>
  import TxRow from '../lib/ui/TxRow.svelte';
  import Money from '../lib/ui/Money.svelte';
  import { app, calc } from '../lib/state.svelte.js';
  import { fmtDay } from '../lib/domain/dates.js';
  import { periodFor } from '../lib/domain/budget.js';

  let q = $state('');
  let type = $state('all');
  let cat = $state('all');
  let range = $state('all');
  let limit = $state(80);

  const filtered = $derived.by(() => {
    const s = q.trim().toLowerCase();
    const p = periodFor(app.date, app.settings.monthStartDay);
    return app.transactions
      .filter((t) => type === 'all' || t.type === type)
      .filter((t) => cat === 'all' || t.categoryId === cat)
      .filter((t) => range === 'all' || (t.date >= p.start && t.date <= p.end))
      .filter((t) => {
        if (!s) return true;
        const c = calc.cat(t.categoryId).name;
        const pl = app.plans.find((x) => x.id === t.planId)?.title || '';
        const amt = (t.amount / 100).toFixed(2).replace('.', ',');
        return [t.note, c, pl, amt].join(' ').toLowerCase().includes(s);
      })
      .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
  });
  const groups = $derived.by(() => {
    const g = [];
    for (const t of filtered.slice(0, limit)) {
      if (!g.length || g.at(-1).date !== t.date) g.push({ date: t.date, items: [] });
      g.at(-1).items.push(t);
    }
    return g;
  });
  const totals = $derived({
    out: filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    in: filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  });
</script>

<header><h1>Historique</h1></header>

<section class="card filters">
  <input type="search" placeholder="Rechercher (note, catégorie, montant…)" bind:value={q} />
  <div class="row" style="flex-wrap:wrap">
    {#each [['all', 'Tout'], ['expense', 'Dépenses'], ['income', 'Revenus'], ['saving', 'Épargne']] as [k, l]}
      <button class="chip" class:on={type === k} onclick={() => (type = k)}>{l}</button>
    {/each}
    <span class="sep"></span>
    <button class="chip" class:on={range === 'month'} onclick={() => (range = range === 'month' ? 'all' : 'month')}>Ce mois</button>
    <select bind:value={cat} class="catsel">
      <option value="all">Toutes catégories</option>
      {#each app.categories as c}<option value={c.id}>{c.icon} {c.name}</option>{/each}
    </select>
  </div>
  <div class="row muted tot">
    <span>{filtered.length} opération{filtered.length > 1 ? 's' : ''}</span>
    <span>Sorties <Money cents={totals.out} round /></span>
    <span>Entrées <Money cents={totals.in} round class="mint" /></span>
  </div>
</section>

{#if groups.length}
  <section class="card">
    {#each groups as g (g.date)}
      <div class="day">
        <div class="label dh">{fmtDay(g.date)}</div>
        {#each g.items as tx (tx.id)}<TxRow {tx} />{/each}
      </div>
    {/each}
    {#if filtered.length > limit}<button class="btn block" onclick={() => (limit += 120)}>Afficher plus</button>{/if}
  </section>
{:else}
  <section class="card empty">
    <p>{app.transactions.length ? 'Aucun résultat pour ces filtres.' : 'Aucune opération pour l’instant.'}</p>
    {#if !app.transactions.length}<button class="btn primary" onclick={() => (app.sheet = { kind: 'add' })}>+ Ajouter</button>{/if}
  </section>
{/if}

<style>
  .filters { display: flex; flex-direction: column; gap: 12px; }
  .sep { width: 1px; height: 20px; background: var(--line-2); }
  .catsel { width: auto; padding: 6px 10px; border-radius: 999px; font-size: 13px; }
  .tot { gap: 18px; font-size: 13px; flex-wrap: wrap; }
  .day + .day { margin-top: 10px; }
  .dh { padding: 4px 6px; text-transform: capitalize; }
</style>
