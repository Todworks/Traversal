<script lang="ts">
  /** The multiplayer table: a lobby, then the very same game screen as pass-and-play. */
  import QRCode from 'qrcode'
  import Piece from '../ui/Piece.svelte'
  import GameScreen from '../ui/GameScreen.svelte'
  import { MAPS, type MapId } from '../core/maps.ts'
  import { createPlay } from '../game/play.svelte.ts'
  import { host, newCode, type Seat } from '../mp/net.ts'
  const saved = (() => { try { return sessionStorage.getItem('traversal-room') } catch { return null } })()
  const code = saved ?? newCode()
  try { sessionStorage.setItem('traversal-room',code) } catch {}
  const url = location.href.split('#')[0]+'#join='+code
  const hosted = location.protocol.startsWith('http') && !/claude/.test(location.hostname)
  let seats = $state<Seat[]>([]), status = $state('connecting'), qr = $state(''), map = $state<MapId>('classic'), beyond = $state(false), destiny = $state(true), running = $state(false)
  const publicSeats = () => seats.map(({ token, ...s }) => s)
  const sync = (i: number) => { if (running) room.send(i, { type:'game', view: p.view(i), seats: publicSeats() }) }
  const changed = () => seats.forEach((_,i) => sync(i))
  const p = createPlay({ table: { seats: () => seats, beyond: () => beyond, changed: () => changed(), leave: () => end() } })
  const room = host(code, () => ({ map, beyond }), s => seats = s, s => status = s,
    { running: () => running, sync, act: (seat, intent) => { if (p.apply(seat,intent)) p.settle(); else sync(seat) } })
  function start() { running = true; p.start(seats.map(s => s.name), destiny, map) }
  function end() { running = false; p.ui.panel = null; p.d.s.shown = {}; p.e.reset(); room.publish() }
  QRCode.toDataURL(url, { width: 360, margin: 1 }).then(d => qr = d)
  $effect(() => { map; beyond; room.publish() })
  $effect(() => () => room.close())
  $effect(() => { if (running) navigator.wakeLock?.request('screen').catch(() => {}) })
  addEventListener('beforeunload', e => { if (running && p.g.phase!='over') e.preventDefault() })
  const leave = () => { room.close(); location.hash = '' }
</script>
{#if running}
  <GameScreen {p} onfail={() => beyond = false} />
  <div class="roomtag">Room {code}{seats.some(s => !s.online) ? ' · away: '+seats.filter(s => !s.online).map(s => s.name).join(', ') : ''}</div>
{:else}
<main class="mp">
  <h1 class="logo">Traversal</h1><h2>Multiplayer table</h2>
  {#if !hosted}<p class="note" role="alert">Phones can only join from your own hosted copy of the game. This page can’t host.</p>{/if}
  <div class="mp-row">
    <section class="note"><p>Scan to take a seat</p>{#if qr}<img src={qr} alt="QR code to join room {code}" width="220" height="220">{/if}
      <p class="code">{code}</p><small>{url}</small><p role="status">{status=='ready' ? 'Room is open' : status=='connecting' ? 'Opening the room…' : status}</p></section>
    <section class="mp-seats">
      {#each [0,1,2,3] as i}{@const s = seats[i]}
        <div class={['mp-seat', {empty:!s, away:s && !s.online}]} style:--c={s?.color ?? '#888'}>
          {#if s}<Piece big model={s.model} color={s.color} /><b>{s.name}</b><small>{s.online ? 'Ready' : 'Away…'}</small><button class="b" onclick={() => room.kick(i)}>Remove</button>{:else}<small>Empty seat</small>{/if}
        </div>{/each}
      <label>Map <select bind:value={map}>{#each Object.entries(MAPS) as [id,name]}<option value={id}>{name}</option>{/each}</select></label>
      <label><input type="checkbox" bind:checked={beyond}> Play in Beyond</label>
      <label><input type="checkbox" bind:checked={destiny}> Final Destiny in play</label>
      <button class="b go" disabled={seats.length<2} onclick={start}>{seats.length<2 ? 'Waiting for 2 players' : 'Start match'}</button>
    </section>
  </div>
  <button class="b" onclick={leave}>Back to pass-and-play</button>
</main>
{/if}
