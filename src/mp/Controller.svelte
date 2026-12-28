<script lang="ts">
  import Card from '../ui/Card.svelte'
  import MiniMap from './MiniMap.svelte'
  import { choices, cardName } from '../game/cards.ts'
  import type { View, Intent } from '../core/match.ts'
  import type { Seat } from './net.ts'
  let { view, seats, send }: { view: View, seats: Pick<Seat,'model'|'color'>[], send: (i: Intent) => void } = $props()
  let picked = $state<string|null>(null), aim = $state<number|null>(null), sent = $state(-1)
  const me = $derived(view.players[view.seat])
  const mine = $derived(view.phase=='turn' && view.turn==view.seat)
  const busy = $derived(sent==view.rev)
  const hand = $derived(choices(view).map(c => ({ ...c, why: mine ? c.why : 'Not your turn' })))
  const chosen = $derived(hand.find(c => c.key==picked))
  const act = (i: object) => { sent = view.rev; picked = null; aim = null; send({ ...i, rev: view.rev } as Intent) }
  const tap = (cell: number) => { if (aim!=cell) aim = cell; else act({ type:'pick', cell }) }
  $effect(() => { view.rev; picked = null; aim = null })
  let wasMine = false
  $effect(() => { if (mine && !wasMine) try { navigator.vibrate?.([140,70,140]) } catch {} wasMine = mine })
</script>
<div class={['pad', {mine}]} style:--c={seats[view.seat]?.color}>
  <header><b>{me.name}</b><span>{me.score} pts</span><small>{view.you.alive ? `meter ${view.you.meter}/10` : `ghost · ${view.you.charges} charges`}</small></header>
  {#if view.phase=='over'}
    <h2>Game over</h2>{#each [...view.players].sort((a,b) => b.total-a.total) as p}<p><b>{p.name}</b> {p.total}</p>{/each}
  {:else}
    <h2 role="status">{mine ? (view.you.alive ? 'Your turn!' : 'Haunt the board') : view.players[view.turn].name+'’s turn'}</h2>
    <small>Round {view.round}{view.doom!=null ? ` · ${view.doom} turns left` : ''}</small>
    <MiniMap game={view} {seats} cells={view.prompt?.cells ?? []} {aim} traps={view.traps} onpick={tap} />
    {#if view.prompt}
      <div class="note"><p>{view.prompt.text}{view.prompt.cells.length ? ' Tap once to aim, again to confirm.' : ''}</p>
        {#each view.prompt.options as label, index}<button class="b" disabled={busy} onclick={() => act({ type:'option', index })}>{label}</button>{/each}
        {#if view.prompt.cancel}<button class="b" disabled={busy} onclick={() => act({ type:'cancel' })}>{view.prompt.cancel}</button>{/if}</div>
    {:else}
      {#if view.you.stuck}<button class="b" onclick={() => act({ type:'giveUp' })}>I’m stuck, knock me out</button>{/if}
      {#if chosen && mine}<button class="b go" disabled={busy || !!chosen.why} onclick={() => act(chosen.intent)}>Play {cardName(chosen.id)}</button>{/if}
      {#if view.you.alive}<div class="pad-hand">{#each hand as c (c.key)}<Card id={c.id} why={mine ? c.why : ''} picked={picked==c.key} onclick={() => picked = picked==c.key ? null : c.key} />{/each}</div>{/if}
    {/if}
    <p class="feed">{#each view.log.slice(-3) as l}{l}<br>{/each}</p>
  {/if}
</div>
