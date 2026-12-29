<script lang="ts">
  /** A tiny living diorama for each update, built from the game's own pieces. */
  import Art from './Art.svelte'
  import Icon from './Icon.svelte'
  import Piece from './Piece.svelte'
  import type { Demo } from '../game/changelog.ts'
  let { kind }: { kind: Demo } = $props()
  const many = (n: number) => Array.from({length:n}, (_,i) => i)
  const RED = '#c0392b', BLUE = '#2867a8'
</script>
<div class="demo d-{kind}" aria-hidden="true">
  {#if kind=='born' || kind=='home'}
    <div class="dboard">{#each many(21) as i}<i class={{gold:i==10||i==3, falls:i==8||i==9||i==11}} style:--d="{(i%7)*.45}s"></i>{/each}<span class="dhop"><Piece model="pawn" color={RED} /></span></div>
  {:else if kind=='cards' || kind=='deck'}
    {#each (kind=='cards' ? ['step','cross','leap','swap','draw'] : ['glide','warp','quake','freeze','jackpot','encore','hop']) as id, i}<span class="dcard" style:--i={i-(kind=='cards'?2:3)} style:--d="{i*.12}s"><Icon n={id} /></span>{/each}
  {:else if kind=='maps'}
    {#each ['#8a5530','#6f9fbb','#c2410c','#59713a'] as c, i}<span class="dmap" style:--c={c} style:--d="{i*-1}s"></span>{/each}
  {:else if kind=='chaos'}
    <span class="dwheel"></span><b class="dpin">▼</b><span class="dcrate">?</span>{#each many(10) as i}<i class="dcoin" style:left="{8+i*9}%" style:--d="{i*-.23}s"></i>{/each}
  {:else if kind=='super' || kind=='cinema'}
    {#each (kind=='super' ? ['meteor','blackhole','midas','titan','rewind','splitter'] : ['neuro','doom','mason','phantom']) as id, i}<span class="dart" style:--i={i} style:--n={kind=='super'?6:4}><Art {id} /></span>{/each}
  {:else if kind=='wardrobe'}
    {#each ['knight','crown','cat','rocket','mushroom','tower'] as m, i}<span class="dpiece" style:--d="{i*-.3}s"><Piece big model={m as 'cat'} color={['#c0392b','#2867a8','#b77905','#6b3f8f','#2f8a57','#d1568f'][i]} /></span>{/each}
  {:else if kind=='tension'}
    <span class="dgauge"><i></i><i></i><i></i><i></i><i></i></span><span class="dart solo"><Art id="doom" /></span>{#each many(14) as i}<i class="dember" style:left="{i*7}%" style:--d="{i*-.31}s"></i>{/each}
  {:else if kind=='beyond'}
    <div class="dboard tilt">{#each many(21) as i}<i></i>{/each}</div><b class="stamp">RETIRED</b>
  {:else if kind=='table'}
    <div class="dboard">{#each many(21) as i}<i class={{gold:i==10}}></i>{/each}<span class="dhop"><Piece model="knight" color={BLUE} /></span></div>
    {#each [RED,BLUE,'#2f8a57','#b77905'] as c, i}<span class="dphone p{i}" style:--c={c} style:--d="{i*.5}s"><Piece model="pawn" color={c} /><i></i></span>{/each}
  {:else if kind=='phones'}
    <span class="dphone solo" style:--c={RED}><b>+50</b></span>
  {:else}
    <span class="dpage"></span><span class="dpage flip"></span><span class="dpiece bookpawn"><Piece big model="crown" color="#b77905" /></span>
  {/if}
</div>
