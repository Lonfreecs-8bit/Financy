<script>
  import Sheet from '../ui/Sheet.svelte';
  import { app, setSettings, toast } from '../state.svelte.js';
  import { toCents, centsToInput } from '../domain/money.js';
  let { close } = $props();
  let v = $state(app.settings.startingBalance ? centsToInput(app.settings.startingBalance) : '');
  async function submit(e) {
    e.preventDefault();
    const neg = v.trim().startsWith('-');
    const c = v.trim() === '' ? 0 : toCents(v.replace('-', ''));
    if (Number.isNaN(c)) return toast('Montant invalide');
    await setSettings({ startingBalance: neg ? -c : c, startingBalanceDate: app.date });
    close();
    toast('Solde enregistré');
  }
</script>

<Sheet onclose={close} title="Solde de départ">
  <form class="stack" onsubmit={submit}>
    <p class="muted" style="margin:0">Le montant sur ton compte aujourd’hui. Financy l’ajuste ensuite avec tes saisies.</p>
    <input inputmode="decimal" bind:value={v} placeholder="0" autofocus />
    <button class="btn primary">Enregistrer</button>
  </form>
</Sheet>
