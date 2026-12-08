<script>
  import { fly, fade } from 'svelte/transition';
  import Money from '../lib/ui/Money.svelte';
  import { app, save, setSettings } from '../lib/state.svelte.js';
  import { toCents } from '../lib/domain/money.js';

  let step = $state(0);
  let dir = $state(1);
  const steps = ['Bienvenue', 'Revenus', 'Dépenses fixes', 'Objectif', 'Solde'];

  let rec = $state({ label: '', amount: '', day: '5' });
  let goal = $state({ name: '', target: '', date: '' });
  let balance = $state('');
  let err = $state('');

  const incomes = $derived(app.recurrings.filter((r) => r.type === 'income'));
  const bills = $derived(app.recurrings.filter((r) => r.type === 'expense'));

  function go(n) { dir = n > step ? 1 : -1; err = ''; step = n; rec = { label: '', amount: '', day: n === 1 ? '5' : '1' }; }
  async function addRec(type) {
    const amount = toCents(rec.amount);
    if (!rec.label.trim() || !amount || Number.isNaN(amount)) { err = 'Indique un nom et un montant.'; return; }
    const cat = app.categories.find((c) => c.name === (type === 'income' ? 'Revenus' : /loyer/i.test(rec.label) ? 'Logement' : 'Abonnements'));
    await save('recurrings', { type, label: rec.label.trim(), amount, categoryId: cat?.id, rule: { freq: 'monthly', day: +rec.day || 1 }, startDate: app.date.slice(0, 8) + '01', endDate: null });
    rec = { label: '', amount: '', day: rec.day };
    err = '';
  }
  async function saveGoal() {
    const target = toCents(goal.target);
    if (goal.name.trim() && target) await save('goals', { name: goal.name.trim(), target, targetDate: goal.date || null, color: '#5CE1B0', archived: false });
    go(4);
  }
  async function finish() {
    const c = balance.trim() ? toCents(balance.replace('-', '')) : 0;
    await setSettings({
      onboardingDone: true,
      startingBalance: Number.isNaN(c) ? 0 : balance.trim().startsWith('-') ? -c : c,
      startingBalanceDate: app.date
    });
  }
</script>

<div class="ob" in:fade>
  <div class="dots">{#each steps as _, i}<i class:on={i <= step}></i>{/each}</div>
  {#key step}
    <div class="card panel" in:fly={{ x: 40 * dir, duration: 350 }}>
      {#if step === 0}
        <div class="logo"></div>
        <h1>Bienvenue sur Financy</h1>
        <p class="muted">Ton reste à vivre du mois, tes sorties planifiées et ton épargne, au même endroit. Tout reste sur ton appareil, même hors-ligne.</p>
        <p class="muted">4 questions rapides, toutes facultatives.</p>
        <button class="btn primary block" onclick={() => go(1)}>Commencer</button>
        <button class="btn block ghost" onclick={finish}>Passer la configuration</button>
      {:else if step === 1 || step === 2}
        {@const type = step === 1 ? 'income' : 'expense'}
        <div class="label">Étape {step} / 4</div>
        <h1>{step === 1 ? 'Tes revenus réguliers' : 'Tes dépenses fixes'}</h1>
        <p class="muted">{step === 1 ? 'Bourse, virement des parents, job étudiant…' : 'Loyer, forfait, abonnements…'} Ils seront comptés chaque mois automatiquement.</p>
        {#each step === 1 ? incomes : bills as r (r.id)}
          <div class="row between added"><span>{r.label} · le {r.rule.day}</span><Money cents={r.amount} /></div>
        {/each}
        <form class="add" onsubmit={(e) => { e.preventDefault(); addRec(type); }}>
          <input placeholder={step === 1 ? 'Ex. Bourse' : 'Ex. Loyer'} bind:value={rec.label} />
          <input placeholder="€" inputmode="decimal" bind:value={rec.amount} class="sm" />
          <select bind:value={rec.day} class="sm" aria-label="Jour du mois">{#each Array(31) as _, i}<option value={String(i + 1)}>le {i + 1}</option>{/each}</select>
          <button class="btn small">Ajouter</button>
        </form>
        {#if err}<p class="alert" style="margin:0">{err}</p>{/if}
        <div class="row nav"><button class="btn" onclick={() => go(step - 1)}>Retour</button>
          <button class="btn primary" style="flex:1" onclick={() => go(step + 1)}>{(step === 1 ? incomes : bills).length ? 'Continuer' : 'Passer'}</button></div>
      {:else if step === 3}
        <div class="label">Étape 3 / 4</div>
        <h1>Un objectif d’épargne ?</h1>
        <p class="muted">Un vélo, un voyage, un coussin de sécurité… Financy calcule combien mettre de côté chaque mois.</p>
        <input placeholder="Nom (ex. Vélo de course)" bind:value={goal.name} />
        <div class="row"><input placeholder="Montant (€)" inputmode="decimal" bind:value={goal.target} /><input type="date" bind:value={goal.date} aria-label="Date visée" /></div>
        <div class="row nav"><button class="btn" onclick={() => go(2)}>Retour</button>
          <button class="btn primary" style="flex:1" onclick={saveGoal}>{goal.name ? 'Continuer' : 'Passer'}</button></div>
      {:else}
        <div class="label">Étape 4 / 4</div>
        <h1>Ton solde actuel</h1>
        <p class="muted">Le montant sur ton compte aujourd’hui (facultatif).</p>
        <input placeholder="0 €" inputmode="decimal" bind:value={balance} />
        <div class="row nav"><button class="btn" onclick={() => go(3)}>Retour</button>
          <button class="btn primary" style="flex:1" onclick={finish}>C’est parti</button></div>
      {/if}
    </div>
  {/key}
</div>

<style>
  .ob { min-height: 100dvh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 18px calc(24px + var(--safe-b)); gap: 18px; }
  .panel { width: min(480px, 100%); display: flex; flex-direction: column; gap: 14px; padding: 28px; }
  .panel p { margin: 0; }
  .logo { width: 46px; height: 46px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff, var(--accent) 45%, transparent 72%); box-shadow: 0 0 40px var(--accent); }
  .dots { display: flex; gap: 6px; }
  .dots i { width: 22px; height: 4px; border-radius: 9px; background: rgba(255, 255, 255, 0.15); transition: background 0.3s; }
  .dots i.on { background: var(--accent); }
  .add { display: flex; gap: 8px; flex-wrap: wrap; }
  .add input:first-child { flex: 2 1 140px; }
  .add .sm { flex: 1 1 70px; width: auto; }
  .added { padding: 8px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.05); }
  .nav { margin-top: 6px; }
  .ghost { background: none; border: 0; color: var(--text-2); }
</style>
