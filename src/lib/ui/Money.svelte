<script>
  import { app } from '../state.svelte.js';
  import { euros } from '../domain/money.js';
  let { cents = 0, round = false, sign = false, class: cls = '' } = $props();
  let peek = $state(false);
  let timer;
  const hidden = $derived(app.settings.discreetMode && !peek);
  function reveal() {
    if (!app.settings.discreetMode) return;
    timer = setTimeout(() => { peek = true; setTimeout(() => (peek = false), 3000); }, 450);
  }
</script>

<span
  class="num {cls}"
  role="presentation"
  onpointerdown={reveal}
  onpointerup={() => clearTimeout(timer)}
  onpointerleave={() => clearTimeout(timer)}
>{hidden ? '•••• €' : euros(cents, { round, sign })}</span>
