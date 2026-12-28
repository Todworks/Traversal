<script lang="ts">
  import Icon from './Icon.svelte'
  import { held } from '../core/engine.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p }: { p: Play } = $props()
  const g = $derived(p.g)
</script>
<header>
  <h1>Traversal</h1>
  {#each g.P as q}
    <div class={['mat', {now:q.id==g.cur, dead:!q.alive}]} style:--c={p.seats()[q.id].color}><b>{q.name}</b><span>{q.score} pts</span><i class="meter" title="Super meter" style:--m="{q.super ? 100 : q.meter*10}%"></i><small>{q.alive ? q.hand.length+' cards' : 'ghost · '+q.charges+' charges'}{q.frozen ? ' · frozen' : ''}{q.streak ? ' · streak ×'+Math.min(3,q.streak+1) : ''}{p.myTurn && q.id==g.cur ? ' · ends at '+(q.score-held(q)) : ''}</small></div>
  {/each}
  <button class="ic" onclick={() => p.ui.panel = 'log'}>Log</button>
  <button class="ic" aria-pressed={prefs.fast} onclick={() => prefs.fast = !prefs.fast}>{prefs.fast ? 'Fast' : 'Normal'}</button>
  <button class="ic" aria-pressed={prefs.zoom} onclick={() => prefs.zoom = !prefs.zoom}>{prefs.zoom ? 'Fit' : 'Zoom'}</button>
  <button class="ic" onclick={() => p.ui.panel = 'menu'}>Menu</button>
  <button class="ic" aria-label="Rules" onclick={() => p.ui.panel = 'rules'}><Icon n="rules" /></button>
  <button class="ic" aria-label={prefs.mute ? 'Unmute' : 'Mute'} onclick={() => prefs.mute = !prefs.mute}><Icon n={prefs.mute?'mute':'sound'} /></button>
</header>
