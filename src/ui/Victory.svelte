<script lang="ts">
  import { scale } from 'svelte/transition'
  import { held } from '../core/engine.ts'
  import { confetti, play, burst } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p }: { p: Play } = $props()
  const g = $derived(p.g), seats = $derived(p.seats())
  const ranked = $derived([...g.P].sort((a,b) => b.total-a.total))
  let count = $state(0)
  /** The winner's chosen celebration. */
  function party() {
    const kind = prefs.look.party
    if (kind=='confetti') return confetti()
    const colors = kind=='gold' ? ['#ffd35c','#f0a81c','#fff1b0'] : kind=='petals' ? ['#ff9ec4','#ffd3e4','#e2604a'] : ['#6db6ff','#ffd35c','#ff6b8a','#8fe0a0']
    for (let i=0;i<8;i++) setTimeout(() => burst(Math.random()*innerWidth, innerHeight*(kind=='fireworks' ? .15+Math.random()*.4 : .05), colors, kind=='fireworks' ? 70 : 30, { coin:kind=='gold', power:kind=='fireworks' ? 1.6 : .7 }), i*280)
  }
  $effect(() => {
    const sing = (n: number[], t?: OscillatorType, gap?: number) => { if (!prefs.mute) play(n,t,gap) }
    const tick = setInterval(() => { count = Math.min(1,count+.02); if (count<1) sing([500+count*600],'sine'); else { clearInterval(tick); party(); sing([523,659,784,1047,784,1047],'square',.14) } }, 60)
    return () => { clearInterval(tick) }
  })
  const names = () => g.P.map(q => q.name)
</script>
<div class="curtain late"><h2>{ranked[0].total==ranked[1].total ? 'It’s a tie!' : ranked[0].name+' wins!'}</h2>
  <div class="podium">{#each [ranked[1],ranked[0],ranked[2]] as q}{#if q}<div style:--c={seats[q.id].color} style:height="{q.total==ranked[0].total ? 150 : q.total==ranked[1].total ? 110 : 80}px"><b>{q.name}</b><span>{Math.round(q.total*count)}</span></div>{/if}{/each}</div>
  {#if count==1}<div class="grid">{#each g.trophies as [title,name]}<div class="note award" in:scale><b>{title}</b><br>{name} +30</div>{/each}</div>{/if}
  {#if g.reel?.length}<button class="b go-btn" onclick={() => p.ui.panel = 'replay'}>Watch the highlight reel</button>{/if}
  <table class="note"><thead><tr><th>Player</th><th>Earned</th><th>Cards held</th><th>Trophies</th><th>Total</th></tr></thead>
    <tbody>{#each ranked as q}<tr><th style:color={seats[q.id].color}>{q.name}</th><td>{q.score}</td><td>−{held(q)}</td><td>+{q.total-q.score+held(q)}</td><td><b>{q.total}</b></td></tr>{/each}</tbody></table>
  <div><button class="b" onclick={() => p.start(names())}>{g.map=='random' ? 'Rematch on a new random map' : 'Rematch'}</button> <button class="b" onclick={() => p.table ? p.table.leave() : p.e.reset()}>{p.table ? 'Back to lobby' : 'New players'}</button></div>
</div>
