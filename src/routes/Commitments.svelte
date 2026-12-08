<script>
  import Money from '../lib/ui/Money.svelte';
  import { app, calc } from '../lib/state.svelte.js';
  import { installmentStatus, trialEnd } from '../lib/domain/commitments.js';
  import { relDay, fmtShort, daysInclusive } from '../lib/domain/dates.js';
  const plans = $derived(app.installments.map((p) => ({ p, s: installmentStatus(p, app.date) })).sort((a, b) => a.s.done - b.s.done || (a.s.next?.date || '').localeCompare(b.s.next?.date || '')));
  const active = $derived(plans.filter((x) => !x.s.done));
  const owed = $derived(active.reduce((a, x) => a + x.s.remaining, 0));
  const nextMonth = $derived(active.flatMap((x) => x.s.s).filter((e) => e.date > app.date && daysInclusive(app.date, e.date) <= 31).reduce((a, e) => a + e.amount, 0));
  const trials = $derived([...app.trials].sort((a, b) => (a.status !== 'active') - (b.status !== 'active') || trialEnd(a).localeCompare(trialEnd(b))));
  let showDone = $state(false);
</script>

<header class="row between"><h1>Engagements</h1></header>

<section class="card sum">
  <div><div class="label">Reste à payer</div><div class="tot num" class:alert={owed > 0}><Money cents={owed} /></div><small class="muted">sur {active.length} achat{active.length > 1 ? 's' : ''} en plusieurs fois</small></div>
  <div><div class="label">Sur les 31 prochains jours</div><div class="tot num"><Money cents={nextMonth} /></div><small class="muted">déjà déduit de ton reste à vivre</small></div>
</section>

<section class="card">
  <div class="row between"><h2>Paiements en plusieurs fois</h2><button class="btn small primary" onclick={() => (app.sheet = { kind: 'installment' })}>+ Ajouter</button></div>
  {#each plans.filter((x) => showDone || !x.s.done) as { p, s } (p.id)}
    <button class="item" class:done={s.done} onclick={() => (app.sheet = { kind: 'installment', id: p.id })}>
      <div class="row between"><b>{calc.cat(p.categoryId).icon} {p.label}{p.provider ? ` · ${p.provider}` : ''}</b><span class="muted num">{s.paidCount}/{p.count}</span></div>
      <div class="steps">{#each s.s as e}<i class:on={e.date <= app.date}></i>{/each}</div>
      <div class="row between small">
        {#if s.done}<span class="mint">Soldé 🎉</span>{:else}<span>Prochaine : <Money cents={s.next.amount} /> {relDay(s.next.date, app.date)}</span>{/if}
        <span class="muted">reste <Money cents={s.remaining} /> sur <Money cents={p.total} /></span>
      </div>
    </button>
  {:else}
    <div class="empty"><p>Un achat en 3x ou 4x ? Note-le : chaque échéance sera réservée dans ton reste à vivre.</p></div>
  {/each}
  {#if plans.some((x) => x.s.done)}<button class="btn small" onclick={() => (showDone = !showDone)}>{showDone ? 'Masquer' : 'Voir'} les soldés</button>{/if}
</section>

<section class="card">
  <div class="row between"><h2>Essais gratuits</h2><button class="btn small primary" onclick={() => (app.sheet = { kind: 'trial' })}>+ Ajouter</button></div>
  {#each trials as t (t.id)}
    {@const end = trialEnd(t)}
    {@const left = daysInclusive(app.date, end) - 1}
    <button class="item trial" class:done={t.status !== 'active'} onclick={() => (app.sheet = { kind: 'trial', id: t.id })}>
      <b>{t.label}</b>
      {#if t.status === 'active'}
        <span class:alert={left <= 2}>{left < 0 ? 'terminé' : left === 0 ? 'prélevé aujourd’hui' : `${left} j restants`} · <Money cents={t.price} />/mois le {fmtShort(end)}</span>
      {:else}<span class="muted">{t.status === 'cancelled' ? 'Résilié' : 'Gardé (récurrent)'}</span>{/if}
    </button>
  {:else}
    <div class="empty"><p>Note tes essais gratuits : je te préviens 2 jours avant le premier prélèvement.</p></div>
  {/each}
</section>

<style>
  .sum { display: grid; gap: 16px; grid-template-columns: 1fr 1fr; }
  .tot { font-size: 30px; font-weight: 650; margin: 4px 0 2px; }
  .item { display: flex; flex-direction: column; gap: 8px; width: 100%; text-align: left; padding: 14px 4px; border-bottom: 1px solid var(--line); }
  .item:last-of-type { border-bottom: 0; }
  .item.done { opacity: 0.5; }
  .trial { flex-direction: row; justify-content: space-between; align-items: center; flex-wrap: wrap; font-size: 14px; }
  .steps { display: flex; gap: 4px; }
  .steps i { flex: 1; height: 6px; border-radius: 9px; background: rgba(255, 255, 255, 0.1); }
  .steps i.on { background: var(--accent); }
  .small { font-size: 13.5px; flex-wrap: wrap; }
</style>
