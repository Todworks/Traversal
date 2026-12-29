<script lang="ts">
  import Card from './Card.svelte'
  import Replay from './Replay.svelte'
  import { CARDS, type Card as CardType } from '../core/engine.ts'
  import { TILES, TILE_INFO, type CardId } from '../game/cards.ts'
  import { STYLES } from '../game/cosmetics.ts'
  import { LOG } from '../game/changelog.ts'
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
{#snippet legend()}{#each TILES as [k,n,d]}<li><i class="t {k}"></i><b>{n}</b> {d}</li>{/each}{/snippet}
{#if ui.panel=='menu'}
  <div class="curtain"><h2>Paused</h2><button class="b" onclick={() => ui.panel = 'wardrobe'}>Wardrobe</button><label><input type="checkbox" bind:checked={prefs.dev}> Dev mode</label>
    <p>House rules</p>{#each ['sudden','crates'] as const as r}<label><input type="checkbox" checked={!g.off?.[r]} onchange={() => p.e.toggle(r)}> {r=='sudden' ? 'Sudden death' : 'Mystery crates'}</label>{/each}
    <label>Effects <input type="range" min="0" max="1" step=".1" bind:value={prefs.sfx}></label><label>Music <input type="range" min="0" max="1" step=".1" bind:value={prefs.music} onchange={music}></label>
    <button class="b" onclick={close}>Resume</button>
    {#if g.P.length}<button class="b" onclick={() => confirm('restart', () => p.start(g.P.map(q => q.name)))}>{sure=='restart' ? 'Tap again to restart' : 'Restart match'}</button>
      <button class="b" onclick={() => confirm('quit', () => { close(); if (p.table) p.table.leave(); else { ui.sel = null; p.e.reset() } })}>{sure=='quit' ? 'Tap again to end the match' : p.table ? 'Back to lobby' : 'Quit to setup'}</button>{/if}
    {#if !p.table}<a class="b" href="#home">Main menu (match is saved)</a>{/if}</div>
{:else if ui.panel=='log'}
  <div class="curtain"><h2>Match history</h2><ol class="note log">{#each g.log as l}<li>{l}</li>{/each}</ol><button class="b" onclick={close}>Close</button></div>
{:else if ui.panel=='wardrobe'}
  <div class="curtain top"><h2>Wardrobe</h2>
    {#each Object.entries(STYLES) as [kind,list]}<p>{kind=='board' ? 'Board style' : kind=='table' ? 'Table' : 'Card style'}</p><div class="maps">{#each Object.entries(list) as [id,name]}<button class={['mapcard', 'swatch-'+kind+'-'+id, {on:prefs.look[kind as 'board']==id}]} onclick={() => prefs.look[kind as 'board'] = id}><i></i>{name}</button>{/each}</div>{/each}
    <button class="b" onclick={close}>Done</button></div>
{:else if ui.panel=='notes'}
  <div class="curtain top"><h2>Update log</h2>
    {#each LOG as u}<article class={['note','update',{major:u.major}]}><header><b>{u.v} — {u.title}</b><span>{u.major ? 'Major update' : 'Patch'} · {u.date}</span></header><ul>{#each u.notes as line}<li>{line}</li>{/each}</ul></article>{/each}
    <button class="b" onclick={close}>Close</button></div>
{:else if ui.panel=='rules'}
  <div class="curtain"><h2>Rules</h2>
    <p>Each turn: draw 1 card (hand limit 5), play up to one power card, then move once.</p>
    <p>A second landing collapses a tile. Stomped or stuck players become ghosts. Last one standing gets +40; at the end, +30 each for most stomps, most fresh tiles cracked and most cards played. Gold on back-to-back turns multiplies (×2, ×3). Crates drop every 3rd round with an Epic card. Stomps spin a bonus wheel. Ghosts save charges to set traps. Cards still in hand cost 2 (common), 3 (uncommon), 6 (rare) or 12 (epic).</p>
    <ul class="legend show">{@render legend()}</ul>
    <p><b>15×15 board.</b> Fill your Super meter with stomps, gold, crates and fresh tiles (double speed in last place) to earn a Supercard. Stomp whoever last stomped you for +25. A ghost can return once for 4 charges. Sudden death starts at round 12. Drag a card onto the board, or long-press to inspect.</p>
    <div class="grid">{#each Object.keys(CARDS) as k}<Card id={k as CardType} />{/each}</div>
    <button class="b" onclick={close}>Close</button></div>
{:else if ui.panel=='replay' && g.reel?.length}
  <Replay moments={g.reel} mute={prefs.mute} cast_list={g.P.map(q => ({ name:q.name, model:p.seats()[q.id].model, color:p.seats()[q.id].color }))} onclose={close} />
{/if}
{#if ui.inspect}<div class="curtain inspect" role="dialog" tabindex="-1" onclick={() => ui.inspect = null} onkeydown={() => ui.inspect = null}>
  {#if tile}<h2>{TILE_INFO[tile.k]}</h2>{#if tile.v}<p>Cracked.</p>{/if}{:else}<div class="big"><Card id={ui.inspect as CardId} /></div>{/if}<p>Tap to close</p></div>{/if}
