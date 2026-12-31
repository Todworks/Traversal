<script lang="ts">
  import { scale, fly } from 'svelte/transition'
  import Board2D from './Board2D.svelte'
  import Header from './Header.svelte'
  import Dock from './Dock.svelte'
  import Panels from './Panels.svelte'
  import Victory from './Victory.svelte'
  import Card from './Card.svelte'
  import DevPanel from './DevPanel.svelte'
  import Cinematic from './Cinematic.svelte'
  import Die from './Die.svelte'
  import Wheel from './Wheel.svelte'
  import { CARDS, type Card as CardType } from '../core/engine.ts'
  import { TILES } from '../game/cards.ts'
  import { attach, burst, music, play } from '../game/fx.ts'
  import DevGate from './DevGate.svelte'
  import { dev } from '../game/devmode.svelte.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p, skip = $bindable(true) }: { p: Play, skip?: boolean } = $props()
  const g = $derived(p.g), s = $derived(p.d.s), ui = $derived(p.ui), seats = $derived(p.seats())
  const me = $derived(g.P[g.cur])
  // svelte-ignore state_referenced_locally
  p.d.watch()
  addEventListener('pointerdown', () => music(), {once:true})
</script>
<div class={['table', s.cine && 'w-'+s.cine]}>
  <Header {p} />
  <Board2D {p} />
  <ul class="legend">{#each TILES as [k,n,d]}<li><i class="t {k}"></i><b>{n}</b> {d}</li>{/each}</ul>
  <Dock {p} />
</div>
{#if g.phase=='pass' && !p.table}
  <div class="curtain late" style:--c={seats[me.id].color}><h2>Pass to {me.name}{me.alive ? '' : '’s ghost'}</h2>
    {#if g.recap.length}<div class="note"><b>Last turn</b>{#each g.recap.slice(-6) as l}<p>{l}</p>{/each}</div>{/if}
    <p>Everyone else, eyes off the cards.</p><button class="b" onclick={() => { p.ready(); if (ui.reveal && !prefs.mute) play([392,494,587,784,988],'square',.12) }}>I’m {me.name}, I’m ready</button></div>
{:else if g.phase=='over'}<Victory {p} />{/if}
<Panels {p} />
{#if dev.prompt}<DevGate />{/if}
<canvas class="sparks" use:attach></canvas>
{#if ui.reveal && p.myTurn && me.special}
  <div class="curtain stage"><h2>Your secret power</h2><div class="rays"></div><div class="flip"><Card id={me.special} /></div>
    <button class="b go-btn" onclick={() => { me.seen = true; ui.reveal = false; burst(innerWidth/2,innerHeight*.4,['#ffd35c','#fff'],120,{power:1.8}) }}>Claim it</button></div>
{/if}
{#if ui.aim!=null && g.prompt}<button class="b unaim" onclick={() => ui.aim = null}>Undo aim</button>{/if}
{#if s.wheel}<Wheel {...s.wheel} />{/if}
{#if s.cine}{#key s.cine}<Cinematic id={s.cine} name={CARDS[s.cine as CardType][0]} />{/key}{/if}
{#if s.die}<Die n={s.die} />{/if}
{#if s.dealing}<div class="deal">{#each Array(16) as _,i}<i style:--x="{((i%g.P.length)-(g.P.length-1)/2)*26}vw" style:animation-delay="{i*.09}s"></i>{/each}<h2>Dealing…</h2></div>{/if}
{#if g.doom!=null && g.phase!='over'}<div class="doomclock" role="status">{g.doom} turns left</div>{/if}
{#if dev.unlocked && ui.panel!='replay'}<DevPanel e={{ ...p.e, dev: p.dev }} ready={g.phase=='turn' && !g.prompt} preview={p.preview} bind:skip />{/if}
<div class="calls" role="status">{#each s.calls as c (c.id)}<div class={c.t} in:scale={{start:.3}} out:fly={{y:-40}}>{c.text}</div>{/each}</div>
