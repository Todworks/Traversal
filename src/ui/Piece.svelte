<script lang="ts">
  import { MODELS, type Model } from '../game/cosmetics.ts'
  let { model, color, big = false }: { model: Model, color: string, big?: boolean } = $props()
</script>
<svg class={{ 'seat-pawn': big }} viewBox="0 0 24 30" style:fill={color} aria-hidden="true"><path d={MODELS[model]} /></svg>
