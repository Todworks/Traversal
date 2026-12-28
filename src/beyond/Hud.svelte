<script lang="ts">
  import Art, { ART } from '../ui/Art.svelte'
  import Icon from '../ui/Icon.svelte'
  import Piece from '../ui/Piece.svelte'
  import { hold, drag } from '../game/actions.ts'
  import type { Model } from '../game/cosmetics.ts'
  export type HudCard = { key: string, id: string, name: string, desc: string, why: string, tier: string, picked: boolean, choose: () => void }
  type Plate = { id: number, name: string, color: string, model: Model, score: number, cards: number, meter: number, alive: boolean, up: boolean }
  let { plates, round, heat, turns, cards, selected, play, prompt, stuck, giveUp, drop, inspect, menu, cine, mute, sound, zoom, zoomer, log, rules }:
    { plates: Plate[], round: number, heat: number, turns: number|null, cards: HudCard[], selected: string, play: () => void, prompt: { text: string, buttons: { label: string, run: () => void }[] }|null, stuck: boolean, giveUp: () => void,
      drop: (pick: () => void, x: number, y: number) => void, inspect: (id: string) => void, menu: () => void, cine: { id: string, name: string }|null, mute: boolean, sound: () => void, zoom: boolean, zoomer: () => void, log: () => void, rules: () => void } = $props()
  const STAGE = ['Calm','Uneasy','Danger','Mayhem']
</script>
<div class={['hud', {cinema:cine}]}>
  <ul class="bplates">{#each plates as p}
    <li class={['bplate', {up:p.up, dead:!p.alive}]} style:--c={p.color} style:--m="{p.meter*3.6}deg">
      <span class="crest"><Piece model={p.model} color={p.color} /></span>
      <span><b>{p.name}</b><small>{p.alive ? p.cards+' cards' : 'ghost'}</small></span><strong>{p.score}</strong>
    </li>{/each}</ul>
  <div class="dial"><small>Round</small><b>{round}</b><span class="gauge">{#each [1,2,3] as n}<i class={{lit:heat>=n}}></i>{/each}</span><small>{turns!=null ? turns+' turns left' : STAGE[heat]}</small></div>
  <nav class="rail">
    <button onclick={menu}>Menu</button><button onclick={rules}>Rules</button><button onclick={log}>Log</button>
    <button aria-pressed={zoom} onclick={zoomer}>{zoom ? 'Wide' : 'Follow'}</button><button onclick={sound}>{mute ? 'Unmute' : 'Mute'}</button>
  </nav>
  {#if cine}{#key cine.id}<div class="callsign" role="status"><h2>{cine.name}</h2></div>{/key}{/if}
  <div class="command" aria-live="polite">
    {#if prompt}<div class="plaque"><p>{prompt.text}</p>{#each prompt.buttons as b}<button class="forge" onclick={b.run}>{b.label}</button>{/each}</div>
    {:else}
      {#if selected}<button class="forge big" onclick={play}>Play {selected}</button>{/if}
      {#if stuck}<button class="forge" onclick={giveUp}>I’m stuck, knock me out</button>{/if}
      <div class="arc" style:--n={cards.length}>{#each cards as c, i (c.key)}
        <button class={['relic-card', c.id, c.tier, {picked:c.picked, off:c.why}]} style:--i={i-(cards.length-1)/2} aria-disabled={!!c.why} onclick={c.choose} use:drag={(x,y) => drop(c.choose,x,y)} use:hold={() => inspect(c.id)}>
          <span class="rc-face">{#if c.id in ART}<Art id={c.id} />{:else}<Icon n={c.id} />{/if}</span><b>{c.name}</b><small>{c.why || c.desc}</small>
        </button>{/each}</div>
    {/if}
  </div>
</div>
