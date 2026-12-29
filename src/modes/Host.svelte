<script lang="ts">
  /** The multiplayer table: a lobby, then the very same game screen as pass-and-play. */
  import { fly } from 'svelte/transition'
  import QRCode from 'qrcode'
  import Piece from '../ui/Piece.svelte'
  import GameScreen from '../ui/GameScreen.svelte'
  import { MAPS, type MapId } from '../core/maps.ts'
  import { newState } from '../core/engine.ts'
  import { createPlay } from '../game/play.svelte.ts'
  import { read, write } from '../game/store.ts'
  import { play, burst, attach, music } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import { host, newCode, type Seat } from '../mp/net.ts'
  const SAVE = 'traversal-host', SKIP_AFTER = 60
  const old = read(SAVE), resume = old && Date.now()-old.at<12*3600e3 && old.g?.v==newState().v ? old : null
  const code: string = resume?.code ?? newCode()
  const url = location.href.split('#')[0]+'#join='+code
  const hosted = location.protocol.startsWith('http') && !/claude/.test(location.hostname)
  let seats = $state<Seat[]>(resume?.seats ?? []), status = $state('connecting'), qr = $state(''), copied = $state(false), now = $state(Date.now())
  let map = $state<MapId>(resume?.map ?? 'classic'), beyond = $state<boolean>(resume?.beyond ?? prefs.beyond), destiny = $state<boolean>(resume?.destiny ?? true), running = $state(!!resume)
  const sync = (i: number) => { if (running) room.send(i, { type:'game', view: p.view(i), seats: seats.map(({ token, ...s }) => s) }) }
  const p = createPlay({ saved: resume?.g, table: { seats: () => seats, beyond: () => beyond, changed: () => { seats.forEach((_,i) => sync(i)); save() }, leave: () => end(), fx: e => room.broadcast({ type:'fx', e }) } })
  for (const [tile,seat] of resume?.owners ?? []) p.owners.set(tile,seat)
  function save() { if (running) write(SAVE, { at: Date.now(), code, seats, map, beyond, destiny, owners: [...p.owners], g: { ...JSON.parse(JSON.stringify(p.g)), prompt:null } }) }
  let joined = seats.length
  const room = host({ code, restore: seats, settings: () => ({ map, beyond }), running: () => running, sync,
    status: s => status = s,
    changed: s => { seats = s; if (s.length>joined && !running) setTimeout(() => { if (!prefs.mute) play([523,659,784,1047],'triangle'); const r = document.querySelectorAll('.mp-seat')[s.length-1]?.getBoundingClientRect(); if (r) burst(r.left+r.width/2,r.top+r.height/2,['#ffd35c',s[s.length-1].color,'#fff'],60) }, 80); joined = s.length; queueMicrotask(save) },
    act: (seat, intent) => { if (p.apply(seat,intent)) p.settle(); else sync(seat) },
    said: (seat, text) => { p.d.call('combo', seats[seat].name+': '+text); if (!prefs.mute) play([660,520,780],'square') } })
  const away = $derived(running && p.g.phase=='turn' ? seats[p.g.cur] : null)
  const wait = $derived(away && !away.online ? Math.max(0, SKIP_AFTER-Math.floor((now-away.since)/1000)) : 0)
  function start() { running = true; room.publish(); p.start(seats.map(s => s.name), destiny, map); save() }
  function end() { running = false; write(SAVE,null); p.ui.panel = null; p.d.s.shown = {}; p.e.reset(); seats.forEach((s,i) => { if (s.open) room.kick(i) }); room.publish() }
  function skip() { p.e.skip(); p.settle() }
  const leave = () => { write(SAVE,null); room.close(); location.hash = '' }
  QRCode.toDataURL(url, { width: 360, margin: 1 }).then(d => qr = d)
  $effect(() => { map; beyond; room.publish() })
  $effect(() => { const t = setInterval(() => now = Date.now(), 1000); return () => { clearInterval(t); room.close() } })
  $effect(() => { if (running) navigator.wakeLock?.request('screen').catch(() => {}) })
  if (resume) setTimeout(() => p.settle())
  addEventListener('pointerdown', () => music(), {once:true})
</script>
{#if running}
  <GameScreen {p} onfail={() => beyond = false} />
  <div class="roomtag">Room <b>{code}</b> · {status=='ready' ? 'join at this link to return' : status}</div>
  {#if seats.some(s => !s.online)}
    <aside class="note away" transition:fly={{x:200}} role="status">
      {#each seats as s, i}{#if !s.online}<p><b>{s.name}</b> {s.open ? 'seat is open: scan to take it' : 'is away'}{#if !s.open}<button class="b" onclick={() => room.release(i)}>Give seat to a new phone</button>{/if}</p>{/if}{/each}
      {#if away && !away.online}<button class="b" disabled={wait>0} onclick={skip}>{wait>0 ? `Skip turn in ${wait}s` : `Skip ${away.name}’s turn`}</button>{/if}
      {#if qr}<img src={qr} alt="QR code to rejoin room {code}" width="120" height="120">{/if}
    </aside>
  {/if}
{:else}
<main class="mp">
  <h1 class="logo">Traversal</h1><h2>Set the table</h2>
  {#if !hosted}<p class="note" role="alert">Phones can only join from your own hosted copy of the game. This page can’t host.</p>{/if}
  <div class="mp-row">
    <section class="note qr"><p>Scan to take a seat</p>{#if qr}<img src={qr} alt="QR code to join room {code}" width="220" height="220">{/if}
      <p class="code">{code}</p><button class="b" onclick={() => navigator.clipboard?.writeText(url).then(() => copied = true)}>{copied ? 'Link copied' : 'Copy invite link'}</button>
      <p role="status">{status=='ready' ? 'Room is open' : status=='connecting' ? 'Opening the room…' : status}</p></section>
    <section class="mp-seats">
      {#each [0,1,2,3] as i}{@const s = seats[i]}
        <div class={['mp-seat', {empty:!s, away:s && !s.online}]} style:--c={s?.color ?? '#888'}>
          {#if s}<div class="drop-in"><Piece big model={s.model} color={s.color} /></div><b>{s.name}</b><small>{s.online ? 'Ready' : 'Away…'}</small><button class="b" onclick={() => room.kick(i)}>Remove</button>{:else}<small class="waiting">Waiting…</small>{/if}
        </div>{/each}
      <label>Map <select bind:value={map}>{#each Object.entries(MAPS) as [id,name]}<option value={id}>{name}</option>{/each}</select></label>
      <label><input type="checkbox" bind:checked={beyond}> Play in Beyond (3D)</label>
      <label><input type="checkbox" bind:checked={destiny}> Final Destiny in play</label>
      <button class={['b', {'go-btn':seats.length>1}]} disabled={seats.length<2} onclick={start}>{seats.length<2 ? 'Waiting for 2 players' : 'Start match'}</button>
    </section>
  </div>
  <button class="b" onclick={leave}>Main menu</button>
</main>
<canvas class="sparks" use:attach></canvas>
{/if}
