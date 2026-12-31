<script lang="ts">
  import Piece from './Piece.svelte'
  import Card from './Card.svelte'
  import { COLORS, MODELS, HATS, FACES, PATTERNS, TRAILS, LANDINGS, PARTIES, STYLES, type Model } from '../game/cosmetics.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import { attach, burst, confetti } from '../game/fx.ts'
  import './wardrobe.css'
  let { onclose }: { onclose: () => void } = $props()
  const TABS = ['Pawn','Effects','Board','Table','Cards']
  let tab = $state('Pawn'), seat = $state(0), step = $state(0)
  const look = $derived(prefs.look), me = $derived(look.seats[seat])
  const PATH = [0,1,2,8,14,15,16,10]
  // The preview pawn keeps walking, leaving its trail and landing effect behind it.
  $effect(() => {
    const t = setInterval(() => {
      step = (step+1)%PATH.length
      const r = document.querySelector(`.pv i:nth-child(${PATH[step]+1})`)?.getBoundingClientRect(); if (!r) return
      const x = r.left+r.width/2, y = r.top+r.height/2
      if (TRAILS[me.trail]?.length) burst(x,y,TRAILS[me.trail],10,{power:.45})
      if (LANDINGS[me.landing]?.length) setTimeout(() => burst(x,y+10,LANDINGS[me.landing],14,{power:.6}), 350)
    }, 900)
    return () => clearInterval(t)
  })
  function random() {
    const pick = <T,>(a: T[]) => a[Math.random()*a.length|0]
    const taken = look.seats.filter((_,i) => i!=seat).map(s => s.color)
    Object.assign(prefs.look.seats[seat], { model: pick(Object.keys(MODELS)), color: pick(COLORS.filter(c => !taken.includes(c))), hat: pick(Object.keys(HATS)), face: pick(Object.keys(FACES)), pattern: pick(Object.keys(PATTERNS)), trail: pick(Object.keys(TRAILS)), landing: pick(Object.keys(LANDINGS)) })
    confetti()
  }
</script>
{#snippet choices(label: string, keys: string[], field: 'model'|'hat'|'face'|'pattern')}
  <h3>{label}</h3><div class="tiles">{#each keys as k}<button class={{on:me[field]==k}} aria-pressed={me[field]==k} onclick={() => prefs.look.seats[seat][field] = k as Model}><Piece {...me} {...{[field]:k}} big /><small>{k}</small></button>{/each}</div>
{/snippet}
<div class="wardrobe" role="dialog" aria-label="Wardrobe">
  <header><h2>The Wardrobe</h2><button class="b" onclick={random}>Surprise me</button><button class="b go-btn" onclick={onclose}>Done</button></header>
  <section class="preview">
    <div class="board pv {look.board!='map' && 'skin-'+look.board}">{#each Array(18) as _,i}<i class={['t', {pt:i==4||i==13}]}></i>{/each}
      <span class="walker" style:left="{PATH[step]%6*100/6}%" style:top="{(PATH[step]/6|0)*100/3}%">{#key step}<span><Piece {...me} big /></span>{/key}</span></div>
    <div class="pvcards"><Card id="hop" /><span class="pile">Deck</span></div>
  </section>
  <nav role="tablist">{#each TABS as t}<button role="tab" aria-selected={tab==t} class={{on:tab==t}} onclick={() => tab = t}>{t}</button>{/each}</nav>
  <section class="rack">
    {#if tab=='Pawn' || tab=='Effects'}<div class="seats-row">{#each look.seats as s, i}<button class={{on:seat==i}} aria-pressed={seat==i} onclick={() => seat = i}><Piece {...s} big /><small>Seat {i+1}</small></button>{/each}</div>{/if}
    {#if tab=='Pawn'}
      {@render choices('Shape', Object.keys(MODELS), 'model')}
      <h3>Colour</h3><div class="swatches">{#each COLORS as c}<button style:background={c} class={{on:me.color==c}} disabled={look.seats.some((s,j) => j!=seat && s.color==c)} aria-label="Colour {c}" onclick={() => prefs.look.seats[seat].color = c}></button>{/each}</div>
      {@render choices('Hat', Object.keys(HATS), 'hat')}
      {@render choices('Face', Object.keys(FACES), 'face')}
      {@render choices('Paint job', Object.keys(PATTERNS), 'pattern')}
    {:else if tab=='Effects'}
      {#each [['Walking trail',TRAILS,'trail'],['Landing',LANDINGS,'landing']] as const as [title,table,field]}<h3>{title}</h3><div class="tiles">{#each Object.entries(table) as [k,colors]}<button class={{on:me[field]==k}} onclick={(e) => { prefs.look.seats[seat][field] = k; if (colors.length) burst(e.clientX,e.clientY,colors,30) }}><span class="dots">{#each colors as c}<i style:background={c}></i>{/each}</span><small>{k}</small></button>{/each}</div>{/each}
      <h3>Victory celebration</h3><div class="tiles">{#each Object.entries(PARTIES) as [k,name]}<button class={{on:look.party==k}} onclick={() => { prefs.look.party = k; confetti() }}><small>{name}</small></button>{/each}</div>
    {:else}
      {#each Object.entries(tab=='Cards' ? { cards: STYLES.cards, back: STYLES.back } : tab=='Board' ? { board: STYLES.board } : { table: STYLES.table }) as [kind,list]}
        <h3>{kind=='back' ? 'Deck back' : kind=='cards' ? 'Card style' : tab+' theme'}</h3>
        <div class="themes">{#each Object.entries(list) as [id,name]}<button class={['theme', kind+'-'+id, {on:look[kind as 'board']==id}]} onclick={() => prefs.look[kind as 'board'] = id}><i></i>{name}</button>{/each}</div>
      {/each}
    {/if}
  </section>
</div>
<canvas class="sparks" use:attach></canvas>
