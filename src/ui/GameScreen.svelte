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
  import Board3D from '../beyond/Board3D.svelte'
  import Hud from '../beyond/Hud.svelte'
  import '../beyond/beyond.css'
  import { CARDS, type Card as CardType } from '../core/engine.ts'
  import { TILES, cardName, cardText, tier } from '../game/cards.ts'
  import { attach, burst, music, play } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p, onfail, skip = $bindable(true) }: { p: Play, onfail: () => void, skip?: boolean } = $props()
  const g = $derived(p.g), s = $derived(p.d.s), ui = $derived(p.ui), seats = $derived(p.seats())
  const beyond = $derived(p.beyond()), me = $derived(g.P[g.cur]), heat = $derived(p.d.heat())
  // svelte-ignore state_referenced_locally
  p.d.watch()
  addEventListener('pointerdown', () => music(), {once:true})
  $effect(() => { document.body.classList.toggle('beyond',beyond); return () => document.body.classList.remove('beyond') })
  const snapshot = $derived({ tiles: g.T.map(t => ({...t})), current: me?.id ?? 0, targets: [...(g.prompt?.cells ?? p.targets)], aim: ui.aim, map: g.map ?? 'classic', heat, zoom: prefs.zoom,
    attract: g.phase=='setup', via: g.via ?? 'step', crates: [...g.crates], traps: !p.table && me && !me.alive ? [...g.traps] : [],
    spirits: g.P.filter(q => !q.alive).map(q => ({ id:q.id, pos:q.pos, color:seats[q.id].color })),
    pawns: g.P.map(q => ({ id:q.id, pos: s.shown[q.id] ?? q.pos, alive:q.alive, titan:q.titan>0, color: seats[q.id].color, model: seats[q.id].model })) })
  const deck = $derived(p.hand.map(c => ({ key:c.key, id:c.id, name:cardName(c.id), desc:cardText(c.id), why:c.why, tier:tier(c.id), picked:ui.sel==c.key, choose:() => p.select(c) })))
  const plates = $derived(g.P.map(q => ({ id:q.id, name:q.name, color:seats[q.id].color, model:seats[q.id].model, score:q.score, cards:q.hand.length, meter:q.super ? 100 : q.meter*10, alive:q.alive, up:q.id==g.cur })))
  const prompt = $derived(!g.prompt ? null : { text: g.prompt.text, buttons: g.prompt.busy || p.table ? [] : [...(g.prompt.options ?? []).map((o,index) => ({ label:o.label, run:() => p.send({ type:'option', index } as never) })), { label: g.prompt.ghost ? 'Skip' : g.prompt.done ? 'Done' : 'Cancel', run:() => p.send({ type:'cancel' }) }] })
</script>
<div class={['table', beyond && 'beyond', s.cine && !beyond && 'w-'+s.cine]}>
  <Header {p} />
  {#if beyond}<Board3D bind:view={ui.view} {snapshot} onpick={p.tap} {onfail} />{:else}<Board2D {p} />{/if}
  <ul class="legend">{#each TILES as [k,n,d]}<li><i class="t {k}"></i><b>{n}</b> {d}</li>{/each}</ul>
  <Dock {p} />
</div>
{#if beyond && g.phase!='setup' && g.phase!='over'}<Hud {plates} round={g.round} {heat} turns={g.doom} cards={deck} selected={p.chosen ? cardName(p.chosen.id) : ''} play={p.playChosen} {prompt} stuck={!!p.current?.you.stuck && !g.prompt} giveUp={() => p.send({ type:'giveUp' })}
  drop={(choose,x,y) => { const c = p.hand.find(h => deck.find(d => d.key==h.key)?.choose==choose); if (c) p.drop(c,x,y) }} inspect={(id) => ui.inspect = id} menu={() => ui.panel = 'menu'} rules={() => ui.panel = 'rules'} log={() => ui.panel = 'log'}
  cine={s.cine ? {id:s.cine, name:CARDS[s.cine as CardType][0]} : null} mute={prefs.mute} sound={() => prefs.mute = !prefs.mute} zoom={prefs.zoom} zoomer={() => prefs.zoom = !prefs.zoom} />{/if}
{#if g.phase=='pass' && !p.table}
  <div class="curtain late" style:--c={seats[me.id].color}><h2>Pass to {me.name}{me.alive ? '' : '’s ghost'}</h2>
    {#if g.recap.length}<div class="note"><b>Last turn</b>{#each g.recap.slice(-6) as l}<p>{l}</p>{/each}</div>{/if}
    <p>Everyone else, eyes off the cards.</p><button class="b" onclick={() => { p.ready(); if (ui.reveal && !prefs.mute) play([392,494,587,784,988],'square',.12) }}>I’m {me.name}, I’m ready</button></div>
{:else if g.phase=='over'}<Victory {p} />{/if}
<Panels {p} />
<canvas class="sparks" use:attach></canvas>
{#if ui.reveal && p.myTurn && me.special}
  <div class="curtain stage"><h2>Your secret power</h2><div class="rays"></div><div class="flip"><Card id={me.special} /></div>
    <button class="b go-btn" onclick={() => { me.seen = true; ui.reveal = false; burst(innerWidth/2,innerHeight*.4,['#ffd35c','#fff'],120,{power:1.8}) }}>Claim it</button></div>
{/if}
{#if ui.aim!=null && g.prompt}<button class="b unaim" onclick={() => ui.aim = null}>Undo aim</button>{/if}
{#if s.wheel}<Wheel {...s.wheel} />{/if}
{#if s.cine && !beyond}{#key s.cine}<Cinematic id={s.cine} name={CARDS[s.cine as CardType][0]} />{/key}{/if}
{#if s.die && !beyond}<Die n={s.die} />{/if}
{#if s.dealing}<div class="deal">{#each Array(16) as _,i}<i style:--x="{((i%g.P.length)-(g.P.length-1)/2)*26}vw" style:animation-delay="{i*.09}s"></i>{/each}<h2>Dealing…</h2></div>{/if}
{#if g.doom!=null && g.phase!='over'}<div class="doomclock" role="status">{g.doom} turns left</div>{/if}
{#if prefs.dev && ui.panel!='replay'}<DevPanel e={{ ...p.e, dev: p.dev }} ready={g.phase=='turn' && !g.prompt} preview={p.preview} bind:skip />{/if}
<div class="calls" role="status">{#each s.calls as c (c.id)}<div class={c.t} in:scale={{start:.3}} out:fly={{y:-40}}>{c.text}</div>{/each}</div>
