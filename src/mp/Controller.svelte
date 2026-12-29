<script lang="ts">
  import { fly, scale } from 'svelte/transition'
  import Card from '../ui/Card.svelte'
  import MiniMap from './MiniMap.svelte'
  import { choices, cardName } from '../game/cards.ts'
  import { attach, burst, confetti, play } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { View, Intent } from '../core/match.ts'
  import { TAUNTS, type PublicSeat } from './net.ts'
  let { view, seats, send, say }: { view: View, seats: PublicSeat[], send: (i: Intent) => void, say: (i: number) => void } = $props()
  let picked = $state<string|null>(null), aim = $state<number|null>(null), sent = $state(false), big = $state(false), hush = $state(false)
  let splash = $state<{ id: number, kind: string, text: string }|null>(null)
  const me = $derived(view.players[view.seat])
  const mine = $derived(view.phase=='turn' && view.turn==view.seat)
  const hand = $derived(choices(view).map(c => ({ ...c, why: mine ? c.why : 'Not your turn' })))
  const chosen = $derived(hand.find(c => c.key==picked))
  const act = (i: object) => { sent = true; picked = null; aim = null; send({ ...i, rev: view.rev } as Intent) }
  /** The card leaves your hand with a flourish before the table answers. */
  function launch() {
    const el = document.querySelector<HTMLElement>('.handset .card.picked'); if (!el) return
    const r = el.getBoundingClientRect(), ghost = el.cloneNode(true) as HTMLElement
    ghost.classList.add('card-ghost'); Object.assign(ghost.style, { left:r.left+'px', top:r.top+'px', width:r.width+'px', height:r.height+'px', animation:'none' }); document.body.append(ghost)
    ghost.animate([{ transform:'none' }, { transform:`translate(${innerWidth/2-r.left-r.width/2}px,-40vh) scale(2.3) rotate(360deg)`, offset:.6 }, { transform:`translate(${innerWidth/2-r.left-r.width/2}px,-110vh) scale(.4) rotate(900deg)`, opacity:0 }], { duration:800, easing:'cubic-bezier(.3,.8,.4,1)' }).onfinish = () => ghost.remove()
    for (let i=0;i<6;i++) setTimeout(() => burst(innerWidth/2, innerHeight*(.8-i*.11), ['#ffd35c','#fff',seats[view.seat]?.color ?? '#fff'], 24), i*70)
    if (!prefs.mute) play([330,495,660,990,1320],'triangle',.05)
  }
  const tap = (cell: number) => { if (aim!=cell) aim = cell; else act({ type:'pick', cell }) }
  const taunt = (i: number) => { say(i); hush = true; setTimeout(() => hush = false, 2500) }
  function flash(kind: string, text: string, notes: number[], buzz: number[]) {
    splash = { id: Date.now(), kind, text }; setTimeout(() => splash = null, 1400)
    if (!prefs.mute) play(notes, kind=='out' ? 'sawtooth' : 'triangle')
    try { navigator.vibrate?.(buzz) } catch {}
    burst(innerWidth/2, innerHeight*.4, kind=='out' ? ['#e2604a','#2a1b12'] : ['#ffd35c',seats[view.seat]?.color ?? '#fff','#fff'], kind=='gold' ? 50 : 90, { coin: kind=='gold' })
    if (kind=='win') confetti()
  }
  // Personal moments, spotted by comparing each update with the one before.
  let was = { mine: false, alive: true, score: 0, phase: 'turn' }
  $effect(() => {
    view; sent = false
    const now = { mine, alive: view.you.alive, score: me.score, phase: view.phase }
    if (now.phase=='over' && was.phase!='over') { const best = Math.max(...view.players.map(q => q.total)); flash(me.total==best ? 'win' : 'turn', me.total==best ? 'You win!' : 'Game over', [523,659,784,1047], [200,80,200]) }
    else if (was.alive && !now.alive) flash('out','You’re out!',[220,160,90],[400])
    else if (!was.alive && now.alive) flash('turn','You’re back!',[392,523,784],[100,50,100])
    else if (now.score>was.score) flash('gold','+'+(now.score-was.score),[660,880,1320],[60])
    else if (now.mine && !was.mine) flash('turn', now.alive ? 'Your turn!' : 'Haunt them!', [523,784], [140,70,140])
    was = now
  })
  $effect(() => { view.rev; picked = null; aim = null })
</script>
<div class={['handset', {mine}]} style:--c={seats[view.seat]?.color}>
  <header><b>{me.name}</b><span>{me.score} pts</span><small>{view.you.alive ? `meter ${view.you.meter}/10` : `ghost · ${view.you.charges} charges`}</small></header>
  {#if view.phase=='over'}
    <h2>Final scores</h2>{#each [...view.players].sort((a,b) => b.total-a.total) as q, i}<p class="rank" in:fly={{x:-60,delay:i*200}}>{i+1}. <b>{q.name}</b> {q.total}</p>{/each}
  {:else}
    <h2 role="status">{mine ? (view.you.alive ? 'Your turn!' : 'Haunt the board') : view.players[view.turn].name+'’s turn'}</h2>
    <small>Round {view.round}{view.doom!=null ? ` · ${view.doom} turns left` : ''}</small>
    <div class={['mapwrap', {big, small: !big && !view.prompt?.cells.length}]}><MiniMap game={view} {seats} cells={view.prompt?.cells ?? []} {aim} traps={view.traps} onpick={tap} /></div>
    <button class="ic" aria-pressed={big} onclick={() => big = !big}>{big ? 'Fit map' : 'Zoom map'}</button>
    {#if view.prompt}
      <div class="note"><p>{view.prompt.text}{view.prompt.cells.length ? ' Tap once to aim, again to confirm.' : ''}</p>
        {#each view.prompt.options as label, index}<button class="b" disabled={sent} onclick={() => act({ type:'option', index })}>{label}</button>{/each}
        {#if view.prompt.cancel}<button class="b" disabled={sent} onclick={() => act({ type:'cancel' })}>{view.prompt.cancel}</button>{/if}</div>
    {:else}
      {#if view.you.stuck}<button class="b" onclick={() => act({ type:'giveUp' })}>I’m stuck, knock me out</button>{/if}
      {#if chosen && mine}<button class="b go" transition:scale disabled={sent || !!chosen.why} onclick={() => { launch(); act(chosen.intent) }}>Play {cardName(chosen.id)}</button>{/if}
      {#if view.you.alive}<div class="pad-hand">{#each hand as c (c.key)}<div in:fly={{y:80}} out:fly={{y:-160}}><Card id={c.id} why={mine ? c.why : ''} picked={picked==c.key} onclick={() => picked = picked==c.key ? null : c.key} /></div>{/each}</div>{/if}
    {/if}
    <p class="feed">{#each view.log.slice(-3) as l}{l}<br>{/each}</p>
  {/if}
  <div class="taunts">{#each TAUNTS as t, i}<button class="ic" disabled={hush} onclick={() => taunt(i)}>{t}</button>{/each}</div>
</div>
{#if splash}{#key splash.id}<div class="splash {splash.kind}" role="status" in:scale={{start:2.4}} out:fly={{y:-80}}><b>{splash.text}</b></div>{/key}{/if}
<canvas class="sparks" use:attach></canvas>
