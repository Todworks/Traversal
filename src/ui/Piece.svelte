<script lang="ts">
  import { MODELS, HATS, FACES, PATTERNS, type Model } from '../game/cosmetics.ts'
  let { model, color, hat = 'none', face = 'none', pattern = 'solid', big = false }: { model: Model, color: string, hat?: string, face?: string, pattern?: string, big?: boolean } = $props()
  const uid = $props.id()
</script>
<svg class={{ 'seat-pawn': big }} viewBox="0 0 24 30" style:overflow="visible" style:fill={color} aria-hidden="true">
  <path d={MODELS[model]} />
  {#if PATTERNS[pattern]}<clipPath id={uid}><path d={MODELS[model]} /></clipPath><path d={PATTERNS[pattern]} clip-path="url(#{uid})" style="fill:none;stroke:#fff8;stroke-width:{pattern=='split' ? 12 : 3};stroke-linecap:round" />{/if}
  {#if FACES[face]}<path d={FACES[face]} style="fill:none;stroke:#fff;stroke-width:1.3;stroke-linecap:round;filter:drop-shadow(0 0 1px #000)" />{/if}
  {#if HATS[hat]?.[0]}<path d={HATS[hat][0]} style="fill:{HATS[hat][1]};stroke:#2a1b12;stroke-width:.8" />{/if}
</svg>
