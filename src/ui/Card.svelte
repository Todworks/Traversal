<script lang="ts">
  import Art, { ART } from './Art.svelte'
  import Icon from './Icon.svelte'
  import { penalty, isMove, type Card } from '../core/engine.ts'
  import { cardName, cardText, tier, type CardId } from '../game/cards.ts'
  import { hold, drag } from '../game/actions.ts'
  let { id, picked = false, why = '', tilt = 0, onclick, ondrop, onhold }: { id: CardId, picked?: boolean, why?: string, tilt?: number, onclick?: () => void, ondrop?: (x: number, y: number) => void, onhold?: () => void } = $props()
  const dragging = (node: HTMLElement) => ondrop ? drag(node, ondrop) : undefined
</script>
<button class={['card', id, tier(id), {picked, off:why, sp:id in ART, power:!isMove(id as Card) && id!='step'}]} style:--tilt="{tilt}deg" aria-disabled={!!why} aria-pressed={picked} {onclick} use:dragging use:hold={() => onhold?.()}>
  <b>{cardName(id)}</b>{#if tier(id)}<em>{tier(id)} −{penalty(id as Card)}</em>{/if}<span class="art">{#if id in ART}<Art {id} />{:else}<Icon n={id} />{/if}</span><small>{why || cardText(id)}</small>
</button>
