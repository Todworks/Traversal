<script lang="ts">
  import { untrack } from 'svelte'
  import { fly, scale } from 'svelte/transition'
  import { MAPS, makeBoard, HOMES3, type MapId } from './maps.ts'
  import { attach, burst, confetti, play as jingle } from './fx.ts'
  import { hold, drag } from './actions.ts'
  import Die from './Die.svelte'
  import Cinematic from './Cinematic.svelte'
  import { cast, thud, chaos, heartbeat } from './fx.ts'
  import { N } from './maps.ts'
  import Art, { ART } from './Art.svelte'
  import Piece from './Piece.svelte'
  import DevPanel from './DevPanel.svelte'
  import { COLORS, MODELS, STYLES, TRAILS, defaultLook, type Look, type Model } from './cosmetics.ts'
  import { LOG, VERSION } from './changelog.ts'
  import Replay from './Replay.svelte'
  import Board3D from './beyond/Board3D.svelte'
  import type { Scene } from './beyond/scene.ts'
  import Hud from './beyond/Hud.svelte'
  import './beyond/beyond.css'
  import Wheel from './Wheel.svelte'
  import { music, vol } from './fx.ts'
  import Icon from './Icon.svelte'
  import { CARDS, RARITY, penalty, held, HOME, createEngine, isMove, newState, type Card, type Special, type Super, SUPERS, type Fx } from './engine'
  const KEY = 'traversal'
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
  const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
  const stored = read(KEY), saved = stored?.v==newState().v ? stored : null
  const g = $state(saved ?? newState())
  let mute = $state(!!read(KEY+'m')), calls = $state<{id:number,t:Fx,text:string}[]>([]), die = $state(0), shake = $state(false), menu = $state(false), destiny = $state(true), map = $state<MapId>('classic')
  let shown = $state<Record<number,number>>({})
  const busy: Record<number,number> = {}
  let id = 0, last = 0
  let reveal = $state(false), count = $state(0)
  const SONG: Record<Fx,number[]> = {step:[300],card:[520,780],roll:[180,220,260,330,440],points:[660,880,1100,1320],stomp:[160,110,70],launch:[330,495,660,990],swap:[440,660,440,880],blocked:[180,120],home:[500,375,250],wheel:[523,587,659,698,784,880,988,1047],crate:[392,523,659,1047],sudden:[110,104,98,92],combo:[784,988,1175,1568],trap:[200,150,100,60],revenge:[220,330,440,880],super:[55,110,220,440,880,1760],haunt:[400,300,420],revive:[262,392,523,784]}
  const centre = () => [innerWidth/2, innerHeight*.4] as const
  function tile(i: number) { if (view) return view.project(i); const r = document.querySelector(`[data-i="${i}"]`)!.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2] as const }
  function emit(t: Fx, text: string, n?: number) {
    if (t=='wheel') { setTimeout(() => { wheel = {name:text,n:n!}; if (!mute) jingle(SONG.wheel,'square',.22); setTimeout(() => confetti(),2300); setTimeout(() => wheel = null, 3800/(fast?2:1)) }, 600); return }
    if (t=='super') return show(text)
    if (t=='revenge' || t=='revive') confetti()
    if (t=='stomp') setTimeout(() => { if (g.P.filter((p: {alive:boolean}) => p.alive).length<2) { slow = true; setTimeout(() => slow = false, 2500) } })
    if (t=='stomp') view?.shake(2)
    if (t=='step') { last = n!; return walk(+text,n!) }
    if (!mute) jingle(SONG[t], t=='stomp'||t=='blocked' ? 'sawtooth' : 'triangle')
    if (t=='roll') { die = n!; view?.roll(n!); setTimeout(() => die = 0, 1100) }
    if (t=='sudden') { alarm = true; setTimeout(() => alarm = false, 2000) }
    if (t=='crate' || t=='combo') confetti()
    const special = t=='card' && ['neuro','doom','mason','phantom'].includes(g.discard!) ? g.discard as Special : null
    const spot = last, who = g.cur
    setTimeout(() => {
      if (special) show(special)
      else if (beyond) return
      else if (t=='card') burst(innerWidth/2,innerHeight-90,['#fff6df','#ffd35c'],18)
      else if (t=='points') { const m = document.querySelectorAll(beyond ? '.bplate' : '.mat')[who]?.getBoundingClientRect(); burst(...tile(spot),['#ffd35c','#f0a81c','#fff1b0'],50,{coin:true,to:m && [m.left+m.width/2,m.top+m.height/2]}) }
      else if (t=='stomp') { shake = true; setTimeout(() => shake = false, 500); burst(...tile(spot),['#cbb89a','#8a6a48','#e2604a'],90,{power:1.6}) }
      else if (t!='roll') burst(...tile(spot),['#6fd0c0','#b98cf0','#fff'],45)
    }, die?900:0)
    if (text) call(t,text)
  }
  function call(t: Fx, text: string) { calls.push({id:++id,t,text}); if (calls.length==1) advance() }
  function advance() { setTimeout(() => { calls.shift(); if (calls.length) advance() }, 1100) }
  let cine = $state<string|null>(null), cineTimer = 0
  function show(card: string) {
    if (me) view?.perform(card, me.pos)
    clearTimeout(cineTimer); cine = card; if (!mute) cast(card)
    cineTimer = window.setTimeout(() => cine = null, card=='doom' ? 6000 : 3200)
  }
  function walk(p: number, to: number) {
    const now = Date.now(), at = Math.max(busy[p] ?? now, now+(die?900:0))
    shown[p] ??= g.P[p].pos
    busy[p] = at+450
    setTimeout(() => { shown[p] = to; const trail = TRAILS[look.seats[p].trail]; if (trail?.length) burst(...tile(to),trail,14,{power:.5}); if (g.P[p].titan) setTimeout(() => { if (!mute) thud(); shake = true; setTimeout(() => shake = false, 450) }, 650); if (!mute) jingle([240,360],'sine',.05); if (busy[p]==at+450) setTimeout(() => { if (busy[p]==at+450) delete shown[p] }, 450) }, at-now)
  }
  const e = createEngine(g, emit)
  if (g.phase=='turn' && g.P[g.cur] && !g.P[g.cur].alive) e.ghost()
  $effect(() => { const s = JSON.stringify(g); if (!g.prompt || g.prompt.ghost) write(KEY, {...JSON.parse(s), prompt:null}) })

  let names = $state<string[]>(read(KEY+'n') ?? ['Ruby','Bo','',''])
  const count3 = $derived(Math.max(2,names.filter(s => s.trim()).length))
  $effect(() => { if (g.phase=='setup') g.T = makeBoard(map,count3); g.homes = count3==3 && map=='random' ? HOMES3 : HOME })
  let error = $state(''), rules = $state(false)
  let sel = $state<number|'step'|'special'|'super'|null>(null), aim = $state<number|null>(null)
  const me = $derived(g.P[g.cur])
  const myTurn = $derived(g.phase=='turn' && !g.prompt && !!me)
  const selKey = $derived(sel==null || !myTurn ? null : sel=='step' ? 'step' : sel=='special' ? me.special : sel=='super' ? me.super : me.hand[sel])
  const ghosts = $derived<number[]>(!selKey ? [] : selKey=='step' || selKey=='phantom' || isMove(selKey as Card) ? e.targets(me, selKey as 'step') : selKey=='mason' ? e.holes() : [])
  const hand = $derived((me?.hand ?? []).map((k: Card, n: number) => ({k, n, key:k+me.hand.slice(0,n).filter((x: Card) => x==k).length+me.id})))
  const ranked = $derived([...g.P].sort((a,b) => b.total-a.total))
  const cramped = $derived(myTurn && me.alive && e.targets(me,'step').length<2)
  const tag = (p: {id:number,name:string}) => g.P.filter((q: {name:string}) => q.name[0].toUpperCase()==p.name[0].toUpperCase()).length>1 ? p.name[0]+(p.id+1) : p.name[0]
  const label = (k: Card|Special|Super|'step') => k=='step' ? ['Free step','Move 1 straight'] : [CARDS[k][0],CARDS[k][2]]

  function start() {
    const n = names.map(s => s.trim()).filter(Boolean)
    if (n.length<2) error = 'Add at least two names.'
    else if (new Set(n.map(s => s.toLowerCase())).size<n.length) error = 'Each player needs a different name.'
    else { error = ''; write(KEY+'n',names); e.start(n,destiny,map); music(); dealing = true; setTimeout(() => dealing = false, 2400) }
  }
  function play() { const s = sel; sel = null; if (s=='step') e.step(); else if (s=='special') e.special(); else if (s=='super') e.useSuper(); else if (s!=null) e.play(s) }
  function tap(i: number) {
    if (!g.prompt?.cells.includes(i)) return
    if (aim!=i) { aim = i; return }
    aim = null; g.prompt.pick?.(i)
  }
  $effect(() => {
    if (g.phase!='over') return
    count = 0
    const timer = setInterval(() => { count = Math.min(1,count+.02); if (count<1 && !mute) jingle([500+count*600],'sine'); if (count==1) { clearInterval(timer); confetti(); if (!mute) jingle([523,659,784,1047,784,1047],'square',.14) } }, 60)
    return () => clearInterval(timer)
  })
  let wheel = $state<{name:string,n:number}|null>(null), alarm = $state(false), history = $state(false), fast = $state(false)
  let sfx = $state(1), tune = $state(.4), mark = $state<number|null>(null)
  $effect(() => { vol.sfx = mute ? 0 : sfx; vol.music = mute ? 0 : tune; vol.heat = Math.min(3,Math.max(heat,(me?.streak ?? 0)*.5)); document.body.classList.toggle('fast',fast) })
  const ORDER = ['common','uncommon','rare','epic']
  const sorted = $derived([...hand].sort((a,b) => Number(!isMove(a.k))-Number(!isMove(b.k)) || ORDER.indexOf(RARITY[a.k as Card])-ORDER.indexOf(RARITY[b.k as Card])))
  const ends = $derived(myTurn || g.prompt ? (g.prompt?.cells ?? ghosts).map((i: number) => e.launch(me,i)).filter((i: number|null) => i!=null) : [])
  let slow = $state(false), zoom = $state(false), dealing = $state(false), replay = $state(false)
  let inspect = $state<string|null>(null)
  const INFO: Record<string,string> = {'':'Plain floor: cracks, then collapses.',pt:'Gold: scores once.',ret:'Sends you home.',pad:'Launches you 3 tiles.',swp:'Swaps you with a random rival.',rock:'Rock: jump over only.',home:'A starting corner.'}
  function dropCard(pick: () => void, x: number, y: number) {
    const cell = document.elementsFromPoint(x,y).find(el => el instanceof HTMLElement && el.dataset.i) as HTMLElement|undefined
    const spot = view ? view.pick(x,y) : cell ? Number(cell.dataset.i) : null
    if (spot==null) return
    sel = null; pick(); if (sel==null) return
    const i = spot, legal = ghosts.includes(i)
    if (!legal && ghosts.length) return
    play(); if (g.prompt?.cells.includes(i)) { if (legal) g.prompt.pick?.(i); else aim = i }
  }
  $effect(() => { if (zoom && me) document.querySelector('.slot.now')?.scrollIntoView({behavior:'smooth',block:'center',inline:'center'}); void me?.pos })
  $effect(() => { if (g.phase!='over') return; const t = setInterval(confetti, 3500); return () => clearInterval(t) })
  addEventListener('pointerdown', () => music(), {once:true})
  // Looks and dev mode are remembered on this device.
  const stored_look = read(KEY+'look')
  let look = $state<Look>({ ...defaultLook(), ...stored_look })
  const COL = $derived(look.seats.map(s => s.color))
  let devOn = $state(!!read(KEY+'dev')), skip = $state(true), wardrobe = $state(false), notes = $state(false)
  $effect(() => { write(KEY+'look',look); document.body.dataset.table = look.table; document.body.dataset.cards = look.cards })
  $effect(() => { write(KEY+'dev',devOn) })
  $effect(() => { if (devOn && skip && g.phase=='pass') { const p = g.P[g.cur]; if (p) p.seen = true; untrack(() => { sel = null; e.reveal() }) } })
  function preview(what: string) {
    if (what=='wheel') { wheel = {name:'Dev',n:Math.random()*4|0}; setTimeout(() => wheel = null, 3800) }
    else if (what=='die') { die = 1+(Math.random()*6|0); view?.roll(die); setTimeout(() => die = 0, 1500) }
    else if (what.startsWith('tension')) forced = +what.slice(-1) || null
    else if (what=='replay') demo()
    else show(what)
  }
  /** Dev mode: stage three example moments for whoever is playing. */
  function demo() {
    if (g.P.length<2) return
    if (!g.reel?.length) { const tiles = g.T.slice(0,49).map((t: object) => ({...t})), at = { round: g.round, left: 0, top: 0, tiles, from: 0, to: 48 }
      g.reel = [ {...at, kind:'gold', text:g.P[0].name+' grabbed 150', worth:150, value:150, who:0}, {...at, kind:'super', text:g.P[1].name+' unleashed Meteor', worth:60, value:0, who:1, card:'meteor'}, {...at, kind:'revenge', text:g.P[0].name+' took revenge on '+g.P[1].name, worth:190, value:0, who:0, victim:1} ] }
    replay = true
  }
  function cycle(i: number) { const keys = Object.keys(MODELS) as Model[]; look.seats[i].model = keys[(keys.indexOf(look.seats[i].model)+1)%keys.length] }
  // Tension: everything gets louder, faster and shakier as the match closes in.
  let forced = $state<number|null>(null)
  const heat = $derived(forced ?? (g.phase=='setup' || g.phase=='over' ? 0 : g.doom!=null || g.ring>=3 ? 3 : g.ring>0 || g.round>=9 ? 2 : g.round>=5 ? 1 : 0))
  let before = 0
  $effect(() => {
    const h = heat; chaos.level = h; document.body.dataset.heat = String(h)
    untrack(() => { if (h>before && g.phase!='setup') call('sudden',['','The tension rises','DANGER','TOTAL MAYHEM'][h]); before = h })
    if (h<2) return
    const beat = setInterval(() => { if (!mute) heartbeat(); if (h==3) burst(Math.random()*innerWidth,innerHeight,['#ff5a1f','#ffd35c'],3,{power:1.3}) }, h==3 ? 850 : 1400)
    return () => clearInterval(beat)
  })
  // Beyond: the same game, drawn by a 3D engine.
  let alert3d = $state(false)
  let beyond = $state(!!read(KEY+'beyond')), view = $state<Scene|null>(null)
  $effect(() => { write(KEY+'beyond',beyond) })
  const snapshot = $derived({ tiles: g.T.map((t: object) => ({...t})), current: me?.id ?? 0, targets: [...(g.prompt?.cells ?? ghosts)], aim, map: g.map ?? 'classic', heat, zoom,
    attract: g.phase=='setup', via: g.via ?? 'step', spirits: g.P.filter((p: {alive:boolean}) => !p.alive).map((p: {id:number,pos:number}) => ({ id:p.id, pos:p.pos, color:COL[p.id] })), crates: [...g.crates], traps: me && !me.alive ? [...g.traps] : [],
    pawns: g.P.map((p: {id:number,pos:number,alive:boolean,titan:number}) => ({ id:p.id, pos: shown[p.id] ?? p.pos, alive:p.alive, titan:p.titan>0, color: COL[p.id], model: look.seats[p.id].model })) })
  $effect(() => { document.body.classList.toggle('beyond',beyond) })
  const hudCard = (key: string, id: Card|Special|Super|'step', s: typeof sel, why: string) => ({ key, id, name: label(id)[0], desc: label(id)[1], why, tier: id in RARITY ? RARITY[id as Card] : '', picked: sel===s, choose: () => { if (!why) sel = sel===s ? null : s } })
  const deck = $derived(!myTurn ? [] : [hudCard('step','step','step',''), ...sorted.map((h: {key:string,k:Card,n:number}) => hudCard(h.key,h.k,h.n,e.why(h.k))), ...(me.super ? [hudCard('super',me.super,'super',e.why(me.super))] : []), ...(me.special ? [hudCard('special',me.special,'special',e.why(me.special))] : [])])
  const plate = $derived(g.P.map((p: {id:number,name:string,score:number,hand:unknown[],meter:number,super?:string,alive:boolean}) => ({ id:p.id, name:p.name, color:COL[p.id], model:look.seats[p.id].model, score:p.score, cards:p.hand.length, meter:p.super ? 100 : p.meter*10, alive:p.alive, up:p.id==g.cur })))
  const ask = $derived(!g.prompt ? null : { text: g.prompt.text+(g.prompt.cells.length ? ' Tap once to aim, again to confirm.' : ''), buttons: g.prompt.busy ? [] : [...(g.prompt.options ?? []).map((o: {label:string,run:() => void}) => ({ label:o.label, run:o.run })), { label: g.prompt.ghost ? 'Skip' : g.prompt.done ? 'Done' : 'Cancel', run: () => { aim = null; (g.prompt.done ?? e.cancel)() } }] })
  const TILE = [['pt','Gold','scores once'],['ret','Home','sends you back'],['pad','Pad','launches 3'],['swp','Swirl','random swap'],['rock','Rock','jump over only'],['hole','Hole','collapsed']]
