<script lang="ts">
  import Piece from './Piece.svelte'
  import { MAPS, makeBoard, HOMES3, type MapId } from '../core/maps.ts'
  import { HOME } from '../core/engine.ts'
  import { COLORS, MODELS, TRAILS, type Model } from '../game/cosmetics.ts'
  import { LOG, VERSION } from '../game/changelog.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import { read, write, KEY } from '../game/store.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p, no3d }: { p: Play, no3d: boolean } = $props()
  let names = $state<string[]>(read(KEY+'n') ?? ['Ruby','Bo','',''])
  let map = $state<MapId>('classic'), error = $state('')
  const count = $derived(Math.max(2,names.filter(s => s.trim()).length))
  $effect(() => { p.g.map = map; p.g.T = makeBoard(map,count); p.g.homes = count==3 && map=='random' ? HOMES3 : HOME })
  const seats = $derived(prefs.look.seats)
  function cycle(i: number) { const keys = Object.keys(MODELS) as Model[]; prefs.look.seats[i].model = keys[(keys.indexOf(seats[i].model)+1)%keys.length] }
  function start() {
    const n = names.map(s => s.trim()).filter(Boolean)
    if (n.length<2) error = 'Add at least two names.'
    else if (new Set(n.map(s => s.toLowerCase())).size<n.length) error = 'Each player needs a different name.'
    else { write(KEY+'n',names); p.start(n, p.ui.destiny, map) }
  }
</script>
<div class="curtain setup"><h1 class="logo">Traversal</h1>{#if prefs.beyond}<div class="beyond-mark">BEYOND</div>{/if}<button class="version" onclick={() => p.ui.panel = 'notes'}>Version {VERSION} · What’s new: {LOG[0].title} ›</button><p>Pull up a chair</p>
  <div class="seats">{#each names as _, i}{@const n = names[i].trim() ? names.slice(0,i).filter(s => s.trim()).length : i}
    <div class={['seat', {empty:!names[i].trim()}]} style:--c={seats[n].color}>
      <button class="model" aria-label="Change pawn model" onclick={() => cycle(n)}><Piece big model={seats[n].model} color={seats[n].color} /><small>{seats[n].model} ↻</small></button>
      <input bind:value={names[i]} maxlength="12" placeholder="Empty seat" aria-label="Player {i+1}">
      {#if names[i].trim()}<div class="swatches">{#each COLORS as c}<button style:background={c} class={{on:seats[n].color==c}} disabled={seats.some((s,j) => j!=n && s.color==c)} aria-label="Colour {c}" onclick={() => prefs.look.seats[n].color = c}></button>{/each}</div>
      <select bind:value={prefs.look.seats[n].trail} aria-label="Trail">{#each Object.keys(TRAILS) as t}<option value={t}>{t=='none' ? 'No trail' : t+' trail'}</option>{/each}</select>{/if}
    </div>{/each}</div>
  <p>Choose your battlefield</p>
  <div class="maps">{#each Object.entries(MAPS) as [id,name]}<button class={['mapcard', id, {on:map==id}]} aria-pressed={map==id} onclick={() => map = id as MapId}><i></i>{name}</button>{/each}</div>
  <label><input type="checkbox" bind:checked={p.ui.destiny}> Final Destiny in play</label>
  <button class="b go-btn" onclick={start}>Deal the cards</button><p role="alert">{error}</p>
  <div><button class="b" onclick={() => p.ui.panel = 'rules'}>Rules</button><button class="b" onclick={() => p.ui.panel = 'wardrobe'}>Wardrobe</button><button class="b" onclick={() => p.ui.panel = 'notes'}>Update log</button><a class="b" href="#host">Multiplayer</a></div>
  <label><input type="checkbox" bind:checked={prefs.dev}> Dev mode (for testing)</label>
  {#if no3d}<p role="alert">This device couldn’t start 3D graphics, so you’re on the classic board.</p>{/if}
  <button class={['portal', {inside:prefs.beyond}]} onclick={() => { prefs.beyond = !prefs.beyond; document.querySelector('.setup')?.scrollTo({top:0,behavior:'smooth'}) }}>
    <i></i><small>{prefs.beyond ? 'Return to' : 'Step into'}</small><strong>{prefs.beyond ? 'Classic Traversal' : 'TRAVERSAL: BEYOND'}</strong><small>{prefs.beyond ? 'The original tabletop' : 'Same rules. A whole new world of 3D.'}</small></button>
</div>
