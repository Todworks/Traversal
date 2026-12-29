/** One controller behind every full game screen: pass-and-play and the multiplayer table. */
import { newState, isMove, type State, type Card, type Fx } from '../core/engine.ts'
import { createMatch, type Intent } from '../core/match.ts'
import type { Scene } from '../beyond/scene.ts'
import type { Model } from './cosmetics.ts'
import { createDirector } from './director.svelte.ts'
import { choices, type Choice } from './cards.ts'
import { prefs } from './prefs.svelte.ts'
import { music } from './fx.ts'

export type SeatLook = { model: Model, color: string, trail: string }
type Options = { saved?: State|null, table?: { seats: () => SeatLook[], beyond: () => boolean, changed: () => void, leave: () => void, fx?: (e: { t: Fx, text: string, n?: number, actor: number, card?: string }) => void } }

export function createPlay({ saved, table }: Options = {}) {
  const g = $state(saved ?? newState())
  const ui = $state({ view: null as Scene|null, sel: null as string|null, aim: null as number|null, inspect: null as string|null, panel: null as null|'menu'|'rules'|'log'|'wardrobe'|'notes'|'replay', reveal: false, mark: null as number|null, destiny: true })
  const seats = () => table ? table.seats() : prefs.look.seats
  const beyond = () => table ? table.beyond() : prefs.beyond
  const d = createDirector(g, () => ({ view: ui.view, beyond: beyond(), seats: seats() }))
  const match = createMatch(g, (t,text,n) => {
    d.emit(t,text,n)
    // Phones get the same moments, so they can celebrate too.
    if (!table?.fx || t=='step') return
    const card = t=='super' ? text : t=='card' && ['neuro','doom','mason','phantom'].includes(g.discard!) ? g.discard : undefined
    table.fx({ t, text, n, card, actor: g.cur })
  }), e = match.engine
  if (g.phase=='turn' && g.P[g.cur] && !g.P[g.cur].alive) e.ghost()

  /** The table has no handover screens: turns open by themselves. */
  function settle() { if (!table) return; for (let n=0; n<20 && g.phase=='pass'; n++) e.reveal(); table.changed() }
  const local = () => !table && g.phase=='turn'
  const current = $derived(local() ? match.view(g.cur) : null)
  const hand = $derived(current && !g.prompt ? choices(current) : [] as Choice[])
  const chosen = $derived(hand.find(c => c.key==ui.sel))
  const targets = $derived.by<number[]>(() => {
    const me = g.P[g.cur], id = chosen?.id
    return !me || !id ? [] : id=='step' || id=='phantom' || isMove(id as Card) ? e.targets(me, id as 'step') : id=='mason' ? e.holes() : []
  })

  function send(intent: Omit<Intent,'rev'>) {
    ui.sel = ui.aim = null
    const ok = match.apply(g.cur, { ...intent, rev: match.open().rev } as Intent)
    settle(); return ok
  }
  const select = (c: Choice) => { if (!c.why) ui.sel = ui.sel==c.key ? null : c.key }
  const playChosen = () => { if (chosen) send(chosen.intent) }
  /** First tap aims, second confirms. */
  function tap(i: number) {
    if (table || !g.prompt?.cells.includes(i)) return
    if (ui.aim!=i) { ui.aim = i; return }
    send({ type:'pick', cell:i } as Omit<Intent,'rev'>)
  }
  function drop(c: Choice, x: number, y: number) {
    const el = document.elementsFromPoint(x,y).find(n => n instanceof HTMLElement && n.dataset.i) as HTMLElement|undefined
    const spot = ui.view ? ui.view.pick(x,y) : el ? Number(el.dataset.i) : null
    if (spot==null || c.why) return
    ui.sel = c.key
    const legal = targets.includes(spot)
    if (!legal && targets.length) return
    playChosen()
    if (g.prompt?.cells.includes(spot)) { if (legal) send({ type:'pick', cell:spot } as Omit<Intent,'rev'>); else ui.aim = spot }
  }
  function start(names: string[], destiny = ui.destiny, map = g.map) {
    ui.sel = ui.aim = ui.panel = null; d.s.shown = {}; ui.destiny = destiny
    e.start(names, destiny, map); music(); d.flash('dealing',2400); settle()
  }
  /** Handover in pass-and-play. */
  function ready() {
    ui.sel = null; e.reveal()
    const me = g.P[g.cur]
    d.call('card', me.name+'’s turn')
    if (me.alive && me.special && !me.seen) ui.reveal = true
  }
  /** Dev mode: run a preview or a shortcut without going through the rules of a turn. */
  function preview(what: string) {
    if (what=='wheel') d.spin('Dev', Math.random()*4|0)
    else if (what=='die') d.roll(1+(Math.random()*6|0))
    else if (what.startsWith('tension')) d.s.forced = +what.slice(-1) || null
    else if (what=='replay') demo()
    else d.show(what)
  }
  function demo() {
    if (g.P.length<2) return
    if (!g.reel?.length) {
      const at = { round: g.round, left: 0, top: 0, tiles: g.T.slice(0,49).map(t => ({...t})), from: 0, to: 48 }
      g.reel = [ {...at, kind:'gold', text:g.P[0].name+' grabbed 150', worth:150, value:150, who:0}, {...at, kind:'super', text:g.P[1].name+' unleashed Meteor', worth:60, value:0, who:1, card:'meteor'}, {...at, kind:'revenge', text:g.P[0].name+' took revenge on '+g.P[1].name, worth:190, value:0, who:0, victim:1} ]
    }
    ui.panel = 'replay'
  }
  const dev = Object.fromEntries(Object.entries(e.dev).map(([k,f]) => [k, (...a: unknown[]) => { (f as (...x: unknown[]) => void)(...a); settle() }])) as typeof e.dev

  return { g, ui, d, e, dev, table, seats, beyond, send, select, playChosen, tap, drop, start, ready, preview, settle, apply: match.apply, owners: match.owners, open: match.open, view: match.view,
    get me() { return g.P[g.cur] }, get myTurn() { return local() && !g.prompt }, get hand() { return hand }, get chosen() { return chosen }, get targets() { return targets }, get current() { return current } }
}
export type Play = ReturnType<typeof createPlay>
