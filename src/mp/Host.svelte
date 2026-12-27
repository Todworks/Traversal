<script lang="ts">
  import QRCode from 'qrcode'
  import Piece from '../Piece.svelte'
  import { MAPS } from '../maps.ts'
  import { host, newCode, type Seat } from './net.ts'
  const saved = (() => { try { return sessionStorage.getItem('traversal-room') } catch { return null } })()
  const code = saved ?? newCode()
  try { sessionStorage.setItem('traversal-room',code) } catch {}
  const url = location.href.split('#')[0]+'#join='+code
  const hosted = location.protocol.startsWith('http') && !/claude/.test(location.hostname)
  let seats = $state<Seat[]>([]), status = $state('connecting'), qr = $state(''), map = $state('classic'), beyond = $state(false)
  const room = host(code, () => ({ map, beyond }), s => seats = s, s => status = s)
  QRCode.toDataURL(url, { width: 360, margin: 1 }).then(d => qr = d)
  $effect(() => { map; beyond; room.publish() })
  $effect(() => () => room.close())
  const leave = () => { room.close(); location.hash = '' }
</script>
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
      <button class="b" disabled>Start match (arrives with stage 3)</button>
    </section>
  </div>
  <button class="b" onclick={leave}>Back to pass-and-play</button>
</main>
