/** Turns rule events into sight and sound. It never changes the game. */
import type { State, Fx, Special } from '../core/engine.ts'
import type { Scene } from '../beyond/scene.ts'
import { burst, confetti, play, cast, thud, chaos, heartbeat, vol } from './fx.ts'
import { TRAILS } from './cosmetics.ts'
import { prefs } from './prefs.svelte.ts'

const SONG: Record<Fx,number[]> = {step:[300],card:[520,780],roll:[180,220,260,330,440],points:[660,880,1100,1320],stomp:[160,110,70],launch:[330,495,660,990],swap:[440,660,440,880],blocked:[180,120],home:[500,375,250],wheel:[523,587,659,698,784,880,988,1047],crate:[392,523,659,1047],sudden:[110,104,98,92],combo:[784,988,1175,1568],trap:[200,150,100,60],revenge:[220,330,440,880],super:[55,110,220,440,880,1760],haunt:[400,300,420],revive:[262,392,523,784]}

export function createDirector(g: State, stage: () => { view: Scene|null, beyond: boolean, seats: { trail: string }[] }) {
  const s = $state({ calls: [] as {id:number,t:Fx,text:string}[], die: 0, shake: false, alarm: false, slow: false, dealing: false,
    wheel: null as {name:string,n:number}|null, cine: null as string|null, shown: {} as Record<number,number>, forced: null as number|null })
  const busy: Record<number,number> = {}
  let id = 0, last = 0, cineTimer = 0, before = 0
  const flash = (key: 'shake'|'alarm'|'slow'|'dealing', ms: number) => { s[key] = true; setTimeout(() => s[key] = false, ms) }
  const sing = (notes: number[], type?: OscillatorType, gap?: number) => { if (!prefs.mute) play(notes,type,gap) }
  function tile(i: number) {
    const v = stage().view; if (v) return v.project(i)
    const r = document.querySelector(`[data-i="${i}"]`)?.getBoundingClientRect()
    return r ? [r.left+r.width/2, r.top+r.height/2] as const : [innerWidth/2, innerHeight/2] as const
  }
  function call(t: Fx, text: string) { s.calls.push({id:++id,t,text}); if (s.calls.length==1) advance() }
  function advance() { setTimeout(() => { s.calls.shift(); if (s.calls.length) advance() }, 1100) }
  function show(card: string) {
    const me = g.P[g.cur]; if (me) stage().view?.perform(card, me.pos)
    clearTimeout(cineTimer); s.cine = card; if (!prefs.mute) cast(card)
    cineTimer = window.setTimeout(() => s.cine = null, card=='doom' ? 6000 : 3200)
  }
  function spin(name: string, n: number) { s.wheel = {name,n}; sing(SONG.wheel,'square',.22); setTimeout(confetti,2300); setTimeout(() => s.wheel = null, 3800/(prefs.fast?2:1)) }
  function roll(n: number) { s.die = n; stage().view?.roll(n); setTimeout(() => s.die = 0, 1100) }
  /** Pawns step through every landing in order, after any die has settled. */
  function walk(p: number, to: number) {
    const now = Date.now(), at = Math.max(busy[p] ?? now, now+(s.die?900:0))
    s.shown[p] ??= g.P[p].pos
    busy[p] = at+450
    setTimeout(() => {
      s.shown[p] = to
      const trail = TRAILS[stage().seats[p].trail]; if (trail?.length) burst(...tile(to),trail,14,{power:.5})
      if (g.P[p].titan) setTimeout(() => { if (!prefs.mute) thud(); flash('shake',450) }, 650)
      sing([240,360],'sine',.05)
      if (busy[p]==at+450) setTimeout(() => { if (busy[p]==at+450) delete s.shown[p] }, 450)
    }, at-now)
  }
  function emit(t: Fx, text: string, n?: number) {
    if (t=='wheel') { setTimeout(() => spin(text,n!), 600); return }
    if (t=='super') return show(text)
    if (t=='step') { last = n!; return walk(+text,n!) }
    if (t=='revenge' || t=='revive' || t=='crate' || t=='combo') confetti()
    if (t=='stomp') { stage().view?.shake(2); setTimeout(() => { if (g.P.filter(p => p.alive).length<2) flash('slow',2500) }) }
    sing(SONG[t], t=='stomp'||t=='blocked' ? 'sawtooth' : 'triangle')
    if (t=='roll') roll(n!)
    if (t=='sudden') flash('alarm',2000)
    const special = t=='card' && ['neuro','doom','mason','phantom'].includes(g.discard!) ? g.discard as Special : null
    const spot = last, who = g.cur
    setTimeout(() => {
      if (special) return show(special)
      const beyond = stage().beyond
      if (beyond) return
      if (t=='card') burst(innerWidth/2,innerHeight-90,['#fff6df','#ffd35c'],18)
      else if (t=='points') { const m = document.querySelectorAll('.mat')[who]?.getBoundingClientRect(); burst(...tile(spot),['#ffd35c','#f0a81c','#fff1b0'],50,{coin:true,to:m && [m.left+m.width/2,m.top+m.height/2]}) }
      else if (t=='stomp') { flash('shake',500); burst(...tile(spot),['#cbb89a','#8a6a48','#e2604a'],90,{power:1.6}) }
      else if (t!='roll') burst(...tile(spot),['#6fd0c0','#b98cf0','#fff'],45)
    }, s.die?900:0)
    if (text) call(t,text)
  }
  const heat = () => s.forced ?? (g.phase=='setup' || g.phase=='over' ? 0 : g.doom!=null || g.ring>=3 ? 3 : g.ring>0 || g.round>=9 ? 2 : g.round>=5 ? 1 : 0)
  /** Call from a component so sound levels and tension follow the match. */
  function watch() {
    $effect(() => { vol.sfx = prefs.mute ? 0 : prefs.sfx; vol.music = prefs.mute ? 0 : prefs.music; vol.heat = Math.min(3,Math.max(heat(),(g.P[g.cur]?.streak ?? 0)*.5)) })
    $effect(() => {
      const h = heat(); chaos.level = h; document.body.dataset.heat = String(h)
      if (h>before && g.phase!='setup') queueMicrotask(() => call('sudden',['','The tension rises','DANGER','TOTAL MAYHEM'][h]))
      before = h
      if (h<2) return
      const beat = setInterval(() => { if (!prefs.mute) heartbeat(); if (h==3) burst(Math.random()*innerWidth,innerHeight,['#ff5a1f','#ffd35c'],3,{power:1.3}) }, h==3 ? 850 : 1400)
      return () => clearInterval(beat)
    })
  }
  return { s, emit, call, show, spin, roll, flash, heat, watch }
}
