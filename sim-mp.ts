import { newState } from './src/core/engine.ts'
import { createMatch, type Intent } from './src/core/match.ts'
let done = 0, refused = 0
const any = <T>(a: T[]) => a[Math.random()*a.length|0]
for (let n=0;n<600;n++) {
  const s = createMatch(newState())
  const settle = () => { for (let k=0;k<20 && s.g.phase=='pass';k++) s.engine.reveal() }
  s.engine.start(['a','b','c','d'].slice(0,2+n%3), true, (['classic','frost','ember','random'] as const)[n%4]); settle()
  for (let k=0;k<4000 && s.g.phase!='over';k++) {
    const seat = s.g.cur, v = s.view(seat), rev = v.rev
    if (s.apply((seat+1)%s.g.P.length, { type:'step', rev }) || s.apply(seat, { type:'step', rev: rev-1 })) throw new Error('accepted an illegal request')
    for (let other=0;other<s.g.P.length;other++) { const o = s.view(other); if (o.players.some(p => 'hand' in p) || (other!=seat && o.prompt)) throw new Error('private data leaked') }
    let i: Intent
    if (v.prompt) { const c: Intent[] = [...v.prompt.cells.map(cell => ({ type:'pick' as const, cell, rev })), ...v.prompt.options.map((_,index) => ({ type:'option' as const, index, rev }))]; i = c.length ? any(c) : { type:'cancel', rev } }
    else if (v.you.stuck) i = { type:'giveUp', rev }
    else i = any<Intent>([{ type:'step', rev }, { type:'special', rev }, { type:'super', rev }, ...v.you.hand.map((_,n) => ({ type:'play' as const, n, rev }))])
    if (!s.apply(seat,i)) refused++; settle()
  }
  if (s.g.phase=='over') done++
}
console.log('multiplayer:',done,'/ 600 games finished')
if (done<600) process.exit(1)
