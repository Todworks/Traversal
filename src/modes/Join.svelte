<script lang="ts">
  import Piece from '../ui/Piece.svelte'
  import { COLORS, MODELS, TRAILS, HATS, FACES, PATTERNS, type Model } from '../game/cosmetics.ts'
  import { MAPS, type MapId } from '../core/maps.ts'
  import { join, type Lobby, type Profile, type PublicSeat } from '../mp/net.ts'
  import Controller from '../mp/Controller.svelte'
  import Cinematic from '../ui/Cinematic.svelte'
  import { CARDS, type Card } from '../core/engine.ts'
  import { cast } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  let cine = $state<string|null>(null), cineTimer = 0
  function scene(card: string) { clearTimeout(cineTimer); cine = card; if (!prefs.mute) cast(card); cineTimer = window.setTimeout(() => cine = null, card=='doom' ? 6000 : 3200) }
  import type { View, Intent } from '../core/match.ts'
  let { code }: { code: string } = $props()
  const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
  const write = (k: string, v: string) => { try { localStorage.setItem(k,v) } catch {} }
  const token = read('traversal-token') ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
  write('traversal-token',token)
  const stored = (() => { try { return JSON.parse(read('traversal-profile') ?? 'null') as Profile|null } catch { return null } })()
  let me = $state<Profile>({ name:'', model:'pawn', color: COLORS[Math.random()*COLORS.length|0], trail:'none', hat:'none', face:'none', pattern:'solid', landing:'dust', ...stored })
  let status = $state('connecting'), lobby = $state<Lobby|null>(null), you = $state(-1), problem = $state(''), wanted = read('traversal-seat')
  const sit = () => { problem = ''; write('traversal-profile',JSON.stringify(me)); wanted = code; link.send({ type:'join', token, profile: $state.snapshot(me) }) }
  let game = $state<{ view: View, seats: PublicSeat[] }|null>(null)
  const say = (i: number) => link.send({ type:'say', i })
  const act = (intent: Intent) => link.send({ type:'act', intent })
  // Keep the phone awake while seated.
  const awake = () => { if (document.visibilityState=='visible') navigator.wakeLock?.request('screen').catch(() => {}) }
  $effect(() => { if (you<0) return; awake(); document.addEventListener('visibilitychange',awake); return () => document.removeEventListener('visibilitychange',awake) })
  // svelte-ignore state_referenced_locally
  const link = join(code, m => {
    if (m.type=='fx') { if (m.e.card) scene(m.e.card) }
    else if (m.type=='game') game = { view: m.view, seats: m.seats }
    else if (m.type=='lobby') { if (!m.lobby.running) game = null; lobby = m.lobby; you = m.you; if (game && m.you<0) game = null; if (you>=0) { write('traversal-seat',code); wanted = code } }
    else { problem = m.reason; you = -1; write('traversal-seat','') }
  }, s => { status = s; if (s=='open' && wanted==code) setTimeout(sit) })
  $effect(() => () => link.close())
  const stand = () => { link.send({ type:'leave' }); you = -1; wanted = ''; write('traversal-seat','') }
  const models = Object.keys(MODELS) as Model[]
</script>
<main class="mp">
  {#if game && you>=0}
    {#if status!='open'}<p class="note" role="alert">Reconnecting to the table…</p>{/if}
    <Controller view={game.view} seats={game.seats} send={act} {say} />
    {#if cine}<button class="skip" aria-label="Skip animation" onclick={() => cine = null}></button>{#key cine}<Cinematic id={cine} name={CARDS[cine as Card][0]} />{/key}{/if}
  {:else}
  <h1 class="logo">Traversal</h1><p>Room <b class="code">{code}</b></p>
  <p role="status">{status=='open' ? 'Connected to the table' : status=='noroom' ? 'No table found with that code. Still trying…' : status=='lost' ? 'Connection lost. Reconnecting…' : 'Connecting…'}</p>
  {#if problem}<p class="note" role="alert">{problem}</p>{/if}
  {#if you>=0 && lobby}
    <div class="mp-seat" style:--c={me.color}><Piece big {...me} /><b>{me.name}</b><small>You’re seated. Watch the big screen.</small></div>
    <p>{lobby.seats.length}/4 at the table · {MAPS[lobby.map as MapId] ?? ''}</p>
    <ul>{#each lobby.seats as s}<li>{s.name}{s.online ? '' : ' (away)'}</li>{/each}</ul>
    <button class="b" onclick={stand}>Change my look or leave</button>
  {:else}
    <div class="mp-seat" style:--c={me.color}><Piece big {...me} />
      <input bind:value={me.name} maxlength="12" placeholder="Your name" aria-label="Your name">
      <select bind:value={me.model} aria-label="Pawn">{#each models as m}<option value={m}>{m}</option>{/each}</select>
      <div class="swatches">{#each COLORS as c}<button style:background={c} class={{on:me.color==c}} aria-label="Color {c}" onclick={() => me.color = c}></button>{/each}</div>
      <select bind:value={me.hat} aria-label="Hat">{#each Object.keys(HATS) as h}<option value={h}>{h=='none' ? 'No hat' : h}</option>{/each}</select>
      <select bind:value={me.face} aria-label="Face">{#each Object.keys(FACES) as f}<option value={f}>{f=='none' ? 'No face' : f+' face'}</option>{/each}</select>
      <select bind:value={me.pattern} aria-label="Pattern">{#each Object.keys(PATTERNS) as f}<option value={f}>{f}</option>{/each}</select>
      <select bind:value={me.trail} aria-label="Trail">{#each Object.keys(TRAILS) as t}<option value={t}>{t=='none' ? 'No trail' : t+' trail'}</option>{/each}</select></div>
    <button class="b go-btn" onclick={sit} disabled={status!='open' || !me.name.trim()}>Take a seat</button>
  {/if}
  {/if}
  {#if you<0}<a class="b" href="#home">Main menu</a>{/if}
</main>
