<script>
  import { fly } from 'svelte/transition';
  import { app } from '../state.svelte.js';
</script>

{#if app.toast}
  {#key app.toast.id}
    <div class="toast" role="status" transition:fly={{ y: 30, duration: 250 }}>
      <span>{app.toast.text}</span>
      {#each app.toast.action ? [].concat(app.toast.action) : [] as a}
        <button onclick={() => { a.run(); app.toast = null; }}>{a.label}</button>
      {/each}
    </div>
  {/key}
{/if}

<style>
  .toast {
    position: fixed; z-index: 60; left: 50%; transform: translateX(-50%);
    bottom: calc(96px + var(--safe-b)); display: flex; gap: 14px; align-items: center;
    padding: 12px 16px 12px 18px; border-radius: 999px; white-space: nowrap;
    background: rgba(20, 22, 34, 0.9); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
    border: 1px solid var(--line-2); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5); font-size: 14px;
  }
  @media (min-width: 768px) { .toast { bottom: 28px; } }
  button { color: var(--accent); font-weight: 600; }
</style>
