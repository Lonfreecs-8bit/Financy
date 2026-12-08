<script>
  import { fly, fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  let { onclose, title = '', children } = $props();
  function key(e) { if (e.key === 'Escape') onclose?.(); }
</script>

<svelte:window onkeydown={key} />
<div class="scrim" transition:fade={{ duration: 200 }} onclick={onclose} role="presentation"></div>
<div class="sheet" role="dialog" aria-modal="true" aria-label={title} transition:fly={{ y: 500, duration: 320, easing: cubicOut }}>
  <div class="grab"></div>
  {#if title}
    <div class="head row between">
      <h2>{title}</h2>
      <button class="x" onclick={onclose} aria-label="Fermer">✕</button>
    </div>
  {/if}
  <div class="body">{@render children()}</div>
</div>

<style>
  .scrim { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.45); z-index: 40; }
  .sheet {
    position: fixed; z-index: 41; left: 50%; bottom: 0; transform: translateX(-50%);
    width: min(560px, 100%); max-height: 92dvh; display: flex; flex-direction: column;
    background: var(--glass-strong); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
    border: 1px solid var(--line-2); border-bottom: 0; border-radius: 28px 28px 0 0;
    padding: 8px 20px calc(20px + var(--safe-b));
    box-shadow: 0 -30px 60px -20px rgba(0, 0, 0, 0.7);
  }
  @media (min-width: 900px) {
    .sheet { bottom: auto; top: 50%; transform: translate(-50%, -50%); border-radius: 28px; border-bottom: 1px solid var(--line-2); padding-bottom: 22px; }
  }
  .grab { width: 40px; height: 5px; border-radius: 9px; background: var(--line-2); margin: 4px auto 10px; }
  .head { margin-bottom: 14px; }
  .x { width: 32px; height: 32px; border-radius: 50%; background: rgba(255, 255, 255, 0.08); color: var(--text-2); }
  .body { overflow-y: auto; margin: 0 -20px; padding: 0 20px 4px; }
</style>
