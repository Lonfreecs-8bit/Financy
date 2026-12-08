<script>
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { fly } from 'svelte/transition';
  import Money from '../lib/ui/Money.svelte';
  import TxRow from '../lib/ui/TxRow.svelte';
  import { app, calc, markQuietDay, toast, exportData } from '../lib/state.svelte.js';
  import { euros } from '../lib/domain/money.js';
  import { fmtDay, fmtShort, relDay } from '../lib/domain/dates.js';

  const b = $derived(calc.budget);
  const streak = $derived(calc.streak);
  const reminders = $derived(calc.reminders);
  const shown = new Tween(0, { duration: 900, easing: cubicOut });
  $effect(() => { shown.target = b.remaining; });

  const upcoming = $derived([
    ...b.recurrings.filter((r) => !r.paid && r.date >= app.date).map((r) => ({ date: r.date, label: r.rec.label, amount: r.rec.amount, income: r.rec.type === 'income', r })),
    ...b.installments.filter((e) => e.date > app.date).map((e) => ({ date: e.date, label: `${e.plan.label} ${e.index + 1}/${e.plan.count}`, amount: e.amount, inst: e })),
    ...app.plans.filter((p) => p.status === 'planned' && p.date >= app.date).map((p) => ({ date: p.date, label: p.title, amount: p.budget, plan: p }))
  ].sort((x, y) => x.date.localeCompare(y.date)).slice(0, 4));

  const cats = $derived(Object.entries(b.byCategory).map(([id, v]) => ({ c: calc.cat(id), v })).sort((x, y) => y.v - x.v));
  const catTotal = $derived(cats.reduce((s, x) => s + x.v, 0));
  const recent = $derived([...app.transactions].sort((x, y) => (y.date + y.createdAt).localeCompare(x.date + x.createdAt)).slice(0, 5));
  const spentToday = $derived(app.transactions.some((t) => t.date === app.date && t.type === 'expense'));

  function tapReminder(r) {
    if (r.kind === 'recurring') app.sheet = { kind: 'add', type: r.item.rec.type, recurring: r.item };
    else if (r.kind === 'plan') app.sheet = { kind: 'plan', id: r.item.id };
    else if (r.kind === 'goal') app.sheet = { kind: 'add', type: 'saving' };
    else if (r.kind === 'backup') exportData();
    else if (r.kind === 'trial') app.sheet = { kind: 'trial', id: r.item.id };
    else if (r.kind === 'inst') app.sheet = { kind: 'installment', id: r.item.plan.id };
  }
  async function quiet() { await markQuietDay(); toast('Journée sans dépense notée 👌'); }
</script>

