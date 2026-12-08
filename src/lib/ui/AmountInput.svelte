<script>
  // Champ montant : pavé tactile maison + saisie clavier physique.
  import { onMount } from 'svelte';
  let { value = $bindable(''), onenter, autofocus = true, pad = true } = $props();
  let el = $state();
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'];

  function press(k) {
    navigator.vibrate?.(5);
    if (k === '⌫') { value = value.slice(0, -1); return; }
    if (k === ',' && (value.includes(',') || value === '')) { if (value === '') value = '0,'; return; }
    const [, dec] = value.split(',');
    if (dec !== undefined && dec.length >= 2) return;
    if (value === '0' && k !== ',') value = k; else if (value.length < 9) value += k;
  }
  function onkey(e) {
    if (e.target !== el) return;
    if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
    else if (e.key === ',' || e.key === '.') { press(','); e.preventDefault(); }
    else if (e.key === 'Backspace') { press('⌫'); e.preventDefault(); }
    else if (e.key === 'Enter') { onenter?.(); e.preventDefault(); }
  }
  onMount(() => { if (autofocus) el?.focus({ preventScroll: true }); });
  const display = $derived(value === '' ? '0' : value);
</script>

<div class="amt" tabindex="0" bind:this={el} onkeydown={onkey} role="textbox" aria-label="Montant en euros" inputmode="none">
  <span class="num v" class:empty={value === ''}>{display}</span><span class="cur">€</span><span class="caret"></span>
</div>
{#if pad}
  <div class="pad">
    {#each keys as k}
      <button type="button" onclick={() => press(k)} aria-label={k === '⌫' ? 'Effacer' : k}>{k}</button>
    {/each}
  </div>
{/if}

<style>
  .amt { display: flex; align-items: baseline; justify-content: center; gap: 6px; padding: 8px 0 14px; outline: none; }
  .v { font-size: 56px; font-weight: 650; line-height: 1; }
  .v.empty { color: var(--text-3); }
  .cur { font-size: 28px; color: var(--text-2); font-weight: 500; }
  .caret { width: 2px; height: 40px; background: var(--accent); align-self: center; opacity: 0; }
  .amt:focus .caret { animation: blink 1s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 1; } }
  .pad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px; }
  .pad button {
    height: 52px; border-radius: 14px; font-size: 22px; font-weight: 550;
    background: rgba(255, 255, 255, 0.06); border: 1px solid var(--line); transition: background 0.1s, transform 0.1s;
  }
  .pad button:active { background: rgba(255, 255, 255, 0.16); transform: scale(0.96); }
  @media (hover: hover) and (pointer: fine) { .pad { display: none; } }
</style>
