<script lang="ts">
  import Card from './Card.svelte'
  import Piece from './Piece.svelte'
  import Art from './Art.svelte'
  import { RARITY, penalty, SUPERS, CARDS, type Card as CardType } from '../core/engine.ts'
  import { TILES, TILE_INFO } from '../game/cards.ts'
  import { prefs } from '../game/prefs.svelte.ts'
  import './howto.css'
  let { onclose }: { onclose: () => void } = $props()
  const PAGES = ['The goal','Your turn','Moving','The floor','Stomps & ghosts','Scoring','Cards','Big powers','Rising chaos','Multiplayer']
  let page = $state(0)
  const ring = (pts: number[][]) => pts.flatMap(([r,c]) => [[r,c],[-r,-c],[c,-r],[-c,r]])
  /** Where each movement card can take you, on a 7×7 patch around the pawn. */
  const MOVES: [string,string,number[][]][] = [
    ['step','Free step: 1 straight. Always yours.',ring([[0,1]])], ['cross','1 diagonal',ring([[1,1]])], ['dash','Exactly 2 straight',ring([[0,2]])], ['glide','Exactly 2 diagonal',ring([[2,2]])],
    ['sprint','Exactly 3 straight',ring([[0,3]])], ['stride','1 any direction',ring([[0,1],[1,1]])], ['hop','L-shaped jump',ring([[1,2],[2,1]])], ['leap','Pick a direction, roll 1–6',ring([[0,1],[0,2],[0,3]])]]
  const me = $derived(prefs.look.seats[0]), rival = $derived(prefs.look.seats[1])
  const go = (d: number) => page = Math.max(0,Math.min(PAGES.length-1,page+d))
</script>
<svelte:window onkeydown={e => { if (e.key=='ArrowRight') go(1); if (e.key=='ArrowLeft') go(-1) }} />
<div class="howto" role="dialog" aria-label="How to play">
  <header><h2>How to Play</h2><button class="b" onclick={onclose}>Close</button></header>
  <nav>{#each PAGES as name, i}<button class={{on:page==i}} aria-current={page==i} onclick={() => page = i}>{i+1}. {name}</button>{/each}</nav>
  {#key page}<article>
    <h3>{PAGES[page]}</h3>
    {#if page==0}
      <div class="scene"><span class="t pt big">100</span><span class="runner"><Piece {...me} big /></span><span class="t big crumbling"></span></div>
      <p class="lead">Grab gold while the floor disappears beneath everyone.</p><p>2–4 players start in the corners of a 15×15 board. The match ends when one player is left standing, or when a Final Destiny countdown runs out. <b>Highest score wins</b>, not merely the last survivor.</p>
    {:else if page==1}
      <ol class="steps"><li><b>Draw</b> one card. Your hand holds up to 5.</li><li><b>Power up</b> if you like: at most one power card, special or Supercard.</li><li><b>Move</b> once, with your free step or a movement card.</li></ol>
      <p>Pick a card to preview where it goes, then tap a tile twice: once to aim, once to confirm. You can also drag a card onto the board, or long-press to inspect it.</p>
    {:else if page==2}
      <div class="moves">{#each MOVES as [id,text,pts]}<figure><div class="grid7">{#each Array(49) as _,i}<i class={{me:i==24, go:pts.some(([r,c]) => (r+3)*7+c+3==i)}}></i>{/each}</div><figcaption><b>{id=='step' ? 'Free step' : CARDS[id as CardType][0]}</b>{text}</figcaption></figure>{/each}</div>
      <p><b>Warp</b> teleports you to a random open tile. You can jump over rocks and holes, but never land on them.</p>
    {:else if page==3}
      <ul class="tilelist">{#each TILES as [k,n,d]}<li><i class="t {k}"></i><span><b>{n}</b> {k=='hole' ? 'Gone for good, unless someone repairs it.' : TILE_INFO[k] ?? d}</span></li>{/each}</ul>
      <p>A plain or gold tile <b>cracks</b> on the first landing and <b>collapses</b> after the second, once you leave. Only you can enter your own corner.</p>
    {:else if page==4}
      <div class="scene"><span class="squash"><Piece {...rival} big /></span><span class="slam"><Piece {...me} big /></span></div>
      <p><b>Land on a rival to stomp them.</b> You also spin the jackpot wheel: +10, +20, +40 or an Epic card. Stomp whoever last stomped you for +25 revenge. Running out of moves knocks you out too.</p>
      <p><b>Ghosts</b> still play: each turn earns a charge and cracks a fresh tile. Spend 2 charges on a hidden trap, or 4 to return to life, once.</p>
    {:else if page==5}
      <ul class="score"><li><b>Gold</b> 10–100, first landing only</li><li><b>Combo</b> gold on back-to-back turns pays ×2, then ×3</li><li><b>+40</b> last one standing</li><li><b>+30</b> each: most stomps, most fresh tiles, most cards played</li><li><b>Leftover cards cost you:</b> 2, 3, 6 or 12 by rarity</li></ul>
    {:else if page==6}
      {#each ['common','uncommon','rare','epic'] as t}<h4>{t} · −{penalty(Object.keys(RARITY).find(k => RARITY[k as CardType]==t) as CardType)} if held</h4><div class="gallery">{#each Object.keys(RARITY).filter(k => RARITY[k as CardType]==t) as k}<Card id={k as CardType} />{/each}</div>{/each}
    {:else if page==7}
      <h4>Special card: one random power each, one use</h4><div class="gallery">{#each ['neuro','doom','mason','phantom'] as const as k}<Card id={k} />{/each}</div>
      <h4>Supercards: fill your meter to earn one</h4><p>Stomps +4, gold and crates +2, fresh tiles +1. Last place fills twice as fast.</p><div class="gallery">{#each SUPERS as k}<Card id={k} />{/each}</div>
    {:else if page==8}
      <div class="orbit">{#each ['meteor','doom','titan'] as id}<span><Art {id} /></span>{/each}</div>
      <ul class="steps"><li><b>Every 3rd round</b> a mystery crate drops, holding an Epic card.</li><li><b>Round 12 on</b>, the outer ring collapses every other round.</li><li><b>Final Destiny</b> (round 6+) gives everyone exactly 2 more turns, with no survivor bonus.</li></ul>
    {:else}
      <ol class="steps"><li><b>Host a table</b> on a laptop or TV.</li><li><b>Scan the QR code</b> with each phone and take a seat.</li><li><b>Play from your hand.</b> The big screen never shows your cards.</li></ol><p>If a phone drops, it rejoins by itself. The host can skip an absent player or hand their seat to a new phone. On one device instead? Choose Play here and pass it round.</p>
    {/if}
  </article>{/key}
  <footer><button class="b" disabled={page==0} onclick={() => go(-1)}>Back</button><span>{page+1} / {PAGES.length}</span><button class="b go-btn" onclick={() => page==PAGES.length-1 ? onclose() : go(1)}>{page==PAGES.length-1 ? 'Let’s play' : 'Next'}</button></footer>
</div>
