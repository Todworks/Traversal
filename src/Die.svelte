<script lang="ts">
  let { n }: { n: number } = $props()
  const PIPS = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
  const SHOW = ['','rotateY(-90deg)','rotateX(-90deg)','rotateX(90deg)','rotateY(90deg)','rotateY(180deg)']
</script>
<div class="die3" role="status" aria-label="Rolled {n}"><div class="cube" style:--end={SHOW[n-1] || 'rotateY(0deg)'}>
  {#each PIPS as face,f}<div class="face f{f}">{#each Array(9) as _,i}<i class={{pip:face.includes(i)}}></i>{/each}</div>{/each}
</div></div>
