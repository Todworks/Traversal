<script lang="ts">
  import Art from './Art.svelte'
  let { id, name }: { id: string, name: string } = $props()
  const LINE: Record<string,string> = { neuro:'Your mind is mine', doom:'The end is near', mason:'Brick by brick', phantom:'Nothing can hold me', meteor:'Look up.', blackhole:'No escape', midas:'Everything turns to gold', rewind:'Not so fast…', titan:'THE GROUND TREMBLES', splitter:'Break in two' }
  const many = (n: number) => Array.from({length:n}, (_,i) => i)
  const jag = (i: number) => { const a = i/14*6.283; let d = 'M50 50'; for (let s=1;s<=6;s++) { const r = s*14, b = a+(s%2?.12:-.12); d += `L${50+Math.cos(b)*r} ${50+Math.sin(b)*r}` } return d }
</script>
<div class="cine {id}" role="status">
  {#if id=='neuro'}<svg class="full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">{#each many(14) as i}<path class="zap" d={jag(i)} pathLength="1" style:stroke={i%2 ? '#0a0010' : '#b44dff'} style:animation-delay="{i*.05}s"/>{/each}</svg>{#each many(4) as i}<i class="hypno" style:animation-delay="{i*.35}s"></i>{/each}
  {:else if id=='mason'}{#each many(40) as i}<i class="brick" style:left="{(i%8)*13-(Math.floor(i/8)%2)*6}%" style:bottom="{Math.floor(i/8)*7}%" style:animation-delay="{i*.035}s"></i>{/each}
  {:else if id=='phantom'}{#each many(7) as i}<span class="wisp" style:top="{i*14}%" style:animation-delay="{i*.18}s"><Art id="phantom"/></span>{/each}
  {:else if id=='meteor'}{#each many(5) as i}<i class="mrock" style:left="{10+i*19}%" style:animation-delay="{i==2?.5:i*.13}s" style:scale={i==2?2.6:1}></i>{/each}<i class="boom"></i>
  {:else if id=='blackhole'}<i class="vortex"></i>{#each many(40) as i}<i class="suck" style:--a="{i*53}deg" style:animation-delay="{(i%10)*.14}s"></i>{/each}
  {:else if id=='midas'}{#each many(45) as i}<i class="coin" style:left="{i*37%100}%" style:animation-delay="{(i%15)*.11}s"></i>{/each}
  {:else if id=='rewind'}<div class="vhs"></div><b class="osd">◀◀ REWIND</b>
  {:else if id=='doom'}<i class="pulse"></i>
    <svg class="full clock" viewBox="-50 -50 100 100"><circle r="44"/><circle r="38"/>{#each many(12) as i}<path d="M0-44V-36" transform="rotate({i*30})"/>{/each}<path class="hand-h" d="M0 0V-24"/><path class="hand-m" d="M0 0V-37"/></svg>
    <svg class="full cracks" viewBox="0 0 100 100" preserveAspectRatio="none">{#each many(9) as i}<path pathLength="1" d="M50 50l{Math.cos(i*.7)*18} {Math.sin(i*.7)*18}l{Math.cos(i*.7+.5)*14} {Math.sin(i*.7+.5)*14}l{Math.cos(i*.7-.2)*40} {Math.sin(i*.7-.2)*40}"/>{/each}</svg>
    {#each many(50) as i}<i class="ash" style:left="{i*41%100}%" style:animation-delay="{(i%17)*.19}s"></i>{/each}<i class="shock"></i>
    <div class="words">{#each ['FINAL','DESTINY'] as w,r}<div>{#each w.split('') as c,i}<span style:animation-delay="{.9+r*.8+i*.11}s">{c}</span>{/each}</div>{/each}</div>
    <p class="verdict">Two turns each. Then it all ends.</p>
  {:else if id=='titan'}<i class="pulse"></i><i class="tape top">▲ TITAN ▲ TITAN ▲ TITAN ▲</i><i class="tape low">▲ TITAN ▲ TITAN ▲ TITAN ▲</i>
  {:else if id=='splitter'}<svg class="full" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="split" pathLength="1" d="M58 0L44 22 56 36 40 55 54 68 43 100"/></svg>{/if}
  {#if id!='doom'}<div class="star"><Art {id}/></div>
  <h2>{name}</h2><p>{LINE[id]}</p>{/if}
</div>
