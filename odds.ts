import { createEngine, newState, RARITY, TIERS, type Card } from './src/engine.ts'
const g = newState(), e = createEngine(g); e.start(['a','b'])
const total = Object.values(RARITY).reduce((a,t) => a+TIERS[t],0)
for (const k of ['cross','dash','leap','glide','sprint','stride','hop'] as const) {
  let n = 0, c = 0
  for (let i=0;i<121;i++) if (!['rock','home'].includes(g.T[i].k)) { g.P[0].pos = i; n += new Set(e.targets(g.P[0],k)).size; c++ }
  console.log(k,(n/c).toFixed(1))
}
for (const t of Object.keys(TIERS) as (keyof typeof TIERS)[]) console.log(t,(100*TIERS[t]/total).toFixed(1)+'% per card', Object.values(RARITY).filter(x => x==t).length,'cards')
console.log('average penalty per card',(Object.values(RARITY).length*24/total).toFixed(2))
