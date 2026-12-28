import type { Tile } from './engine.ts'
export const N = 15, C = N*N
type Kind = Tile['k']
/** One entry per group of four: each is rotated to all sides, so every corner is treated the same. */
type Spec = [row: number, col: number, kind: Kind, value?: number]
export type MapId = 'classic'|'frost'|'ember'|'random'
export const MAPS: Record<MapId, string> = { classic:'Old Oak', frost:'Frozen Lake', ember:'Ember Forge', random:'Wild (random)' }
export const CORNERS = [0,224,14,210]
const LAYOUTS: Record<Exclude<MapId,'random'>, Spec[]> = {
  classic: [[2,2,'rock'],[4,5,'rock'],[0,4,'pt',10],[1,3,'pt',20],[3,3,'pt',20],[2,4,'pt',30],[3,5,'pt',50],[4,2,'ret'],[3,1,'pad',1],[0,5,'swp']],
  frost: [[1,1,'rock'],[5,2,'rock'],[2,4,'pad',2],[4,1,'pad',1],[0,5,'pt',10],[1,3,'pt',20],[2,2,'pt',30],[4,4,'pt',50],[3,5,'ret'],[3,0,'swp']],
  ember: [[3,3,'rock'],[4,4,'rock'],[0,5,'rock'],[2,5,'rock'],[1,4,'ret'],[3,1,'ret'],[0,3,'pt',10],[1,2,'pt',20],[2,2,'pt',30],[4,5,'pt',50],[5,1,'swp'],[4,2,'pad',1]],
}
/** Outer band shared by the hand-made maps. */
const RIM: Spec[] = [[0,4,'pt',10],[1,7,'swp'],[1,2,'rock'],[3,1,'pt',20],[0,6,'pad',2],[6,1,'ret']]
function build(specs: Spec[]): Tile[] {
  const T: Tile[] = Array.from({length:C}, () => ({k:'',v:0,x:0}))
  for (let [r,c,k,x=0] of [...specs.map(([r,c,k,v]) => [r+2,c+2,k,v] as Spec), ...RIM]) for (let q=0;q<4;q++) { T[r*N+c] = {k,v:0,x:k=='pad'?(x+q)%4:x}; [r,c] = [c,N-1-r] }
  T[112] = {k:'pt',v:0,x:100}
  CORNERS.forEach(h => T[h] = {k:'home',v:0,x:0})
  return T
}
/** Every open tile must be walkable from a corner. */
export const HOMES3 = [0,14,217]
export function connected(T: Tile[], diagonal = false, start = 0): boolean {
  const blocked = (i: number) => T[i].k=='rock' || (T[i].k=='home' && i!=start)
  const seen = new Set([start]), queue = [start]
  for (const i of queue) for (const j of [i-N, i+N, i%N ? i-1 : -1, i%N<N-1 ? i+1 : -1, ...(diagonal ? [i%N ? i-N-1 : -1, i%N ? i+N-1 : -1, i%N<N-1 ? i-N+1 : -1, i%N<N-1 ? i+N+1 : -1] : [])])
    if (j>=0 && j<C && !seen.has(j) && !blocked(j)) { seen.add(j); queue.push(j) }
  return T.every((_,i) => blocked(i) || seen.has(i))
}
function wild(): Spec[] {
  const spots: [number,number][] = []
  for (let r=0;r<7;r++) for (let c=0;c<=7;c++) if (r>1 || c>1) spots.push([r,c])
  for (let i=spots.length-1;i>0;i--) { const j = Math.random()*(i+1)|0; [spots[i],spots[j]] = [spots[j],spots[i]] }
  const kinds: [Kind,number?][] = [['rock'],['rock'],['pt',10],['pt',20],['pt',20],['pt',30],['pt',50],['ret'],['pad',Math.random()*4|0],['swp'],['rock'],['rock'],['pt',10],['pt',20],['pt',30],['ret'],['pad',Math.random()*4|0]]
  return kinds.map(([k,x],i) => [...spots[i],k,x])
}
/** Walking distance from one home to every tile it can reach. */
function walk(T: Tile[], from: number) {
  const d = new Map([[from,0]])
  for (const [i,n] of d) for (const j of [i-N, i+N, i%N ? i-1 : -1, i%N<N-1 ? i+1 : -1])
    if (j>=0 && j<C && !d.has(j) && T[j].k!='rock' && T[j].k!='home') d.set(j,n+1)
  return d
}
/** How much nearby gold outweighs nearby hazards, per home. A smaller gap is a fairer board. */
export function unfairness(T: Tile[]) {
  const scores = HOMES3.map(h => [...walk(T,h)].reduce((a,[i,n]) => a + (T[i].k=='pt' ? T[i].x : ['ret','swp','pad'].includes(T[i].k) ? -15 : 0)/(n+2), 0))
  return Math.max(...scores)-Math.min(...scores)
}
/** Three players: left and right mirror each other, and the best of many tries evens out the third. */
function trio(): Tile[] {
  const T: Tile[] = Array.from({length:C}, () => ({k:'',v:0,x:0}))
  HOMES3.forEach(h => T[h] = {k:'home',v:0,x:0})
  T[67] = {k:'pt',v:0,x:100}
  const near = (i: number) => HOMES3.some(h => Math.abs((h/N|0)-(i/N|0))+Math.abs(h%N-i%N)<3)
  const spots = [...T.keys()].filter(i => i%N<7 && !near(i)).sort(() => Math.random()-.5)
  const kinds: [Kind,number][] = [['rock',0],['rock',0],['rock',0],['rock',0],['pt',10],['pt',20],['pt',20],['pt',30],['pt',50],['ret',0],['pad',Math.random()*4|0],['swp',0],['rock',0],['rock',0],['pt',10],['pt',20],['pt',30],['ret',0],['pad',Math.random()*4|0]]
  kinds.forEach(([k,x],n) => { const i = spots[n]; T[i] = {k,v:0,x}; T[i+N-1-2*(i%N)] = {k,v:0,x:k=='pad' && x%2 ? 4-x : x} })
  return T
}
function fairTrio() {
  let best: Tile[]|undefined, gap = Infinity
  for (let n=0;n<600 || !best;n++) { const T = trio(), g = unfairness(T); if (g<gap && HOMES3.every(h => connected(T,false,h))) { best = T; gap = g } }
  return best
}
export function makeBoard(id: MapId = 'classic', players = 4): Tile[] {
  if (id=='random' && players==3) return fairTrio()
  if (id!='random') return build(LAYOUTS[id])
  let T = build(wild())
  while (!connected(T)) T = build(wild())
  return T
}
