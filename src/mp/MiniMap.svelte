<script lang="ts">
  import Piece from '../ui/Piece.svelte'
  import { N } from '../core/maps.ts'
  import type { Public } from '../core/match.ts'
  import type { PublicSeat } from './net.ts'
  let { game, seats, cells, aim, traps, area, onpick }: { game: Public, seats: PublicSeat[], cells: number[], aim: number|null, traps: number[], area: { top: number, left: number, size: number }, onpick: (i: number) => void } = $props()
  const shown = $derived(Array.from({length: area.size*area.size}, (_,i) => (area.top+(i/area.size|0))*N+area.left+i%area.size))
  const glyph = (k: string, x: number, got?: boolean) => k=='pt' ? (got ? '✓' : x) : k=='ret' || k=='home' ? '⌂' : k=='pad' ? '↑→↓←'[x] : k=='swp' ? '⇄' : ''
</script>
<div class="mp-board" style:--n={area.size}>
  {#each shown as i (i)}
    {@const t = game.tiles[i]}
    {@const who = game.players.find(p => p.alive && p.pos==i)}
    {@const hole = t.v>1 && !who && (t.k=='' || t.k=='pt')}
    <button class={['mt', hole ? 'hole' : t.k, {go:cells.includes(i), aim:aim==i, crack:t.v==1 && !hole}]} style:background-color={game.homes.indexOf(i)>=0 && seats[game.homes.indexOf(i)] ? seats[game.homes.indexOf(i)].color+'aa' : null}
      aria-label="row {(i/N|0)+1} column {i%N+1}" tabindex={cells.includes(i) ? 0 : -1} onclick={() => cells.includes(i) && onpick(i)}>
      {#if who}<span class={['mpawn', {now:who.id==game.turn}]}><Piece {...seats[who.id]} /></span>
      {:else if game.crates.includes(i)}?{:else if traps.includes(i)}✕{:else if !hole}{glyph(t.k,t.x,t.got)}{/if}
    </button>
  {/each}
</div>
