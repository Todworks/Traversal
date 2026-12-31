<script lang="ts">
  /** The phone: one screen, no scrolling. Status, map, what to do, your cards. */
  import Icon from '../ui/Icon.svelte'
  import MiniMap from './MiniMap.svelte'
  import { N } from '../core/maps.ts'
  import { choices, cardName, cardText, tier } from '../game/cards.ts'
  import { play } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { View, Intent } from '../core/match.ts'
  import { TAUNTS, type PublicSeat } from './net.ts'
  let { view, seats, send, say }: { view: View, seats: PublicSeat[], send: (i: Intent) => void, say: (i: number) => void } = $props()
  let picked = $state<string|null>(null), aim = $state<number|null>(null), sent = $state(false), whole = $state(false), react = $state(false)
  const me = $derived(view.players[view.seat])
  const mine = $derived(view.phase=='turn' && view.turn==view.seat)
  const hand = $derived(view.you.alive ? choices(view) : [])
  const chosen = $derived(hand.find(c => c.key==picked))
  const cells = $derived(view.prompt?.cells ?? [])
  /** While choosing a tile, zoom to the part of the board that matters so tiles are big enough to tap. */
  const area = $derived.by(() => {
    const full = { top:0, left:0, size:N }
    if (whole || !cells.length) return full
    // Picking anywhere on the board: aim roughly first, then zoom in around the aim.
    const points = cells.length>60 ? (aim==null ? [] : [aim]) : [...cells, me.pos]
    if (!points.length) return full
    const rows = points.map(i => i/N|0), cols = points.map(i => i%N)
    const size = Math.min(N, Math.max(7, Math.max(...rows)-Math.min(...rows)+3, Math.max(...cols)-Math.min(...cols)+3))
    const fit = (a: number[]) => Math.max(0, Math.min(N-size, Math.round((Math.min(...a)+Math.max(...a))/2-(size-1)/2)))
    return { top: fit(rows), left: fit(cols), size }
  })
  const act = (i: object) => { sent = true; picked = null; aim = null; send({ ...i, rev: view.rev } as Intent) }
  const status = $derived(view.phase=='over' ? 'Game over' : !mine ? view.players[view.turn].name+' is playing' : view.prompt ? view.prompt.text.replace('Tap a glowing tile for '+me.name+'.','Choose a tile') : view.you.alive ? 'Your turn: pick a card' : 'Haunt the board')
  $effect(() => { view; sent = false })
  $effect(() => { view.rev; picked = null; aim = null; whole = false })
  let was = false
  $effect(() => { if (mine && !was) { if (!prefs.mute) play([523,784]); try { navigator.vibrate?.(120) } catch {} } was = mine })
</script>
<div class={['handset', {mine}]} style:--c={seats[view.seat]?.color}>
  <header><b>{me.name}</b><span>{me.score} pts</span><small>Round {view.round}{view.doom!=null ? ` · ${view.doom} left` : ''}</small>
    <button class="pbtn" aria-pressed={prefs.mute} onclick={() => prefs.mute = !prefs.mute}>{prefs.mute ? 'Muted' : 'Sound'}</button></header>
  <p class="status" role="status">{status}</p>
  {#if view.phase=='over'}
    <ol class="final">{#each [...view.players].sort((a,b) => b.total-a.total) as q}<li class={{me:q.id==view.seat}}><b>{q.name}</b><span>{q.total}</span></li>{/each}</ol>
  {:else}
    <div class="mapbox"><MiniMap game={view} {seats} {cells} {aim} traps={view.traps} {area} onpick={i => aim = i} /></div>
    <p class="feed">{view.log.at(-1) ?? ''}</p>
    <div class="actions">
      {#if view.prompt}
        {#if cells.length}<button class="b go" disabled={sent || aim==null} onclick={() => act({ type:'pick', cell:aim })}>{aim==null ? 'Tap a lit tile' : 'Confirm'}</button>
          <button class="b" onclick={() => whole = !whole}>{whole ? 'Zoom' : 'Whole map'}</button>{/if}
        {#each view.prompt.options as label, index}<button class="b" disabled={sent} onclick={() => act({ type:'option', index })}>{label}</button>{/each}
        {#if view.prompt.cancel}<button class="b" disabled={sent} onclick={() => act({ type:'cancel' })}>{view.prompt.cancel}</button>{/if}
      {:else if view.you.stuck}<button class="b" onclick={() => act({ type:'giveUp' })}>I’m stuck, knock me out</button>
      {:else if chosen}
        <p class="about">{mine && chosen.why ? chosen.why : cardText(chosen.id)}</p>
        <button class="b go" disabled={!mine || sent || !!chosen.why} onclick={() => act(chosen.intent)}>{mine ? 'Play '+cardName(chosen.id) : 'Wait for your turn'}</button>
      {:else}<p class="about">{view.you.alive ? 'Tap a card to see what it does' : `Ghost · ${view.you.charges} charges`}</p>{/if}
    </div>
    {#if hand.length}<div class="pad-hand">{#each hand as c (c.key)}
      <button class={['pcard', tier(c.id), {on:picked==c.key, off:mine && c.why, power:c.intent.type!='step' && c.intent.type!='play'}]} aria-pressed={picked==c.key} onclick={() => picked = picked==c.key ? null : c.key}><Icon n={c.id} /><b>{cardName(c.id)}</b></button>{/each}</div>{/if}
  {/if}
  <div class="react">{#if react}{#each TAUNTS as t, i}<button class="pbtn" onclick={() => { say(i); react = false }}>{t}</button>{/each}{/if}<button class="pbtn" aria-expanded={react} onclick={() => react = !react}>{react ? 'Close' : 'React'}</button></div>
</div>
