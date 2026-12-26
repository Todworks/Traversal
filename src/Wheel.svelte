<script lang="ts">
  let { n, name }: { n: number, name: string } = $props()
  const PRIZE = ['+10','+20','+40','Epic card']
</script>
<div class="curtain stage wheelstage" role="status"><div class="rays"></div><h2>{name}’s jackpot wheel!</h2>
  <div class="pointer">▼</div>
  <div class="wheel" style:--end="{1800-n*90-45}deg">{#each PRIZE as p,i}<b style:rotate="{i*90+45}deg">{p}</b>{/each}</div>
  <h2 class="prize">{PRIZE[n]}!</h2></div>
