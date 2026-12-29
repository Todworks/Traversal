/** Choices as messages: used by pass-and-play, the table and phones alike. */
import { createEngine, type State, type Card, type Special, type Super } from './engine.ts'

export type Intent = { rev: number } & ({ type: 'step'|'special'|'super'|'cancel'|'giveUp' } | { type: 'play', n: number } | { type: 'pick', cell: number } | { type: 'option', index: number })
export type Public = ReturnType<Match['open']>
export type View = ReturnType<Match['view']>
export type Match = ReturnType<typeof createMatch>

/** A match: the rules plus one validated way to act. Every mode plays through this. */
export function createMatch(g: State, emit?: Parameters<typeof createEngine>[1]) {
  const e = createEngine(g, emit)
  const trapOwner = new Map<number, number>()
  let rev = 0

  function run(i: Intent): boolean {
    const q = g.prompt, me = g.P[g.cur]
    if (q) {
      if (q.busy) return false
      if (i.type=='pick') { if (!q.pick || !q.cells.includes(i.cell)) return false; q.pick(i.cell); return true }
      if (i.type=='option') { const o = q.options?.[i.index]; if (!o) return false; o.run(); return true }
      if (i.type=='cancel') { (q.done ?? e.cancel)(); return true }
      return false
    }
    if (i.type=='step') { e.step(); return true }
    if (i.type=='play') { const c = me.hand[i.n]; if (!c || e.why(c)) return false; e.play(i.n); return true }
    if (i.type=='special') { if (!me.special || e.why(me.special)) return false; e.special(); return true }
    if (i.type=='super') { if (!me.super || e.why(me.super)) return false; e.useSuper(); return true }
    if (i.type=='giveUp') { if (e.canMove(me) || e.rescue(me)) return false; e.giveUp(); return true }
    return false
  }

  /** Apply a request from a seat. Out-of-turn, stale or illegal requests are refused. */
  function apply(seat: number, intent: Intent): boolean {
    if (g.phase!='turn' || seat!==g.cur || intent?.rev!==rev+g.log.length) return false
    const before = new Set(g.traps)
    if (!run(intent)) return false
    for (const t of g.traps) if (!before.has(t)) trapOwner.set(t, seat)
    rev++
    return true
  }

  /** What everyone may see: this is all the table screen ever gets. */
  function open() {
    return {
      rev: rev+g.log.length, phase: g.phase, turn: g.cur, round: g.round, doom: g.doom, homes: [...g.homes],
      tiles: g.T.map(t => ({ ...t })), crates: [...g.crates],
      cells: g.prompt && !g.prompt.busy ? [...g.prompt.cells] : [],
      players: g.P.map(p => ({ id: p.id, name: p.name, pos: p.pos, score: p.score, total: p.total, alive: p.alive, cards: p.hand.length })),
      log: g.log.slice(-6),
    }
  }

  /** What one seat is allowed to know. Rivals appear only as counts. */
  function view(seat: number) {
    const you = g.P[seat], mine = g.phase=='turn' && g.cur==seat, q = mine ? g.prompt : null
    const blocked = (k: Card|Special|Super) => mine && !g.prompt ? e.why(k) : 'Not your turn'
    return {
      ...open(), seat,
      traps: g.traps.filter(t => trapOwner.get(t)==seat),
      you: { alive: you.alive, meter: you.meter, charges: you.charges,
        hand: you.hand.map(k => ({ k, why: blocked(k) })),
        special: you.special ? { k: you.special, why: blocked(you.special) } : null,
        super: you.super ? { k: you.super, why: blocked(you.super) } : null,
        stuck: mine && !g.prompt && !e.canMove(you) && !e.rescue(you) },
      prompt: q ? { text: q.text, cells: q.busy ? [] : [...q.cells], options: (q.options ?? []).map(o => o.label), cancel: q.busy ? '' : q.ghost ? 'Skip' : q.done ? 'Done' : 'Cancel' } : null,
    }
  }
  return { owners: trapOwner, g, engine: e, apply, view, open }
}
