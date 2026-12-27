<script lang="ts">
  import Piece from '../Piece.svelte'
  import { COLORS, MODELS, TRAILS, type Model } from '../cosmetics.ts'
  import { MAPS, type MapId } from '../maps.ts'
  import { join, type Lobby, type Profile } from './net.ts'
  let { code }: { code: string } = $props()
  const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
  const write = (k: string, v: string) => { try { localStorage.setItem(k,v) } catch {} }
  const token = read('traversal-token') ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
  write('traversal-token',token)
  const stored = (() => { try { return JSON.parse(read('traversal-profile') ?? 'null') as Profile|null } catch { return null } })()
  let me = $state<Profile>(stored ?? { name:'', model:'pawn', color: COLORS[Math.random()*COLORS.length|0], trail:'none' })
  let status = $state('connecting'), lobby = $state<Lobby|null>(null), you = $state(-1), problem = $state(''), wanted = read('traversal-seat')
  const sit = () => { problem = ''; write('traversal-profile',JSON.stringify(me)); wanted = read('traversal-room-code'); link.send({ type:'join', token, profile: $state.snapshot(me) }) }
  // svelte-ignore state_referenced_locally
  const link = join(code, m => {
    if (m.type=='lobby') { lobby = m.lobby; you = m.you; if (you>=0) write('traversal-seat',code) }
    else { problem = m.reason; you = -1; write('traversal-seat','') }
  }, s => { status = s; if (s=='open' && wanted==code) setTimeout(sit) })
  $effect(() => () => link.close())
  const stand = () => { link.send({ type:'leave' }); you = -1; wanted = ''; write('traversal-seat','') }
  const models = Object.keys(MODELS) as Model[]
</script>
<main class="mp">
  <h1 class="logo">Traversal</h1><p>Room <b class="code">{code}</b></p>
  <p role="status">{status=='open' ? 'Connected to the table' : status=='noroom' ? 'No table found with that code. Still trying…' : status=='lost' ? 'Connection lost. Reconnecting…' : 'Connecting…'}</p>
  {#if problem}<p class="note" role="alert">{problem}</p>{/if}
  {#if you>=0 && lobby}
    <div class="mp-seat" style:--c={me.color}><Piece big model={me.model} color={me.color} /><b>{me.name}</b><small>You’re seated. Watch the big screen.</small></div>
    <p>{lobby.seats.length}/4 at the table · {MAPS[lobby.map as MapId] ?? ''} · {lobby.beyond ? 'Beyond' : 'Classic'}</p>
    <ul>{#each lobby.seats as s}<li>{s.name}{s.online ? '' : ' (away)'}</li>{/each}</ul>
    <button class="b" onclick={stand}>Change my look or leave</button>
  {:else}
    <div class="mp-seat" style:--c={me.color}><Piece big model={me.model} color={me.color} />
      <input bind:value={me.name} maxlength="12" placeholder="Your name" aria-label="Your name">
      <select bind:value={me.model} aria-label="Pawn">{#each models as m}<option value={m}>{m}</option>{/each}</select>
      <div class="swatches">{#each COLORS as c}<button style:background={c} class={{on:me.color==c}} aria-label="Color {c}" onclick={() => me.color = c}></button>{/each}</div>
      <select bind:value={me.trail} aria-label="Trail">{#each Object.keys(TRAILS) as t}<option value={t}>{t=='none' ? 'No trail' : t+' trail'}</option>{/each}</select></div>
    <button class="b go-btn" onclick={sit} disabled={status!='open' || !me.name.trim()}>Take a seat</button>
  {/if}
</main>
