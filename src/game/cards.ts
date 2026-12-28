/** What can be played, derived once from a match view and shown by every hand UI. */
import { CARDS, RARITY, isMove, type Card, type Special, type Super } from '../core/engine.ts'
import type { View, Intent } from '../core/match.ts'
export type CardId = Card|Special|Super|'step'
export type Choice = { key: string, id: CardId, why: string, intent: Omit<Extract<Intent,{type:'play'}>,'rev'> | { type: 'step'|'special'|'super' } }
export const cardName = (id: CardId) => id=='step' ? 'Free step' : CARDS[id][0]
export const cardText = (id: CardId) => id=='step' ? 'Move 1 straight' : CARDS[id][2]
export const tier = (id: CardId) => id in RARITY ? RARITY[id as Card] : ''
const ORDER = ['common','uncommon','rare','epic']
export function choices(v: View): Choice[] {
  const seen: Record<string,number> = {}
  const hand = v.you.hand.map((c,n) => ({ key: c.k+(seen[c.k] = (seen[c.k] ?? 0)+1)+v.seat, id: c.k as CardId, why: c.why, intent: { type:'play' as const, n } }))
  hand.sort((a,b) => Number(!isMove(a.id as Card))-Number(!isMove(b.id as Card)) || ORDER.indexOf(tier(a.id))-ORDER.indexOf(tier(b.id)))
  return [{ key:'step', id:'step', why:'', intent:{ type:'step' } }, ...hand,
    ...(v.you.super ? [{ key:'super', id: v.you.super.k as CardId, why: v.you.super.why, intent:{ type:'super' as const } }] : []),
    ...(v.you.special ? [{ key:'special', id: v.you.special.k as CardId, why: v.you.special.why, intent:{ type:'special' as const } }] : [])]
}
export const TILES = [['pt','Gold','scores once'],['ret','Home','sends you back'],['pad','Pad','launches 3'],['swp','Swirl','random swap'],['rock','Rock','jump over only'],['hole','Hole','collapsed']]
export const TILE_INFO: Record<string,string> = {'':'Plain floor: cracks, then collapses.',pt:'Gold: scores once.',ret:'Sends you home.',pad:'Launches you 3 tiles.',swp:'Swaps you with a random rival.',rock:'Rock: jump over only.',home:'A starting corner.'}
