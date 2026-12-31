<script lang="ts">
  import { dev, unlock } from '../game/devmode.svelte.ts'
  let phrase = $state(''), note = $state('')
  async function submit(e: Event) { e.preventDefault(); note = 'Checking…'; const ok = await unlock(phrase); phrase = ''; note = ok ? '' : 'That’s not it.' }
</script>
<div class="curtain top" role="dialog" aria-label="Developer access"><h2>Workshop door</h2>
  <form onsubmit={submit}><input type="password" bind:value={phrase} placeholder="Passphrase" aria-label="Developer passphrase" autocomplete="off"><button class="b" disabled={!phrase || note=='Checking…'}>Open</button></form>
  <p role="alert">{note}</p><button class="b" onclick={() => dev.prompt = false}>Never mind</button></div>
