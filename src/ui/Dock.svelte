<script lang="ts">
  import { fly } from 'svelte/transition'
  import Card from './Card.svelte'
  import Icon from './Icon.svelte'
  import { cardName } from '../game/cards.ts'
  import type { Play } from '../game/play.svelte.ts'
  let { p }: { p: Play } = $props()
  const g = $derived(p.g), me = $derived(g.P[g.cur])
  const cramped = $derived(p.myTurn && me.alive && p.e.targets(me,'step').length<2)
  const TILT = [-6,-4,0,4,8]
  const mark = (name: string|null) => p.ui.mark = g.P.find(q => q.name==name)?.id ?? null
</script>
<section class="dock" style:--c={me ? p.seats()[me.id].color : '#9a6234'} aria-live="polite">
  {#if g.prompt}
    <p><b>{g.prompt.text}</b> {#if g.prompt.cells.length && !p.table}Tap once to aim, again to confirm.{/if}</p>
    {#if !g.prompt.busy && !p.table}
      {#each g.prompt.options ?? [] as o, index}<button class="b" onclick={() => p.send({ type:'option', index } as never)} onpointerenter={() => mark(o.label)} onfocus={() => mark(o.label)} onpointerleave={() => mark(null)}>{o.label}</button>{/each}
      <button class="b" onclick={() => p.send({ type:'cancel' })}>{g.prompt.ghost ? 'Skip' : g.prompt.done ? 'Done' : 'Cancel'}</button>
    {/if}
  {:else if p.table && g.phase=='turn'}
    <div class="bar"><h2>{me.name}’s turn</h2><small>Round {g.round}{g.doom!=null ? ` · ${g.doom} turns left` : ''} · play on your phone</small></div>
  {:else if p.myTurn}
    <div class="bar"><h2>{me.name}’s turn</h2><small>Round {g.round}{g.doom!=null ? ` · ${g.doom} turns left` : ''}</small>
      {#if cramped}<b class="warn">Danger: you’re nearly trapped!</b>{/if}
      {#if p.chosen}<button class="b go-btn" onclick={p.playChosen}>Play {cardName(p.chosen.id)}</button>{/if}
      {#if p.current?.you.stuck}<button class="b" onclick={() => p.send({ type:'giveUp' })}>I’m stuck, knock me out</button>{/if}
    </div>
    <div class="hand" style:--n={p.hand.length}>
      <div class="pile">Main<br>deck</div>
      {#each p.hand as c, i (c.key)}
        <div in:fly={{x:-200,y:-60}} out:fly={{x:200,y:-120}}><Card id={c.id} why={c.why} picked={p.ui.sel==c.key} tilt={TILT[i%5]} onclick={() => p.select(c)} ondrop={(x,y) => p.drop(c,x,y)} onhold={() => p.ui.inspect = c.id} /></div>
      {/each}
      <div class="pile discard">{#if g.discard}<Icon n={g.discard} />{/if}Discard</div>
    </div>
  {/if}
</section>