<header class="top">
  <div>
    <div class="label">{fmtDay(app.date)}</div>
    <h1>Financy</h1>
  </div>
  {#if streak.count > 0}
    <div class="streak" title="Jours consécutifs de suivi">🔥 <b class="num">{streak.count}</b> j</div>
  {/if}
</header>

<section class="card hero">
  <div class="label">Reste à vivre · jusqu’au {fmtShort(b.end)}</div>
  <div class="big num" class:alert={b.remaining < 0}>
    {app.settings.discreetMode ? '•••• €' : euros(Math.round(shown.current), { round: Math.abs(b.remaining) >= 100000 })}
  </div>
  <div class="row per">
    <span class="pill" class:neg={b.perDay < 0}><Money cents={b.perDay} /> <span class="muted">/ jour</span></span>
    <span class="muted">{b.daysLeft} jour{b.daysLeft > 1 ? 's' : ''} restant{b.daysLeft > 1 ? 's' : ''}</span>
  </div>
  <div class="split">
    <div><span class="label">Revenus</span><Money cents={b.incomeReceived + b.pendingIncome} round /></div>
    <div><span class="label">Dépensé</span><Money cents={b.spent} round /></div>
    <div><span class="label">À venir</span><Money cents={b.pendingBills + b.plannedReserve + b.instPending} round /></div>
    <div><span class="label">Épargne</span><Money cents={b.saved + b.ruleRemaining} round /></div>
  </div>
</section>

{#if reminders.length}
  <section class="reminders">
    {#each reminders as r, i (r.text)}
      <button class="rem" class:alert-rem={r.tone === 'alert'} onclick={() => tapReminder(r)} in:fly={{ y: 8, delay: i * 40 }}>
        <span class="dot"></span><span>{r.text}</span><span class="go">›</span>
      </button>
    {/each}
  </section>
{/if}

<div class="cols">
  <section class="card">
    <div class="row between"><h2>Prochaines échéances</h2><button class="link" onclick={() => (app.route = 'calendar')}>Calendrier</button></div>
    {#if upcoming.length}
      <ul class="list">
        {#each upcoming as u}
          <li><button class="up" onclick={() => (u.inst ? (app.sheet = { kind: 'installment', id: u.inst.plan.id }) : u.plan ? (app.sheet = { kind: 'plan', id: u.plan.id }) : (app.sheet = { kind: 'add', type: u.r.rec.type, recurring: u.r }))}>
            <span class="when">{relDay(u.date, app.date)}</span><span class="what">{u.plan ? '◆ ' : ''}{u.label}</span>
            <Money cents={u.income ? u.amount : -u.amount} sign class={u.income ? 'mint' : ''} />
          </button></li>
        {/each}
      </ul>
    {:else}
      <div class="empty"><p>Rien de prévu. Planifie une sortie ou ajoute ton loyer.</p>
        <button class="btn small" onclick={() => (app.sheet = { kind: 'plan' })}>Planifier une activité</button></div>
    {/if}
  </section>

  <section class="card">
    <h2>Ce mois-ci</h2>
    {#if cats.length}
      <div class="stackbar">{#each cats as x}<i style="flex:{x.v};background:{x.c.color}" title={x.c.name}></i>{/each}</div>
      <ul class="list">
        {#each cats.slice(0, 5) as x}
          <li class="cat"><span>{x.c.icon} {x.c.name}</span><span class="muted num">{Math.round((x.v / catTotal) * 100)} %</span><Money cents={x.v} round /></li>
        {/each}
      </ul>
    {:else}
      <div class="empty"><p>Aucune dépense ce mois-ci.</p></div>
    {/if}
  </section>
</div>

<section class="card">
  <div class="row between"><h2>Récemment</h2><button class="link" onclick={() => (app.route = 'history')}>Tout voir</button></div>
  {#if recent.length}
    {#each recent as tx (tx.id)}<TxRow {tx} />{/each}
  {:else}
    <div class="empty"><p>Ta première dépense se saisit en 3 secondes.</p>
      <button class="btn primary" onclick={() => (app.sheet = { kind: 'add' })}>+ Ajouter</button></div>
  {/if}
  {#if !spentToday && !app.quietDays.includes(app.date)}
    <button class="btn small quiet" onclick={quiet}>Rien dépensé aujourd’hui</button>
  {/if}
</section>

<style>
  .top { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 4px; }
  .streak { padding: 8px 14px; border-radius: 999px; background: var(--glass); border: 1px solid var(--line); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); }
  .hero { padding: 24px; }
  .big { font-size: clamp(48px, 11vw, 76px); font-weight: 650; line-height: 1.05; margin: 8px 0 12px; letter-spacing: -0.035em; }
  .per { flex-wrap: wrap; }
  .pill { padding: 6px 12px; border-radius: 999px; background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); font-weight: 600; }
  .pill.neg { background: rgba(255, 122, 107, 0.15); color: var(--alert); }
  .split { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--line); }
  .split div { display: flex; flex-direction: column; gap: 2px; font-weight: 600; }
  .split .label { font-size: 10.5px; }
  @media (max-width: 420px) { .split { grid-template-columns: repeat(2, 1fr); row-gap: 14px; } }
  .reminders { display: flex; flex-direction: column; gap: 8px; }
  .rem { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 16px; text-align: left; background: var(--glass); border: 1px solid var(--line); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); font-size: 14px; }
  .rem .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); flex: none; box-shadow: 0 0 10px var(--accent); }
  .rem span:nth-child(2) { flex: 1; }
  .alert-rem .dot { background: var(--alert); box-shadow: 0 0 10px var(--alert); }
  .go { color: var(--text-3); }
  .cols { display: grid; gap: 14px; }
  @media (min-width: 900px) { .cols { grid-template-columns: 1fr 1fr; } }
  .list { list-style: none; margin: 10px 0 0; padding: 0; }
  .up { display: flex; width: 100%; gap: 10px; align-items: center; padding: 9px 0; border-bottom: 1px solid var(--line); text-align: left; }
  li:last-child .up { border-bottom: 0; }
  .when { width: 92px; flex: none; color: var(--text-2); font-size: 13px; }
  .what { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cat { display: grid; grid-template-columns: 1fr auto 80px; gap: 10px; padding: 6px 0; text-align: right; }
  .cat span:first-child { text-align: left; }
  .stackbar { display: flex; height: 10px; border-radius: 99px; overflow: hidden; gap: 2px; margin-top: 12px; }
  .link { color: var(--accent); font-size: 13px; font-weight: 600; }
  .quiet { margin-top: 10px; }
</style>
