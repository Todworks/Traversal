import { unfairness } from './src/core/maps.ts'
import { makeBoard, connected, MAPS, type MapId } from './src/core/maps.ts'
for (const id of Object.keys(MAPS) as MapId[]) for (let i=0;i<50;i++) if (!connected(makeBoard(id), id!='random')) throw new Error('unreachable tiles: '+id)
import { createEngine, newState } from './src/core/engine.ts'
let done = 0
for (let n=0;n<600;n++) {
  const g = newState(), e = createEngine(g); e.start(['a','b','c','d'].slice(0,2+n%3), true, (['classic','frost','ember','random'] as const)[n%4])
  for (let s=0;s<3000 && g.phase!='over';s++) {
    const any = <T>(a: T[]) => a[Math.random()*a.length|0]
    if (g.phase=='pass') e.reveal()
    else if (g.prompt) { const q = g.prompt; if (q.cells.length) q.pick!(any(q.cells)); else if (q.options?.length) any(q.options).run(); else (q.done ?? e.cancel)() }
    else { const p = g.P[g.cur]; if (!e.canMove(p) && !e.rescue(p)) e.giveUp(); else any([e.useSuper, e.step, e.special.bind(null), ...p.hand.map((_,i) => () => e.play(i))].filter((_,i) => i!=2 || p.special))() }
  }
  if (g.phase=='over') done++
}
console.log(done,'/ 600 games finished')
console.log('3-player gap, worst of 20:',Math.max(...Array.from({length:20},() => unfairness(makeBoard('random',3)))).toFixed(1))
