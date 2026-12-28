<script lang="ts">
  import { fly } from 'svelte/transition'
  import Icon from './Icon.svelte'
  import Piece from './Piece.svelte'
  import { N } from '../core/maps.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p }: { p: Play } = $props()
  const g = $derived(p.g), s = $derived(p.d.s), seats = $derived(p.seats())
  const xy = (i: number) => ({ x: i%N/N*100+'%', y: (i/N|0)/N*100+'%' })
  const me = $derived(g.P[g.cur])
  const ends = $derived(me ? (g.prompt?.cells ?? p.targets).map(i => p.e.launch(me,i)).filter(i => i!=null) : [])
  const tag = (q: {id:number,name:string}) => g.P.filter(o => o.name[0].toUpperCase()==q.name[0].toUpperCase()).length>1 ? q.name[0]+(q.id+1) : q.name[0]
  $effect(() => { if (prefs.zoom && me) document.querySelector('.slot.now')?.scrollIntoView({behavior:'smooth',block:'center',inline:'center'}); void me?.pos })
</script>
<div class={['board', g.map, prefs.look.board!='map' && 'skin-'+prefs.look.board, {shake:s.shake, alarm:s.alarm, zoom:prefs.zoom, slow:s.slow}]}>
  {#each g.T as t, i}
    {@const gone = (t.k=='' || t.k=='pt') && p.e.hole(i)}
    {@const go = g.prompt?.cells.includes(i)}
    {@const seen = p.targets.includes(i)}
    {@const who = p.e.at(i)}
    {@const home = g.homes.indexOf(i)}
    <button class={['t', gone ? 'hole' : t.k, {go, aim:go && p.ui.aim==i, see:seen, spent:t.got, end:ends.includes(i), wobble:t.v>1 && who, victim:(go || seen) && who && who.id!=g.cur}]}
      style:background={home>=0 && g.P[home] ? seats[home].color+'aa' : null}
      aria-label="row {(i/N|0)+1} column {i%N+1} {gone?'hole':t.k}" data-i={i} use:hold={() => p.ui.inspect = 'tile'+i} onclick={() => p.tap(i)}>
      {#if g.crates.includes(i)}<span class="drop crate">?</span>{/if}
      {#if !p.table && g.traps.includes(i) && me && !me.alive}<span class="drop trapmark"><Icon n="phantom" /></span>{/if}
      {#if p.chosen?.id=='leap' && seen}<b class="num">{Math.abs((i/N|0)-(me.pos/N|0))+Math.abs(i%N-me.pos%N)}</b>{/if}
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
    {#each g.P.filter(q => !q.alive) as q (q.id)}<div class="slot spirit" style:left={xy(q.pos).x} style:top={xy(q.pos).y} style:color={seats[q.id].color}><Icon n="phantom" /></div>{/each}
    {#each g.P.filter(q => q.alive) as q (q.id)}
      {@const spot = s.shown[q.id] ?? q.pos}
      <div class={['slot', {now:q.id==g.cur, titan:q.titan, midas:q.midas}]} style:left={xy(spot).x} style:top={xy(spot).y} in:fly={{y:-300,delay:q.id*200,duration:600}} out:fly={{y:-200,x:120,duration:700}}>
        {#key spot}<span class="pawn"><Piece model={seats[q.id].model} color={seats[q.id].color} /><b>{tag(q)}</b></span>{/key}
        <em class={['badge', {ice:q.frozen, hot:q.streak, marked:p.ui.mark==q.id}]}>{q.hand.length}</em>
      </div>
    {/each}
  </div>
</div>
<script module lang="ts">
  import { hold } from '../game/actions.ts'
</script>
