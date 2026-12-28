<script lang="ts">
  import { CARDS, type createEngine } from '../core/engine.ts'
  let { e, ready, preview, skip = $bindable() }: { e: ReturnType<typeof createEngine>, ready: boolean, preview: (what: string) => void, skip: boolean } = $props()
  let open = $state(false)
  const KEYS = Object.keys(CARDS) as (keyof typeof CARDS)[]
  const SCENES = ['neuro','doom','mason','phantom','meteor','blackhole','midas','rewind','titan','splitter','wheel','die','replay','tension 0','tension 1','tension 2','tension 3']
</script>
<div class="dev">
  <button class="b" onclick={() => open = !open}> Dev {open ? '▾' : '▸'}</button>
  {#if open}<div class="note">
    <label><input type="checkbox" bind:checked={skip}> Skip handover screens</label>
    <h3>Preview effects</h3>{#each SCENES as s}<button onclick={() => preview(s)}>{s}</button>{/each}
    {#if ready}
      <h3>Give to current player (unlimited power plays)</h3>{#each KEYS as k}<button onclick={() => e.dev.give(k)}>{CARDS[k][0]}</button>{/each}
      <h3>Game state</h3>
      {#each [['+50 points',e.dev.points],['Clear hand',e.dev.clear],['Next round',e.dev.round],['Sudden death',e.dev.sudden],['Drop crate',e.dev.crate],['Holes around me',e.dev.holes],['Ghost a rival',e.dev.ghost],['End game',e.dev.end]] as [label,run]}<button onclick={run as () => void}>{label}</button>{/each}
    {:else}<p>Start a turn to give cards and change the game.</p>{/if}
  </div>{/if}
</div>
