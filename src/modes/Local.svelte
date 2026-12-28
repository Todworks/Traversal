<script lang="ts">
  /** Pass-and-play and solo testing on one device. */
  import GameScreen from '../ui/GameScreen.svelte'
  import Setup from '../ui/Setup.svelte'
  import { newState } from '../core/engine.ts'
  import { createPlay } from '../game/play.svelte.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import { read, write, KEY } from '../game/store.ts'
  import { untrack } from 'svelte'
  const stored = read(KEY), saved = stored?.v==newState().v ? stored : null
  const p = createPlay({ saved })
  let skip = $state(true), no3d = $state(false)
  // Save settled states only, so a reload can never re-roll a choice.
  $effect(() => { const json = JSON.stringify(p.g); if (!p.g.prompt || p.g.prompt.ghost) write(KEY, { ...JSON.parse(json), prompt:null }) })
  $effect(() => { if (prefs.dev && skip && p.g.phase=='pass') { const me = p.g.P[p.g.cur]; if (me) me.seen = true; untrack(() => { p.ui.sel = null; p.e.reveal() }) } })
</script>
<GameScreen {p} bind:skip onfail={() => { prefs.beyond = false; no3d = true }} />
{#if p.g.phase=='setup'}<Setup {p} {no3d} />{/if}
