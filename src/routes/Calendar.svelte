<script>
  import Money from '../lib/ui/Money.svelte';
  import TxRow from '../lib/ui/TxRow.svelte';
  import { app } from '../lib/state.svelte.js';
  import { iso, parse, fmtMonth, fmtDay, daysInMonth } from '../lib/domain/dates.js';
  import { occurrencesIn } from '../lib/domain/recurrence.js';

  let cursor = $state(app.date.slice(0, 8) + '01');
  let selected = $state(app.date);
  let pressTimer;

  const cells = $derived.by(() => {
    const d = parse(cursor);
    const y = d.getFullYear(), m = d.getMonth();
    const lead = (d.getDay() + 6) % 7; // lundi en premier
    const n = daysInMonth(y, m);
    const out = Array(lead).fill(null);
    for (let i = 1; i <= n; i++) out.push(iso(new Date(y, m, i)));
    while (out.length % 7) out.push(null);
    return out;
  });
  const monthStart = $derived(cursor);
  const monthEnd = $derived(cells.filter(Boolean).at(-1));

  const marks = $derived.by(() => {
    const map = {};
    const add = (d, k) => ((map[d] ||= new Set()).add(k));
    for (const p of app.plans) if (p.status !== 'cancelled' && p.date >= monthStart && p.date <= monthEnd) add(p.date, 'plan');
    for (const r of app.recurrings) for (const d of occurrencesIn(r, monthStart, monthEnd)) add(d, r.type === 'income' ? 'in' : 'rec');
    for (const t of app.transactions) if (t.date >= monthStart && t.date <= monthEnd && t.type === 'expense') add(t.date, 'tx');
    return map;
  });

  const dayPlans = $derived(app.plans.filter((p) => p.date === selected).sort((a, b) => a.status.localeCompare(b.status)));
  const dayRecs = $derived(app.recurrings.filter((r) => occurrencesIn(r, selected, selected).length).map((r) => ({
    r, paid: app.transactions.some((t) => t.recurringId === r.id && t.date.slice(0, 7) === selected.slice(0, 7))
  })));
  const dayTx = $derived(app.transactions.filter((t) => t.date === selected));

  function shift(n) {
    const d = parse(cursor);
    d.setMonth(d.getMonth() + n);
    cursor = iso(d);
  }
  function down(d) { pressTimer = setTimeout(() => { app.sheet = { kind: 'plan', date: d }; pressTimer = null; }, 500); }
  function up() { clearTimeout(pressTimer); }
</script>

<header class="row between">
  <h1>Calendrier</h1>
  <button class="btn primary small" onclick={() => (app.sheet = { kind: 'plan', date: selected >= app.date ? selected : app.date })}>+ Activité</button>
</header>

<div class="layout">
  <section class="card">
    <div class="row between nav">
      <button class="btn small" onclick={() => shift(-1)} aria-label="Mois précédent">‹</button>
      <h2 class="cap">{fmtMonth(cursor)}</h2>
      <button class="btn small" onclick={() => shift(1)} aria-label="Mois suivant">›</button>
    </div>
    <div class="grid head">{#each ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as d}<span>{d}</span>{/each}</div>
    <div class="grid">
      {#each cells as d}
        {#if d}
          <button class="day" class:sel={d === selected} class:today={d === app.date} class:past={d < app.date}
            onclick={() => (selected = d)} onpointerdown={() => down(d)} onpointerup={up} onpointerleave={up}>
            <span class="n num">{+d.slice(8)}</span>
            <span class="dots">{#each [...(marks[d] || [])] as k}<i class={k}></i>{/each}</span>
          </button>
        {:else}<span></span>{/if}
      {/each}
    </div>
    <div class="legend muted">
      <span><i class="plan"></i>Activité</span><span><i class="rec"></i>Récurrent</span><span><i class="in"></i>Revenu</span><span><i class="tx"></i>Dépense</span>
    </div>
    <button class="btn small" style="margin-top:10px" onclick={() => { cursor = app.date.slice(0, 8) + '01'; selected = app.date; }}>Aujourd’hui</button>
  </section>

  <section class="card">
    <h2 class="cap">{fmtDay(selected)}</h2>
    {#if !dayPlans.length && !dayRecs.length && !dayTx.length}
      <div class="empty"><p>Rien ce jour-là.</p>
        <button class="btn small" onclick={() => (app.sheet = { kind: 'plan', date: selected })}>Planifier ici</button></div>
    {/if}
    {#each dayPlans as p}
      <button class="item" class:done={p.status !== 'planned'} onclick={() => (app.sheet = { kind: 'plan', id: p.id })}>
        <span class="icon-dot" style="background:rgba(255,255,255,.08)">◆</span>
        <span class="t"><b>{p.title}</b><small>{p.status === 'done' ? 'Faite' : p.status === 'cancelled' ? 'Annulée' : 'Prévue'}</small></span>
        <Money cents={p.budget} />
      </button>
    {/each}
    {#each dayRecs as { r, paid }}
      <button class="item" class:done={paid} onclick={() => (app.sheet = { kind: 'recurring', id: r.id })}>
        <span class="icon-dot" style="background:rgba(255,255,255,.08)">🔁</span>
        <span class="t"><b>{r.label}</b><small>{paid ? (r.type === 'income' ? 'Reçu' : 'Payé') : 'Récurrent'}</small></span>
        <Money cents={r.type === 'income' ? r.amount : -r.amount} sign class={r.type === 'income' ? 'mint' : ''} />
      </button>
    {/each}
    {#each dayTx as tx (tx.id)}<TxRow {tx} />{/each}
  </section>
</div>

<style>
  .layout { display: grid; gap: 14px; }
  @media (min-width: 900px) { .layout { grid-template-columns: 1.3fr 1fr; align-items: start; } }
  .cap { text-transform: capitalize; }
  .nav { margin-bottom: 12px; }
  .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
  .head span { text-align: center; font-size: 12px; color: var(--text-3); padding-bottom: 6px; }
  .day { aspect-ratio: 1; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; transition: background 0.15s; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .day:hover { background: rgba(255, 255, 255, 0.06); }
  .day.past .n { color: var(--text-3); }
  .day.today .n { color: var(--accent); font-weight: 700; }
  .day.sel { background: color-mix(in srgb, var(--accent) 22%, transparent); }
  .n { font-size: 15px; }
  .dots { display: flex; gap: 3px; height: 5px; }
  i { display: inline-block; width: 5px; height: 5px; border-radius: 50%; }
  i.plan { background: var(--accent); } i.rec { background: #FFB86B; } i.in { background: var(--mint); } i.tx { background: rgba(255, 255, 255, 0.5); }
  .legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12px; margin-top: 12px; }
  .legend i { margin-right: 5px; }
  .item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 6px; text-align: left; border-radius: 14px; }
  .item:hover { background: rgba(255, 255, 255, 0.05); }
  .item.done { opacity: 0.55; }
  .t { flex: 1; display: flex; flex-direction: column; }
  .t small { color: var(--text-3); font-size: 12.5px; }
</style>
