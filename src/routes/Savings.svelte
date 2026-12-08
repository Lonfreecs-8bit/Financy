<script>
  import Money from '../lib/ui/Money.svelte';
  import { app, calc, setSettings } from '../lib/state.svelte.js';
  import { fmtShort } from '../lib/domain/dates.js';
  const goals = $derived(app.goals.filter((g) => !g.archived).map((g) => ({ g, p: calc.goal(g) })));
  const archived = $derived(app.goals.filter((g) => g.archived));
  const total = $derived(app.transactions.filter((t) => t.type === 'saving').reduce((s, t) => s + t.amount, 0));
  let showArchived = $state(false);
</script>

<header class="row between">
  <h1>Épargne</h1>
  <button class="btn primary small" onclick={() => (app.sheet = { kind: 'goal' })}>+ Objectif</button>
</header>

<section class="card summary">
  <div><div class="label">Total mis de côté</div><div class="tot num"><Money cents={total} /></div></div>
  <div class="rule">
    <div class="label">Règle automatique</div>
    <div class="row">
      <input type="range" min="0" max="50" step="1" value={app.settings.savingRulePct}
        oninput={(e) => setSettings({ savingRulePct: +e.currentTarget.value })} aria-label="Pourcentage des revenus" />
      <b class="num pct">{app.settings.savingRulePct} %</b>
    </div>
    <small class="muted">{app.settings.savingRulePct ? `Proposé à chaque revenu et réservé dans ton reste à vivre.` : 'Désactivée'}</small>
  </div>
</section>

{#if goals.length}
  <div class="goals">
    {#each goals as { g, p } (g.id)}
      <section class="card goal" class:done={p.done}>
        <button class="head" onclick={() => (app.sheet = { kind: 'goal', id: g.id })}>
          <span class="ring" style="--c:{g.color};--p:{p.ratio}"><span>{Math.round(p.ratio * 100)}%</span></span>
          <span class="t"><b>{g.name}</b><small class="muted"><Money cents={p.saved} round /> sur <Money cents={g.target} round />{g.targetDate ? ` · pour le ${fmtShort(g.targetDate)}` : ''}</small></span>
        </button>
        <div class="bar"><i style="width:{p.ratio * 100}%;background:{p.done ? 'var(--mint)' : g.color}"></i></div>
        <div class="row between foot">
          {#if p.done}
            <span class="mint">Objectif atteint 🎉</span>
          {:else if p.perMonth}
            <span class:alert={p.late}>{p.late ? 'En retard : ' : 'Rythme : '}<Money cents={p.perMonth} round /> / mois{#if p.late} · encore <Money cents={p.lateBy} round /> ce mois{/if}</span>
          {:else}
            <span class="muted">Reste <Money cents={p.left} round /></span>
          {/if}
          {#if !p.done}<button class="btn small primary" onclick={() => (app.sheet = { kind: 'add', type: 'saving' })}>Verser</button>{/if}
        </div>
      </section>
    {/each}
  </div>
{:else}
  <section class="card empty">
    <p>Un objectif concret motive : un vélo, un voyage, un coussin de sécurité.</p>
    <button class="btn primary" onclick={() => (app.sheet = { kind: 'goal' })}>Créer mon premier objectif</button>
  </section>
{/if}

{#if archived.length}
  <button class="btn small" onclick={() => (showArchived = !showArchived)}>{showArchived ? 'Masquer' : 'Voir'} les archivés ({archived.length})</button>
  {#if showArchived}
    <section class="card">{#each archived as g}<button class="arch" onclick={() => (app.sheet = { kind: 'goal', id: g.id })}>{g.name}</button>{/each}</section>
  {/if}
{/if}

<style>
  .summary { display: grid; gap: 18px; }
  @media (min-width: 700px) { .summary { grid-template-columns: 1fr 1.3fr; } }
  .tot { font-size: 34px; font-weight: 650; margin-top: 4px; }
  .rule .row { margin: 8px 0 2px; }
  .pct { width: 52px; text-align: right; }
  input[type='range'] { flex: 1; padding: 0; border: 0; background: none; accent-color: var(--accent); }
  .goals { display: grid; gap: 14px; }
  @media (min-width: 900px) { .goals { grid-template-columns: 1fr 1fr; } }
  .head { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; margin-bottom: 14px; }
  .ring { --deg: calc(var(--p) * 360deg); width: 58px; height: 58px; border-radius: 50%; flex: none; display: grid; place-items: center;
    background: conic-gradient(var(--c) var(--deg), rgba(255, 255, 255, 0.08) 0); }
  .ring span { width: 46px; height: 46px; border-radius: 50%; background: rgba(10, 12, 22, 0.9); display: grid; place-items: center; font-size: 12.5px; font-weight: 650; }
  .t { display: flex; flex-direction: column; gap: 2px; }
  .t b { font-size: 17px; }
  .foot { margin-top: 12px; font-size: 14px; }
  .goal.done { border-color: color-mix(in srgb, var(--mint) 40%, transparent); }
  .arch { display: block; padding: 8px 0; color: var(--text-2); }
</style>
