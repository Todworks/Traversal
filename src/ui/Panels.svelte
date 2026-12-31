<script lang="ts">
  import Card from './Card.svelte'
  import Replay from './Replay.svelte'
  import Wardrobe from './Wardrobe.svelte'
  import HowTo from './HowTo.svelte'
  import Changelog from './Changelog.svelte'
  import { TILE_INFO, type CardId } from '../game/cards.ts'
  import { dev, lock } from '../game/devmode.svelte.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import { music } from '../game/fx.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p }: { p: Play } = $props()
  const g = $derived(p.g), ui = $derived(p.ui)
  // Leaving a match takes two taps.
  let sure = $state('')
  const confirm = (what: string, fn: () => void) => { if (sure==what) { sure = ''; fn() } else sure = what }
  const close = () => { sure = ''; ui.panel = null }
  const tile = $derived(ui.inspect?.startsWith('tile') ? g.T[Number(ui.inspect.slice(4))] : null)
</script>
{#if ui.panel=='menu'}
  <div class="curtain"><h2>Paused</h2><button class="b" onclick={() => ui.panel = 'wardrobe'}>Wardrobe</button>{#if dev.unlocked}<button class="b" onclick={lock}>Lock dev tools</button>{/if}
    <p>House rules</p>{#each ['sudden','crates'] as const as r}<label><input type="checkbox" checked={!g.off?.[r]} onchange={() => p.e.toggle(r)}> {r=='sudden' ? 'Sudden death' : 'Mystery crates'}</label>{/each}
    <label>Effects <input type="range" min="0" max="1" step=".1" bind:value={prefs.sfx}></label><label>Music <input type="range" min="0" max="1" step=".1" bind:value={prefs.music} onchange={music}></label>
    <button class="b" onclick={close}>Resume</button>
    {#if g.P.length}<button class="b" onclick={() => confirm('restart', () => p.start(g.P.map(q => q.name)))}>{sure=='restart' ? 'Tap again to restart' : 'Restart match'}</button>
      <button class="b" onclick={() => confirm('quit', () => { close(); if (p.table) p.table.leave(); else { ui.sel = null; p.e.reset() } })}>{sure=='quit' ? 'Tap again to end the match' : p.table ? 'Back to lobby' : 'Quit to setup'}</button>{/if}
    {#if !p.table}<a class="b" href="#home">Main menu (match is saved)</a>{/if}</div>
{:else if ui.panel=='log'}
  <div class="curtain"><h2>Match history</h2><ol class="note log">{#each g.log as l}<li>{l}</li>{/each}</ol><button class="b" onclick={close}>Close</button></div>
{:else if ui.panel=='wardrobe'}
  <Wardrobe onclose={close} />
{:else if ui.panel=='notes'}
  <Changelog onclose={close} />
{:else if ui.panel=='rules'}
  <HowTo onclose={close} />
{:else if ui.panel=='replay' && g.reel?.length}
  <Replay moments={g.reel} mute={prefs.mute} cast_list={g.P.map(q => ({ name:q.name, model:p.seats()[q.id].model, color:p.seats()[q.id].color }))} onclose={close} />
{/if}
{#if ui.inspect}<div class="curtain inspect" role="dialog" tabindex="-1" onclick={() => ui.inspect = null} onkeydown={() => ui.inspect = null}>
  {#if tile}<h2>{TILE_INFO[tile.k]}</h2>{#if tile.v}<p>Cracked.</p>{/if}{:else}<div class="big"><Card id={ui.inspect as CardId} /></div>{/if}<p>Tap to close</p></div>{/if}
