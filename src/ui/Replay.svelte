<script lang="ts">
  import Art, { ART } from './Art.svelte'
  import Piece from './Piece.svelte'
  import { cast, burst, confetti } from '../game/fx.ts'
  import type { Moment } from '../core/engine.ts'
  import type { Model } from '../game/cosmetics.ts'
  let { moments, cast_list, mute, onclose }: { moments: Moment[], cast_list: { name: string, model: Model, color: string }[], mute: boolean, onclose: () => void } = $props()
  // Countdown order: the best moment is saved for last.
  const reel = $derived([...moments].sort((a,b) => a.worth-b.worth))
  let n = $state(0), act = $state<'title'|'chase'|'hit'|'photo'|'album'>('title')
  const m = $derived(reel[n])
  const LENGTH = { title:1800, chase:2200, hit:1700, photo:3600 }
  const QUIP = { stomp:'Flattened.', revenge:'You had that coming.', gold:'Cha-ching!', super:'Unleashed.' }
  const sound = (s: string) => { if (!mute) cast(s) }
  $effect(() => {
    if (act=='album') { confetti(); sound('cheer'); return }
    sound({ title:'reel', chase:'drumroll', hit:'impact', photo:'shutter' }[act])
    if (act=='hit') burst(innerWidth/2, innerHeight/2, m.kind=='gold' ? ['#ffd35c','#fff1b0'] : ['#e8d5ab','#c0392b','#fff'], 110, { coin: m.kind=='gold', power: 2 })
    const t = setTimeout(() => {
      if (act=='title') act = 'chase'; else if (act=='chase') act = 'hit'; else if (act=='hit') act = 'photo'
      else if (n<reel.length-1) { n++; act = 'title' } else act = 'album'
    }, LENGTH[act])
    return () => clearTimeout(t)
  })
  const col = (i: number, m: Moment) => Math.max(0,Math.min(6, i%15-m.left)), row = (i: number, m: Moment) => Math.max(0,Math.min(6, (i/15|0)-m.top))
  const again = () => { n = 0; act = 'title' }
</script>

{#snippet scene(m: Moment, mode: string)}
  <div class="mini {mode} {m.kind}" style:--x={col(m.to,m)} style:--y={row(m.to,m)} style:--dx={col(m.from,m)-col(m.to,m) || -3} style:--dy={row(m.from,m)-row(m.to,m) || -3}>
    {#each m.tiles as t}<i class={['t', t.k, {hole:t.v>1 && t.k=='', crack:t.v==1}]}>{t.k=='pt' ? t.x : ''}</i>{/each}
    {#if m.victim!=null}<span class="actor prey"><Piece big model={cast_list[m.victim].model} color={cast_list[m.victim].color} /></span>{/if}
    <span class="actor hero-pawn"><Piece big model={cast_list[m.who].model} color={cast_list[m.who].color} /></span>
    <b class="ring"></b>
  </div>
{/snippet}

<div class="reel" role="dialog" aria-label="Highlight reel">
  <div class="grain"></div>
  {#if act=='album'}
    <h2>Remember these?</h2>
    <div class="album">{#each reel as s, i}<figure class="polaroid" style:--r="{(i-1)*6}deg" style:animation-delay="{i*.25}s">{@render scene(s,'still')}<figcaption>Round {s.round}<br><b>{s.text}</b></figcaption></figure>{/each}</div>
    <div><button class="b" onclick={again}>Watch again</button><button class="b" onclick={onclose}>Close</button></div>
  {:else}
    {#key n+act}
      {#if act=='title'}
        <div class="title"><small>{n==reel.length-1 ? 'And the biggest moment of all…' : `Moment ${n+1} of ${reel.length}`}</small><h2>Round {m.round}</h2><p>{cast_list[m.who].name}{m.victim!=null ? ' vs '+cast_list[m.victim].name : ' makes a move'}</p></div>
      {:else if act=='photo'}
        <figure class="polaroid solo">{@render scene(m,'still')}<figcaption><b>{m.text}</b><br>{QUIP[m.kind]}</figcaption></figure>
      {:else}
        <div class="stage-wrap">{@render scene(m,act)}
          {#if m.card && m.card in ART}<div class="relic"><Art id={m.card} /></div>{/if}
          {#if act=='hit'}<strong class="word">{ {stomp:'SPLAT!',revenge:'REVENGE!',gold:'+'+m.value,super:'BOOM!'}[m.kind] }</strong>{/if}
        </div>
      {/if}
    {/key}
    <i class="letterbox top"></i><i class="letterbox low"></i>
    <button class="b skip" onclick={() => act = 'album'}>Skip</button>
  {/if}
</div>
