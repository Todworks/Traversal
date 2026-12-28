<script lang="ts">
  import Piece from '../ui/Piece.svelte'
  import { N } from '../core/maps.ts'
  import type { Public } from '../core/match.ts'
  import type { Seat } from './net.ts'
  let { game, seats, cells = [], aim = null, traps = [], onpick }: { game: Public, seats: Pick<Seat,'model'|'color'>[], cells?: number[], aim?: number|null, traps?: number[], onpick?: (i: number) => void } = $props()
  const glyph = (k: string, x: number, got?: boolean) => k=='pt' ? (got ? '✓' : x) : k=='ret' || k=='home' ? '⌂' : k=='pad' ? '↑→↓←'[x] : k=='swp' ? '⇄' : ''
</script>
<div class="mp-board" style:--n={N}>
  {#each game.tiles as t, i}
    {@const who = game.players.find(p => p.alive && p.pos==i)}
    {@const hole = t.v>1 && !who && (t.k=='' || t.k=='pt')}
    <button class={['mt', hole ? 'hole' : t.k, {go:cells.includes(i), aim:aim==i, crack:t.v==1}]} style:background={game.homes.indexOf(i)>=0 && seats[game.homes.indexOf(i)] ? seats[game.homes.indexOf(i)].color+'aa' : null}
      aria-label="row {(i/N|0)+1} column {i%N+1}" tabindex={cells.includes(i) ? 0 : -1} onclick={() => cells.includes(i) && onpick?.(i)}>
      {#if who}<span class={['mpawn', {now:who.id==game.turn}]}><Piece model={seats[who.id].model} color={seats[who.id].color} /></span>
      {:else if game.crates.includes(i)}?{:else if traps.includes(i)}✕{:else if !hole}{glyph(t.k,t.x,t.got)}{/if}
    </button>
  {/each}
</div>
