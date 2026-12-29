<script lang="ts">
  /** Everything loud on a phone. It only reacts to events; it never touches the game. */
  import { onMount, type Snippet } from 'svelte'
  import { fly, scale } from 'svelte/transition'
  import Cinematic from '../ui/Cinematic.svelte'
  import Die from '../ui/Die.svelte'
  import Wheel from '../ui/Wheel.svelte'
  import Piece from '../ui/Piece.svelte'
  import { CARDS, type Card } from '../core/engine.ts'
  import { burst, confetti, play, cast, thud, heartbeat, chaos } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { View } from '../core/match.ts'
  import type { PublicSeat, FxEvent } from './net.ts'
  import './phonefx.css'
  let { view, seats, children }: { view: View, seats: PublicSeat[], children: Snippet } = $props()
  let cine = $state<string|null>(null), die = $state(0), wheel = $state<{n:number,name:string}|null>(null), jolt = $state(''), id = 0, timer = 0
  let banners = $state<{ id: number, t: string, text: string, who: number }[]>([])
  const heat = $derived(view.phase=='over' ? 0 : view.doom!=null || view.round>=14 ? 3 : view.round>=9 ? 2 : view.round>=5 ? 1 : 0)
  const color = $derived(seats[view.seat]?.color ?? '#ffd35c')
  const sing = (n: number[], t?: OscillatorType, gap?: number) => { if (!prefs.mute) play(n,t,gap) }
  const buzz = (p: number|number[]) => { try { navigator.vibrate?.(p) } catch {} }
  const at = (x = .5, y = .4) => [innerWidth*x, innerHeight*y] as const
  function shake(kind: string, ms: number) { jolt = ''; requestAnimationFrame(() => jolt = kind); setTimeout(() => jolt = '', ms) }
  function fountain(colors: string[], coin = false) { for (let i=0;i<5;i++) setTimeout(() => burst(...at(.1+i*.2,.85),colors,28,{coin,power:1.7}), i*90) }
  const SHOW: Partial<Record<FxEvent['t'], { colors: string[], notes: number[], jolt?: string }>> = {
    points: { colors:['#ffd35c','#f0a81c','#fff1b0'], notes:[660,880,1100,1320,1760] },
    stomp: { colors:['#cbb89a','#8a6a48','#e2604a'], notes:[160,110,70], jolt:'quake' },
    launch: { colors:['#8fc0a9','#fff'], notes:[330,495,660,990], jolt:'spring' },
    swap: { colors:['#b7a2cf','#fff'], notes:[440,660,440,880], jolt:'twist' },
    blocked: { colors:['#8d8a80','#fff'], notes:[180,120], jolt:'nudge' },
    home: { colors:['#d9775f','#fff1b0'], notes:[500,375,250], jolt:'nudge' },
    crate: { colors:['#b5651d','#ffd35c','#fff'], notes:[392,523,659,1047], jolt:'spring' },
    combo: { colors:['#ff9a1f','#ff5a1f','#ffd35c'], notes:[784,988,1175,1568] },
    trap: { colors:['#b98cf0','#3b2350','#fff'], notes:[200,150,100,60], jolt:'quake' },
    sudden: { colors:['#e2604a','#ff9a1f'], notes:[110,104,98,92], jolt:'quake' },
    revenge: { colors:['#e2371f','#ffd35c'], notes:[220,330,440,880], jolt:'quake' },
    revive: { colors:['#9fd3d0','#fff'], notes:[262,392,523,784], jolt:'spring' },
  }
  export function handle(e: FxEvent) {
    const mine = e.actor==view.seat
    if (e.card) { clearTimeout(timer); cine = e.card; if (!prefs.mute) cast(e.card); buzz(e.card=='titan' || e.card=='doom' ? [300,80,300,80,500] : [120,60,220]); timer = window.setTimeout(() => cine = null, e.card=='doom' ? 6000 : 3200); setTimeout(() => fountain([color,'#ffd35c','#fff']), 900); return }
    if (e.t=='roll') { die = e.n ?? 1; sing([180,220,260,330,440]); buzz([30,40,30,40,90]); setTimeout(() => { die = 0; burst(...at(),['#fff6df','#ffd35c'],70,{power:1.5}) }, 1100); return }
    if (e.t=='wheel') { setTimeout(() => { wheel = { n: e.n ?? 0, name: e.text }; sing([523,587,659,698,784,880,988,1047],'square',.22); setTimeout(() => { confetti(); buzz([80,40,200]) },2300); setTimeout(() => wheel = null, 3800) }, 600); return }
    if (e.t=='card') { burst(...at(.5,.8),['#fff6df','#ffd35c',color],36); sing([520,780]); return }
    const s = SHOW[e.t]; if (!s) return
    banners = [...banners.slice(-2), { id:++id, t:e.t, text:e.text, who:e.actor }]; const me = id; setTimeout(() => banners = banners.filter(b => b.id!=me), 1900)
    burst(...at(.2,.35),s.colors,mine ? 70 : 30,{ coin:e.t=='points' }); burst(...at(.8,.35),s.colors,mine ? 70 : 30,{ coin:e.t=='points' })
    if (mine && (e.t=='points' || e.t=='crate' || e.t=='combo' || e.t=='revenge')) { fountain(s.colors, e.t=='points'); buzz([60,30,60,30,160]) }
    sing(s.notes, e.t=='stomp' || e.t=='blocked' ? 'sawtooth' : 'triangle')
    if (s.jolt) { shake(s.jolt,700); if (s.jolt=='quake') { if (!prefs.mute) thud(); buzz([200,60,200]) } }
  }
  // The room itself heats up.
  $effect(() => {
    document.body.dataset.heat = String(heat); chaos.level = heat
    if (heat<2) return
    const t = setInterval(() => { if (!prefs.mute) heartbeat(); if (view.turn==view.seat) buzz([25,90,25]); burst(Math.random()*innerWidth,innerHeight,['#ff5a1f','#ffd35c'],4,{power:1.4}) }, heat==3 ? 800 : 1400)
    return () => clearInterval(t)
  })
  $effect(() => { if (view.phase!='over') return; const t = setInterval(confetti,2600); confetti(); return () => clearInterval(t) })
  onMount(() => {
    const spark = (e: PointerEvent) => { burst(e.clientX,e.clientY,['#ffd35c','#fff1b0',color],12,{power:.6}); buzz(8) }
    addEventListener('pointerdown',spark)
    return () => { removeEventListener('pointerdown',spark); delete document.body.dataset.heat; chaos.level = 0 }
  })
</script>
<div class="candle" aria-hidden="true"></div>
<div class="motes" aria-hidden="true">{#each Array(26) as _,i}<i class={['m'+i%4]} style:left="{i*37%100}%" style:animation-delay="{-i*.83}s" style:animation-duration="{7+i%6*2}s"></i>{/each}</div>
<div class={['stagefx', jolt, cine && 'w-'+cine]}>{@render children()}</div>
{#if view.phase=='turn' && view.turn==view.seat}<div class="myframe" style:--c={color} aria-hidden="true"></div>{/if}
<div class="banners" role="status">{#each banners as b (b.id)}<div class={['banner',b.t]} in:fly={{x:-300,duration:350}} out:scale={{start:1.6}}>{#if seats[b.who]}<Piece model={seats[b.who].model} color={seats[b.who].color} />{/if}<span>{b.text}</span></div>{/each}</div>
{#if cine}{#key cine}<Cinematic id={cine} name={CARDS[cine as Card][0]} />{/key}{/if}
{#if die}<div class="rays-burst"></div><Die n={die} />{/if}
{#if wheel}<Wheel {...wheel} />{/if}