</script>

{#snippet card(k: Card|Special|Super|'step', picked: boolean, why: string, tap: () => void, tilt = 0)}
  <button class={['card', k, k in RARITY ? RARITY[k as Card] : '', {picked, off:why, sp:k in ART, power:!isMove(k as Card) && k!='step'}]} style:--tilt="{tilt}deg" aria-disabled={!!why} onclick={tap} use:drag={(x,y) => dropCard(tap,x,y)} use:hold={() => inspect = k}>
    <b>{label(k)[0]}</b>{#if k in RARITY}<em>{RARITY[k as Card]} −{penalty(k as Card)}</em>{/if}<span class="art">{#if k in ART}<Art id={k} />{:else}<Icon n={k} />{/if}</span><small>{why || label(k)[1]}</small>
  </button>
{/snippet}

<div class={['table', beyond && 'beyond', cine && !beyond && 'w-'+cine]}>
  <header>
    <h1>Traversal</h1>
    {#each g.P as p}
      <div class={['mat', {now:p.id==g.cur, dead:!p.alive}]} style:--c={COL[p.id]}><b>{p.name}</b><span>{p.score} pts</span><i class="meter" title="Super meter" style:--m="{p.super ? 100 : p.meter*10}%"></i><small>{p.alive ? p.hand.length+' cards' : 'ghost · '+p.charges+' charges'}{p.frozen ? ' · frozen' : ''}{p.streak ? ' · streak ×'+Math.min(3,p.streak+1) : ''}{myTurn && p.id==g.cur ? ' · ends at '+(p.score-held(p)) : ''}</small></div>
    {/each}
    <button class="ic" onclick={() => history = true}>Log</button>
    <button class="ic" aria-pressed={fast} onclick={() => fast = !fast}>{fast ? 'Fast' : 'Normal'}</button>
    <button class="ic" aria-pressed={zoom} onclick={() => zoom = !zoom}>{zoom ? 'Fit' : 'Zoom'}</button>
    <button class="ic" aria-label="Menu" onclick={() => menu = true}>Menu</button>
    <button class="ic" aria-label="Rules" onclick={() => rules = true}><Icon n="rules" /></button>
    <button class="ic" aria-label={mute ? 'Unmute' : 'Mute'} onclick={() => { mute = !mute; write(KEY+'m',mute) }}><Icon n={mute?'mute':'sound'} /></button>
  </header>

  {#if beyond}<Board3D bind:view {snapshot} onpick={tap} onfail={() => { beyond = false; alert3d = true }} />{:else}
  <div class={['board', g.phase=='setup' ? map : g.map, look.board!='map' && 'skin-'+look.board, {shake, alarm, zoom, slow}]}>
    {#each g.T as t, i}
      {@const gone = (t.k=='' || t.k=='pt') && e.hole(i)}
      {@const go = g.prompt?.cells.includes(i)}
      <button class={['t', gone ? 'hole' : t.k, {go, aim:go && aim==i, see:ghosts.includes(i), spent:t.got, end:ends.includes(i), wobble:t.v>1 && e.at(i), victim:(go || ghosts.includes(i)) && e.at(i) && e.at(i)?.id!=g.cur}]}
        style:background={g.homes.indexOf(i)>=0 && g.P[g.homes.indexOf(i)] ? COL[g.homes.indexOf(i)]+'aa' : null}
        aria-label="row {(i/N|0)+1} column {i%N+1} {gone?'hole':t.k}" data-i={i} use:hold={() => inspect = 'tile'+i} onclick={() => tap(i)}>
        {#if g.crates.includes(i)}<span class="drop crate">?</span>{/if}
        {#if g.traps.includes(i) && me && !me.alive}<span class="drop trapmark"><Icon n="phantom" /></span>{/if}
        {#if selKey=='leap' && ghosts.includes(i)}<b class="num">{Math.abs((i/N|0)-(me.pos/N|0))+Math.abs(i%N-me.pos%N)}</b>{/if}
        {#if !gone}
          {#if t.k=='pt'}{#if t.got}<Icon n="check" />{:else}<span class="gold">{t.x}</span>{/if}
          {:else if t.k=='ret' || t.k=='home'}<Icon n="home" />
          {:else if t.k=='pad'}<Icon n="up" turn={t.x} />
          {:else if t.k=='swp'}<Icon n="swap" />{/if}
          {#if t.v>0}<svg class="crk" viewBox="0 0 10 10"><path pathLength="1" d="M1 0L4 4 3 6 6 7 8 10M4 4L8 3" /></svg>{/if}
        {/if}
      </button>
    {/each}
    <div class="layer">
      {#each g.P.filter((p: {alive:boolean}) => !p.alive) as p (p.id)}<div class="slot spirit" style:left="{p.pos%N/N*100}%" style:top="{(p.pos/N|0)/N*100}%" style:color={COL[p.id]}><Icon n="phantom" /></div>{/each}
      {#each g.P.filter((p: {alive:boolean}) => p.alive) as p (p.id)}
        <div class={['slot', {now:p.id==g.cur, titan:p.titan, midas:p.midas}]} style:left="{(shown[p.id] ?? p.pos)%N/N*100}%" style:top="{((shown[p.id] ?? p.pos)/N|0)/N*100}%" in:fly={{y:-300,delay:p.id*200,duration:600}} out:fly={{y:-200,x:120,duration:700}}>
          {#key shown[p.id] ?? p.pos}<span class="pawn"><Piece model={look.seats[p.id].model} color={COL[p.id]} /><b>{tag(p)}</b></span>{/key}
          <em class={['badge', {ice:p.frozen, hot:p.streak, marked:mark==p.id}]}>{p.hand.length}</em>
        </div>
      {/each}
    </div>
  </div>
  {/if}
  <ul class="legend">{#each TILE as [k,n,d]}<li><i class="t {k}"></i><b>{n}</b> {d}</li>{/each}</ul>

  <section class="dock" style:--c={me ? COL[me.id] : '#9a6234'} aria-live="polite">
    {#if g.prompt}
      <p><b>{g.prompt.text}</b> {#if g.prompt.cells.length}Tap once to aim, again to confirm.{/if}</p>
      {#if !g.prompt.busy}
        {#each g.prompt.options ?? [] as o}<button class="b" onclick={o.run} onpointerenter={() => mark = g.P.find((p: {name:string}) => p.name==o.label)?.id ?? null} onfocus={() => mark = g.P.find((p: {name:string}) => p.name==o.label)?.id ?? null} onpointerleave={() => mark = null}>{o.label}</button>{/each}
        <button class="b" onclick={() => { aim = null; (g.prompt.done ?? e.cancel)() }}>{g.prompt.ghost ? 'Skip' : g.prompt.done ? 'Done' : 'Cancel'}</button>
      {/if}
    {:else if myTurn}
      <div class="bar"><h2>{me.name}’s turn</h2><small>Round {g.round}{g.doom!=null ? ` · ${g.doom} turns left` : ''}</small>
        {#if cramped}<b class="warn">Danger: you’re nearly trapped!</b>{/if}
        {#if selKey}<button class="b go-btn" onclick={play}>Play {label(selKey)[0]}</button>{/if}
        {#if !e.canMove(me) && !e.rescue(me)}<button class="b" onclick={e.giveUp}>I’m stuck, knock me out</button>{/if}
      </div>
      <div class="hand" style:--n={sorted.length+1+(me.special?1:0)+(me.super?1:0)}>
        <div class="pile">Main<br>deck</div>
        {@render card('step', sel=='step', '', () => sel = sel=='step' ? null : 'step', -6)}
        {#each sorted as h (h.key)}
          <div in:fly={{x:-200,y:-60}} out:fly={{x:200,y:-120}}>{@render card(h.k, sel===h.n, e.why(h.k), () => { if (!e.why(h.k)) sel = sel===h.n ? null : h.n }, (h.n-1)*4)}</div>
        {/each}
        {#if me.super}{@render card(me.super, sel=='super', e.why(me.super), () => { if (!e.why(me.super)) sel = sel=='super' ? null : 'super' }, 3)}{/if}
        {#if me.special}{@render card(me.special, sel=='special', e.why(me.special), () => { if (!e.why(me.special)) sel = sel=='special' ? null : 'special' }, 8)}{/if}
        <div class="pile discard">{#if g.discard}<Icon n={g.discard} />{/if}Discard</div>
      </div>
    {/if}
  </section>
</div>

{#snippet pawn(i: number)}<Piece big model={look.seats[i].model} color={COL[i]} />{/snippet}
{#if g.phase=='setup'}
  <div class="curtain setup"><h1 class="logo">Traversal</h1>{#if beyond}<div class="beyond-mark">BEYOND</div>{/if}<button class="version" onclick={() => notes = true}>Version {VERSION} · What’s new: {LOG[0].title} ›</button><p>Pull up a chair</p>
    <div class="seats">{#each names as _, i}{@const n = names[i].trim() ? names.slice(0,i).filter(s => s.trim()).length : i}
      <div class={['seat', {empty:!names[i].trim()}]} style:--c={COL[n]}>
        <button class="model" aria-label="Change pawn model" onclick={() => cycle(n)}>{@render pawn(n)}<small>{look.seats[n].model} ↻</small></button>
        <input bind:value={names[i]} maxlength="12" placeholder="Empty seat" aria-label="Player {i+1}">
        {#if names[i].trim()}<div class="swatches">{#each COLORS as c}<button style:background={c} class={{on:look.seats[n].color==c}} disabled={look.seats.some((s,j) => j!=n && s.color==c)} aria-label="Colour {c}" onclick={() => look.seats[n].color = c}></button>{/each}</div>
        <select bind:value={look.seats[n].trail} aria-label="Trail">{#each Object.keys(TRAILS) as t}<option value={t}>{t=='none' ? 'No trail' : t+' trail'}</option>{/each}</select>{/if}
      </div>{/each}</div>
    <p>Choose your battlefield</p>
    <div class="maps">{#each Object.entries(MAPS) as [id,name]}<button class={['mapcard', id, {on:map==id}]} aria-pressed={map==id} onclick={() => map = id as MapId}><i></i>{name}</button>{/each}</div>
    <label><input type="checkbox" bind:checked={destiny}> Final Destiny in play</label>
    <button class="b go-btn" onclick={start}>Deal the cards</button><p role="alert">{error}</p>
    <div><button class="b" onclick={() => rules = true}>Rules</button><button class="b" onclick={() => wardrobe = true}>Wardrobe</button><button class="b" onclick={() => notes = true}>Update log</button><a class="b" href="#host">Multiplayer (preview)</a></div>
    <label><input type="checkbox" bind:checked={devOn}> Dev mode (for testing)</label>
    {#if alert3d}<p role="alert">This device couldn’t start 3D graphics, so you’re on the classic board.</p>{/if}
    <button class={['portal', {inside:beyond}]} onclick={() => { beyond = !beyond; alert3d = false; document.querySelector('.setup')?.scrollTo({top:0,behavior:'smooth'}) }}>
      <i></i><small>{beyond ? 'Return to' : 'Step into'}</small><strong>{beyond ? 'Classic Traversal' : 'TRAVERSAL: BEYOND'}</strong><small>{beyond ? 'The original tabletop' : 'Same rules. A whole new world of 3D.'}</small></button></div>
{/if}
{#if beyond && g.phase!='setup' && g.phase!='over'}<Hud plates={plate} round={g.round} {heat} turns={g.doom} cards={deck} selected={selKey ? label(selKey as Card)[0] : ''} {play} prompt={ask} stuck={myTurn && !e.canMove(me) && !e.rescue(me)} giveUp={e.giveUp}
  drop={dropCard} inspect={(id) => inspect = id} menu={() => menu = true} rules={() => rules = true} log={() => history = true} cine={cine ? {id:cine, name:CARDS[cine as Card][0]} : null} {mute} sound={() => { mute = !mute; write(KEY+'m',mute) }} {zoom} zoomer={() => zoom = !zoom} />{/if}
{#if g.phase=='pass'}
  <div class="curtain late" style:--c={COL[me.id]}><h2>Pass to {me.name}{me.alive ? '' : '’s ghost'}</h2>
    {#if g.recap.length}<div class="note"><b>Last turn</b>{#each g.recap.slice(-6) as l}<p>{l}</p>{/each}</div>{/if}
    <p>Everyone else, eyes off the cards.</p><button class="b" onclick={() => { sel = null; e.reveal(); call('card',me.name+'’s turn'); if (me.alive && me.special && !me.seen) { reveal = true; if (!mute) jingle([392,494,587,784,988],'square',.12) } }}>I’m {me.name}, I’m ready</button></div>
{:else if g.phase=='over'}
  <div class="curtain late"><h2>{ranked[0].total==ranked[1].total ? 'It’s a tie!' : ranked[0].name+' wins!'}</h2>
    <div class="podium">{#each [ranked[1],ranked[0],ranked[2]] as p}{#if p}<div style:--c={COL[p.id]} style:height="{p.total==ranked[0].total ? 150 : p.total==ranked[1].total ? 110 : 80}px"><b>{p.name}</b><span>{Math.round(p.total*count)}</span></div>{/if}{/each}</div>
    {#if count==1}<div class="grid">{#each g.trophies as [title,name]}<div class="note award" in:scale><b>{title}</b><br>{name} +30</div>{/each}</div>{/if}
    {#if g.reel?.length}<button class="b go-btn" onclick={() => replay = true}>Watch the highlight reel</button>{/if}
    <table class="note"><thead><tr><th>Player</th><th>Earned</th><th>Cards held</th><th>Trophies</th><th>Total</th></tr></thead>
      <tbody>{#each ranked as p}<tr><th style:color={COL[p.id]}>{p.name}</th><td>{p.score}</td><td>−{held(p)}</td><td>+{p.total-p.score+held(p)}</td><td><b>{p.total}</b></td></tr>{/each}</tbody></table>
    <div><button class="b" onclick={() => e.start(g.P.map((p: {name:string}) => p.name), destiny, g.map)}>{g.map=='random' ? 'Rematch on a new random map' : 'Rematch'}</button> <button class="b" onclick={e.reset}>New players</button></div></div>
{/if}
{#if menu}
  <div class="curtain"><h2>Paused</h2><button class="b" onclick={() => wardrobe = true}>Wardrobe</button><label><input type="checkbox" bind:checked={devOn}> Dev mode</label><p>House rules</p>{#each ['sudden','crates'] as const as r}<label><input type="checkbox" checked={!g.off?.[r]} onchange={() => e.toggle(r)}> {r=='sudden' ? 'Sudden death' : 'Mystery crates'}</label>{/each}<label>Effects <input type="range" min="0" max="1" step=".1" bind:value={sfx}></label><label>Music <input type="range" min="0" max="1" step=".1" bind:value={tune} onchange={music}></label>
    <button class="b" onclick={() => menu = false}>Resume</button>
    {#if g.P.length}<button class="b" onclick={() => { menu = false; sel = null; shown = {}; e.start(g.P.map((p: {name:string}) => p.name), destiny, g.map) }}>Restart match</button>
    <button class="b" onclick={() => { menu = false; sel = null; e.reset() }}>Quit to setup</button>{/if}</div>
{/if}
<canvas class="sparks" use:attach></canvas>
{#if reveal && myTurn && me.special}
  <div class="curtain stage"><h2>Your secret power</h2><div class="rays"></div>
    <div class="flip">{@render card(me.special,false,'',() => {})}</div>
    <button class="b go-btn" onclick={() => { me.seen = true; reveal = false; burst(...centre(),['#ffd35c','#fff'],120,{power:1.8}) }}>Claim it</button></div>
{/if}
{#if aim!=null && g.prompt}<button class="b unaim" onclick={() => aim = null}>Undo aim</button>{/if}
{#if wheel}<Wheel {...wheel} />{/if}
{#if history}<div class="curtain"><h2>Match history</h2><ol class="note log">{#each g.log as l}<li>{l}</li>{/each}</ol><button class="b" onclick={() => history = false}>Close</button></div>{/if}
{#if cine && !beyond}{#key cine}<Cinematic id={cine} name={CARDS[cine as Special][0]} />{/key}{/if}
{#if die && !beyond}<Die n={die} />{/if}
{#if dealing}<div class="deal">{#each Array(16) as _,i}<i style:--x="{((i%g.P.length)-(g.P.length-1)/2)*26}vw" style:animation-delay="{i*.09}s"></i>{/each}<h2>Dealing…</h2></div>{/if}
{#if replay && g.reel?.length}<Replay moments={g.reel} {mute} cast_list={g.P.map((p: {name:string,id:number}) => ({name:p.name, model:look.seats[p.id].model, color:COL[p.id]}))} onclose={() => replay = false} />{/if}
{#if inspect}<button class="curtain inspect" onclick={() => inspect = null}>
  {#if inspect.startsWith('tile')}{@const t = g.T[Number(inspect.slice(4))]}<h2>{INFO[t.k]}</h2>{#if t.v}<p>Cracked.</p>{/if}
  {:else}<div class="big"><span class={['card', inspect, {sp: inspect in ART}]}><b>{label(inspect as Card)[0]}</b><span class="art">{#if inspect in ART}<Art id={inspect} />{:else}<Icon n={inspect} />{/if}</span><small>{label(inspect as Card)[1]}</small></span></div>{/if}<p>Tap to close</p></button>{/if}
{#if g.doom!=null && g.phase!='over'}<div class="doomclock" role="status">{g.doom} turns left</div>{/if}
{#if devOn && !replay}<DevPanel {e} ready={myTurn} {preview} bind:skip />{/if}
{#if wardrobe}<div class="curtain top"><h2>Wardrobe</h2>
  {#each Object.entries(STYLES) as [kind,list]}<p>{kind=='board' ? 'Board style' : kind=='table' ? 'Table' : 'Card style'}</p><div class="maps">{#each Object.entries(list) as [id,name]}<button class={['mapcard', 'swatch-'+kind+'-'+id, {on:look[kind as 'board']==id}]} onclick={() => look[kind as 'board'] = id}><i></i>{name}</button>{/each}</div>{/each}
  <button class="b" onclick={() => wardrobe = false}>Done</button></div>{/if}
{#if notes}<div class="curtain top"><h2>Update log</h2>
  {#each LOG as u}<article class={['note','update',{major:u.major}]}><header><b>{u.v} — {u.title}</b><span>{u.major ? 'Major update' : 'Patch'} · {u.date}</span></header><ul>{#each u.notes as line}<li>{line}</li>{/each}</ul></article>{/each}
  <button class="b" onclick={() => notes = false}>Close</button></div>{/if}
{#if rules}
  <div class="curtain"><h2>Rules</h2>
    <p>Each turn: draw 1 card (hand limit 5), play up to one power card, then move once.</p>
    <p>A second landing collapses a tile. Stomped or stuck players become ghosts. Last one standing gets +40; at the end, +30 each for most stomps, most fresh tiles cracked and most cards played. Gold on back-to-back turns multiplies (×2, ×3). Crates drop every 3rd round with an Epic card.  Stomps spin a bonus wheel. Ghosts save charges to set traps. Cards still in hand cost 2 (common), 3 (uncommon), 6 (rare) or 12 (epic).</p>
    <ul class="legend show">{#each TILE as [k,n,d]}<li><i class="t {k}"></i><b>{n}</b> {d}</li>{/each}</ul>
    <p><b>15×15 board.</b> Fill your Super meter with stomps, gold, crates and fresh tiles (double speed in last place) to earn a Supercard. Stomp whoever last stomped you for +25. A ghost can return once for 4 charges. Sudden death starts at round 12. Drag a card onto the board, or long-press to inspect.</p>
    <div class="grid">{#each Object.keys(CARDS) as k}{@render card(k as Card,false,'',() => {})}{/each}</div>
    <button class="b" onclick={() => rules = false}>Close</button></div>
{/if}
<div class="calls" role="status">{#each calls as c (c.id)}<div class={c.t} in:scale={{start:.3}} out:fly={{y:-40}}>{c.text}</div>{/each}</div>
