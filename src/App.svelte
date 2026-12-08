<script>
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import Background from './lib/bg/Background.svelte';
  import Toast from './lib/ui/Toast.svelte';
  import Confetti from './lib/ui/Confetti.svelte';
  import Home from './routes/Home.svelte';
  import Calendar from './routes/Calendar.svelte';
  import Savings from './routes/Savings.svelte';
  import History from './routes/History.svelte';
  import Settings from './routes/Settings.svelte';
  import Commitments from './routes/Commitments.svelte';
  import InstallmentForm from './lib/sheets/InstallmentForm.svelte';
  import TrialForm from './lib/sheets/TrialForm.svelte';
  import Onboarding from './routes/Onboarding.svelte';
  import QuickAdd from './lib/sheets/QuickAdd.svelte';
  import EditTx from './lib/sheets/EditTx.svelte';
  import PlanForm from './lib/sheets/PlanForm.svelte';
  import GoalForm from './lib/sheets/GoalForm.svelte';
  import RecurringForm from './lib/sheets/RecurringForm.svelte';
  import CategoryForm from './lib/sheets/CategoryForm.svelte';
  import RuleSuggest from './lib/sheets/RuleSuggest.svelte';
  import BalanceForm from './lib/sheets/BalanceForm.svelte';
  import { app, load, setSettings, toast } from './lib/state.svelte.js';

  const NAV = [
    { id: 'home', label: 'Accueil', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
    { id: 'calendar', label: 'Calendrier', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
    { id: 'savings', label: 'Épargne', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v10m-3-7.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.7-3 1.7-3 .8-3 1.8 1.3 1.8 3 1.8 3-.8 3-1.8' },
    { id: 'commitments', label: 'Engagements', icon: 'M4 7h16v12H4zM4 11h16M8 15h3' },
    { id: 'history', label: 'Historique', icon: 'M4 6h16M4 12h16M4 18h10' }
  ];
  const ROUTES = { home: Home, calendar: Calendar, savings: Savings, history: History, commitments: Commitments, settings: Settings };
  const Page = $derived(ROUTES[app.route] || Home);
  const close = () => (app.sheet = null);

  onMount(() => {
    load();
    const fromHash = location.hash.slice(1);
    if (ROUTES[fromHash]) app.route = fromHash;
    addEventListener('hashchange', () => { const h = location.hash.slice(1); if (ROUTES[h]) app.route = h; });
  });
  $effect(() => { if (location.hash.slice(1) !== app.route) history.replaceState(null, '', '#' + app.route); });
  $effect(() => { app.route; scrollTo({ top: 0 }); });

  function onkey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t.closest?.('input, textarea, select, [role="textbox"], [role="dialog"]')) return;
    if (!app.ready || !app.settings.onboardingDone) return;
    const k = e.key.toLowerCase();
    if (k === 'n' || k === '+') { app.sheet = { kind: 'add' }; e.preventDefault(); }
    else if (k === 'r') { app.sheet = { kind: 'add', type: 'income' }; e.preventDefault(); }
    else if (k === 'a') { app.sheet = { kind: 'plan' }; e.preventDefault(); }
    else if (k === 'd') { setSettings({ discreetMode: !app.settings.discreetMode }); }
    else if (['1', '2', '3', '4', '5'].includes(k)) app.route = NAV[+k - 1].id;
  }
</script>

<svelte:window onkeydown={onkey} />
<Background />

{#if app.ready}
  {#if !app.settings.onboardingDone}
    <Onboarding />
  {:else}
    <div class="shell">
      <nav class="nav" aria-label="Navigation principale">
        <div class="brand"><i class="orb"></i><span>Financy</span></div>
        {#each NAV as n}
          <button class="ni" class:on={app.route === n.id} onclick={() => (app.route = n.id)} aria-current={app.route === n.id ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={n.icon} /></svg><span>{n.label}</span>
          </button>
        {/each}
        <button class="add-side btn primary" onclick={() => (app.sheet = { kind: 'add' })}>+ Ajouter <kbd>N</kbd></button>
        <div class="spacer"></div>
        <button class="ni small" onclick={() => setSettings({ discreetMode: !app.settings.discreetMode })} aria-pressed={app.settings.discreetMode}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{#if app.settings.discreetMode}<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 22 12a17 17 0 0 1-3 3.8M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6" />{:else}<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{/if}</svg>
          <span>{app.settings.discreetMode ? 'Montants masqués' : 'Mode discret'}</span>
        </button>
        <button class="ni small" class:on={app.route === 'settings'} onclick={() => (app.route = 'settings')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
          <span>Réglages</span>
        </button>
      </nav>

      <main>
        <div class="mobile-top">
          <button class="icon-btn" onclick={() => setSettings({ discreetMode: !app.settings.discreetMode })} aria-label="Mode discret">{app.settings.discreetMode ? '◌' : '◉'}</button>
          <button class="icon-btn" onclick={() => (app.route = 'settings')} aria-label="Réglages">⚙︎</button>
        </div>
        {#key app.route}
          <div class="page" in:fade={{ duration: 220 }}><Page /></div>
        {/key}
      </main>

      <button class="fab" onclick={() => (app.sheet = { kind: 'add' })} aria-label="Ajouter une dépense">
        <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
      </button>
    </div>
  {/if}
{/if}

{#if app.sheet}
  {#key app.sheet}
    {#if app.sheet.kind === 'add'}<QuickAdd {...app.sheet} {close} />
    {:else if app.sheet.kind === 'edit'}<EditTx id={app.sheet.id} {close} />
    {:else if app.sheet.kind === 'plan'}<PlanForm id={app.sheet.id} date={app.sheet.date} {close} />
    {:else if app.sheet.kind === 'goal'}<GoalForm id={app.sheet.id} {close} />
    {:else if app.sheet.kind === 'recurring'}<RecurringForm id={app.sheet.id} type={app.sheet.type} {close} />
    {:else if app.sheet.kind === 'category'}<CategoryForm id={app.sheet.id} {close} />
    {:else if app.sheet.kind === 'rule'}<RuleSuggest income={app.sheet.income} {close} />
    {:else if app.sheet.kind === 'balance'}<BalanceForm {close} />
    {:else if app.sheet.kind === 'installment'}<InstallmentForm id={app.sheet.id} {close} />
    {:else if app.sheet.kind === 'trial'}<TrialForm id={app.sheet.id} {close} />
    {/if}
  {/key}
{/if}

{#if app.updateReady}
  <div class="update card">
    <span>Nouvelle version de Financy</span>
    <button class="btn small primary" onclick={() => app.updateReady()}>Recharger</button>
  </div>
{/if}

<Toast />
<Confetti />

<style>
  .shell { min-height: 100dvh; }
  main { max-width: 1080px; margin: 0 auto; padding: calc(18px + var(--safe-t)) 16px calc(110px + var(--safe-b)); }
  .page { display: flex; flex-direction: column; gap: 14px; }
  .nav {
    position: fixed; z-index: 20; left: 50%; transform: translateX(-50%); bottom: calc(14px + var(--safe-b));
    display: flex; gap: 4px; padding: 6px; border-radius: 999px;
    background: rgba(12, 14, 26, 0.7); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
    border: 1px solid var(--line-2); box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
  }
  .brand, .add-side, .spacer, .ni.small { display: none; }
  .ni { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 10px; border-radius: 999px; color: var(--text-3); font-size: 10.5px; font-weight: 600; transition: color 0.2s, background 0.2s; }
  .ni svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .ni.on { color: var(--text); background: rgba(255, 255, 255, 0.1); }
  .fab {
    position: fixed; z-index: 21; right: 18px; bottom: calc(86px + var(--safe-b)); width: 58px; height: 58px; border-radius: 50%;
    background: var(--accent); color: #05060a; display: grid; place-items: center;
    box-shadow: 0 10px 30px color-mix(in srgb, var(--accent) 50%, transparent), 0 0 0 1px rgba(255, 255, 255, 0.2) inset;
    transition: transform 0.2s var(--ease);
  }
  .fab:active { transform: scale(0.92); }
  .fab svg { width: 26px; height: 26px; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; }
  .mobile-top { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: -8px; }
  .icon-btn { width: 36px; height: 36px; border-radius: 50%; background: var(--glass); border: 1px solid var(--line); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); color: var(--text-2); }

  @media (min-width: 768px) {
    .nav {
      left: 16px; top: 16px; bottom: 16px; transform: none; width: 220px; flex-direction: column; border-radius: 24px; padding: 18px 12px;
      top: calc(16px + var(--safe-t));
    }
    .brand { display: block; font-size: 20px; font-weight: 700; padding: 4px 12px 18px; color: var(--accent); }
    .brand span { color: var(--text); }
    .orb { display: inline-block; width: 14px; height: 14px; border-radius: 50%; margin-right: 8px; background: radial-gradient(circle at 35% 35%, #fff, var(--accent) 55%); box-shadow: 0 0 14px var(--accent); }
    .ni, .ni.small { display: flex; flex-direction: row; gap: 12px; font-size: 14.5px; padding: 11px 14px; border-radius: 14px; }
    .ni.small { font-size: 13.5px; }
    .add-side { display: flex; margin: 14px 4px 0; }
    .add-side kbd { font: inherit; font-size: 11px; opacity: 0.6; border: 1px solid rgba(0, 0, 0, 0.3); border-radius: 5px; padding: 0 5px; }
    .spacer { display: block; flex: 1; }
    main { padding: calc(28px + var(--safe-t)) 28px 40px 268px; }
    .fab, .mobile-top { display: none; }
  }
  .update { position: fixed; z-index: 65; top: calc(14px + var(--safe-t)); left: 50%; transform: translateX(-50%); display: flex; gap: 14px; align-items: center; padding: 10px 12px 10px 18px; border-radius: 999px; }
</style>
