<script lang="ts">
  import Demo from './Demo.svelte'
  import Piece from './Piece.svelte'
  import { LOG, ERAS, type Entry, type Era } from '../game/changelog.ts'
  import { attach, confetti, play, burst } from '../game/fx.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import './changelog.css'
  let { onclose }: { onclose: () => void } = $props()
  let only = $state<'all'|Entry['tier']>('all'), depth = $state(0)
  const shown = $derived(LOG.filter(u => only=='all' || u.tier==only))
  // Consecutive entries from the same period share one capsule.
  const chapters = $derived(shown.reduce<{ era: Era, items: Entry[] }[]>((a,u) => { const last = a[a.length-1]; if (last?.era==u.era) last.items.push(u); else a.push({ era:u.era!, items:[u] }); return a }, []))
  const LABEL = { milestone:'Milestone', update:'Update', patch:'Patch' }
  /** Pages slide in as they are reached; milestones get a celebration. */
  function reveal(node: HTMLElement, tier: Entry['tier']) {
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      node.classList.add('seen'); o.disconnect()
      if (tier!='milestone') return
      confetti(); if (!prefs.mute) play([392,523,659,784,1047],'triangle',.1)
      const r = node.getBoundingClientRect(); setTimeout(() => burst(innerWidth/2, Math.max(120,r.top+140), ['#ffd35c','#fff1b0','#e2604a'], 110, {coin:true,power:1.8}), 400)
    }, { threshold:.25 })
    o.observe(node)
    return { destroy: () => o.disconnect() }
  }
  const scroll = (e: Event) => { const el = e.currentTarget as HTMLElement; depth = el.scrollTop/Math.max(1,el.scrollHeight-el.clientHeight) }
</script>
{#snippet rollout(u: Entry)}{#if u.phases}<ol class="phases">{#each u.phases as [name,text], i}<li style:--d="{i*.18}s"><b>{i+1}</b><span><strong>Phase {i+1}: {name}</strong>{text}</span></li>{/each}</ol>{/if}{/snippet}
<div class="journal" onscroll={scroll} role="dialog" aria-label="Update log">
  <header class="jhead"><h2>The Traversal Scrapbook</h2>
    <div class="chips">{#each ['all','milestone','update','patch'] as const as t}<button class={{on:only==t}} aria-pressed={only==t} onclick={() => only = t}>{ {all:'Everything',milestone:'Milestones',update:'Updates',patch:'Patches'}[t]}</button>{/each}<button class="x" onclick={onclose}>Close</button></div>
  </header>
  <div class="walker" style:top="calc(120px + {depth}*(100dvh - 200px))" aria-hidden="true">{#key Math.round(depth*24)}<span><Piece {...prefs.look.seats[0]} /></span>{/key}</div>
  {#each chapters as ch (ch.era+ch.items[0].v)}<section class="era era-{ch.era}"><header class="plate"><h3>{ERAS[ch.era][0]}</h3><p>{ERAS[ch.era][1]}</p></header>
  <ol class="trail">
    {#each ch.items as u (u.v)}
      <li class={['page',u.tier]} use:reveal={u.tier}>
        {#if u.tier=='milestone'}
          <div class="rays"></div><span class="seal">Milestone</span><strong class="giant">{u.v}</strong><h3>{u.title}</h3><p class="line">{u.line}</p>
          <Demo kind={u.demo!} />
          {@render rollout(u)}
          <ul>{#each u.notes as n}<li>{n}</li>{/each}</ul><small>{u.date}</small>
        {:else}
          <span class="tag">{u.v}</span><h3>{u.title}</h3><small>{LABEL[u.tier]} · {u.date}</small>
          {#if u.demo}<p class="line">{u.line}</p><Demo kind={u.demo} />{/if}
          {@render rollout(u)}<ul>{#each u.notes as n}<li>{n}</li>{/each}</ul>
        {/if}
      </li>
    {/each}
  </ol></section>{/each}
  <p class="end">You reached the very first tile.</p>
</div>
<canvas class="sparks" use:attach></canvas>
