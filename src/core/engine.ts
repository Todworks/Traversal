import { makeBoard, HOMES3, N, C, type MapId } from './maps.ts'
// Headless rules: no DOM, no Svelte.
export type Move = 'cross'|'dash'|'hop'|'leap'|'glide'|'sprint'|'stride'|'warp'
export type Special = 'neuro'|'doom'|'mason'|'phantom'
export type Card = Move|'swap'|'draw'|'steal'|'trade'|'quake'|'patch'|'recall'|'jackpot'|'encore'|'freeze'
export type Tile = { k: ''|'pt'|'rock'|'ret'|'pad'|'swp'|'home', v: number, x: number, got?: boolean }
export type Player = { id: number, name: string, pos: number, score: number, total: number, alive: boolean, counted: boolean, hand: Card[], frozen?: boolean, stomps: number, streak: number, gold?: boolean, charges: number, meter: number, super?: Super, titan: number, midas: number, nemesis?: number, revived?: boolean, trail: number, played: number, special: Special|null, left?: number, seen?: boolean }
export type Prompt = { text: string, cells: number[], busy?: boolean, ghost?: boolean, options?: { label: string, run: () => void }[], pick?: (i: number) => void, done?: () => void }
export type Super = 'meteor'|'blackhole'|'midas'|'rewind'|'titan'|'splitter'
export const SUPERS: Super[] = ['meteor','blackhole','midas','rewind','titan','splitter']
/** Everything needed to re-stage a highlight: a 7×7 window of the board and who did what. */
export type Moment = { kind: 'stomp'|'revenge'|'gold'|'super', text: string, worth: number, value: number, round: number, who: number, victim?: number, card?: Super, from: number, to: number, left: number, top: number, tiles: Tile[] }
export type State = { phase: 'setup'|'pass'|'turn'|'over', T: Tile[], P: Player[], cur: number, round: number, prompt: Prompt|null, log: string[], usedPower: boolean, doom: number|null, discard?: Card|Special|Super, recap: string[], mark: number, free?: boolean, via?: string, ring: number, crates: number[], traps: number[], off?: { sudden?: boolean, crates?: boolean }, snaps: { pos: number[], T: Tile[], crates: number[], traps: number[] }[], reel?: Moment[], v: number, homes: number[], extra?: boolean, trophies: [string,string][], map?: MapId }

export const CARDS: Record<Card|Special|Super, [string, string, string]> = {cross:['Cross','✕','Move 1 diagonally'],dash:['Dash','»','Move exactly 2 straight'],hop:['Hop','♞','Jump in an L shape'],leap:['Leap','⚄','Pick a direction, roll, jump'],
swap:['Swap','⇄','Trade places with a rival'],draw:['Draw','+','Draw 2 extra cards'],steal:['Steal','✋','Take a random rival card'],trade:['Card swap','♻','Take one, give one'],
glide:['Glide','','Move exactly 2 diagonally'],sprint:['Sprint','','Move exactly 3 straight'],stride:['Stride','','Move 1 in any direction'],warp:['Warp','','Teleport somewhere random'],
quake:['Quake','','Crack the tiles around a rival'],patch:['Patch','','Repair 1 hole'],recall:['Recall','','Send a rival home'],jackpot:['Jackpot','','Gain 15 points'],encore:['Encore','','Move twice this turn'],freeze:['Freeze','','Rival’s next turn: no power cards'],
meteor:['Meteor','','Destroy a 3×3 area'],blackhole:['Black Hole','','Drag rivals 2 tiles to a spot'],midas:['Midas Touch','','2 turns: fresh tiles pay 10'],rewind:['Time Rewind','','Undo a round of movement and damage'],titan:['Titan','','2 turns: move any way, crush neighbours'],splitter:['Earthsplitter','','Split a row or column open'],
neuro:['Neuroforce','🧠','Move a rival using your movement card'],doom:['Final Destiny','⌛','Round 6+: 2 turns each, no bonus'],mason:['Mason','🧱','Repair up to 3 holes'],phantom:['Phantom','👻','Move up to 3 in any line, over anything']}
export const HOME = [0,224,14,210]
export const DIRS = ['North','East','South','West']
type V = [number, number]
const D: V[] = [[-1,0],[0,1],[1,0],[0,-1]], DI: V[] = [[-1,-1],[-1,1],[1,1],[1,-1]]
const KN: V[] = [[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[1,-2],[-1,2],[1,2]]
const MOVES: Card[] = ['cross','dash','hop','leap','glide','sprint','stride','warp']
/** Draw weight per tier. A leftover card costs 24 / weight, so weight x penalty is the same for every card. */
export const TIERS = { common:12, uncommon:8, rare:4, epic:2 }
export type Tier = keyof typeof TIERS
export const RARITY: Record<Card, Tier> = {cross:'common',dash:'common',leap:'common',warp:'common',draw:'common',
  glide:'uncommon',sprint:'uncommon',patch:'uncommon',quake:'uncommon',
  stride:'rare',steal:'rare',trade:'rare',freeze:'rare',jackpot:'rare',
  hop:'epic',swap:'epic',recall:'epic',encore:'epic'}
export const penalty = (c: Card) => 24/TIERS[RARITY[c]]
export const held = (p: { hand: Card[] }) => p.hand.reduce((a,c) => a+penalty(c),0)
const DECK: Card[] = (Object.keys(RARITY) as Card[]).flatMap(c => Array<Card>(TIERS[RARITY[c]]).fill(c))
export const isMove = (c: Card): c is Move => MOVES.includes(c)
const rnd = (n: number) => Math.random()*n|0
const draw = () => DECK[rnd(DECK.length)]

export const newState = (): State => ({phase:'setup',T:makeBoard(),P:[],cur:0,round:0,prompt:null,log:[],usedPower:false,doom:null,recap:[],mark:0,v:5,ring:0,crates:[],traps:[],snaps:[],homes:HOME,trophies:[]})

export type Fx = 'roll'|'stomp'|'points'|'launch'|'swap'|'blocked'|'home'|'step'|'card'|'wheel'|'crate'|'sudden'|'combo'|'trap'|'revenge'|'super'|'haunt'|'revive'
export function createEngine(g: State, emit: (t: Fx, text: string, n?: number) => void = () => {}, later: (f: () => void) => void = f => f()) {
  const say = (t: Fx, text: string) => { g.log.push(text); emit(t,text) }
  const me = () => g.P[g.cur]
  const at = (i: number) => g.P.find(p => p.alive && p.pos==i)
  const hole = (i: number) => g.T[i].v>1 && !at(i)
  const open = (p: Player, i: number) => g.T[i].k!='rock' && !hole(i) && !(g.T[i].k=='home' && g.homes[p.id]!=i)
  const rivals = (p: Player) => g.P.filter(q => q.alive && q.id!=p.id)
  const fresh = (i: number) => g.T[i].k=='' || g.T[i].k=='pt'
  const where = (test: (i: number) => boolean) => g.T.map((_,i) => i).filter(test)

  function off(p: Player, dr: number, dc: number) {
    const r = (p.pos/N|0)+dr, c = p.pos%N+dc
    return r>=0 && r<N && c>=0 && c<N && open(p,r*N+c) ? r*N+c : null
  }
  function targets(p: Player, k: Move|'step'|'phantom') {
    let o: (number|null)[] = []
    const line = (dirs: V[], max: number) => dirs.flatMap(d => Array.from({length:max}, (_,n) => off(p,d[0]*(n+1),d[1]*(n+1))))
    if (k=='step') o = line(p.titan?[...D,...DI]:D,1)
    if (k=='stride') o = line([...D,...DI],1)
    if (k=='glide') o = DI.map(d => off(p,d[0]*2,d[1]*2))
    if (k=='sprint') o = D.map(d => off(p,d[0]*3,d[1]*3))
    if (k=='warp') o = where(i => open(p,i) && !at(i))
    if (k=='cross') o = line(DI,1)
    if (k=='dash') o = D.map(d => off(p,d[0]*2,d[1]*2))
    if (k=='hop') o = KN.map(d => off(p,...d))
    if (k=='leap') o = line(D,6)
    if (k=='phantom') o = line([...D,...DI],3)
    return o.filter((i): i is number => i!=null)
  }
  function kill(p: Player, why: string) { p.alive = false; g.log.push(p.name+why) }
  const pickEpic = () => { const c = (Object.keys(RARITY) as Card[]).filter(k => RARITY[k]=='epic'); return c[rnd(c.length)] }
  /** Bonus wheel for a stomp. Nothing is taken from the victim. */
  function spin(p: Player) {
    const n = rnd(4)
    if (n<3) p.score += [10,20,40][n]; else p.hand.push(pickEpic())
    emit('wheel',p.name,n)
  }
  /** Where a launch pad at i would send p, for previews. */
  function launch(p: Player, i: number) {
    const t = g.T[i]; if (t.k!='pad') return null
    const r = (i/N|0)+D[t.x][0]*3, c = i%N+D[t.x][1]*3
    return r>=0 && r<N && c>=0 && c<N && open(p,r*N+c) ? r*N+c : null
  }
  /** Round events: a crate every 3rd round; from round 10 an outer ring falls every 2nd round. */
  function events() {
    if (g.round%3==0 && !g.off?.crates) { const c = where(i => g.T[i].k=='' && !hole(i) && !at(i) && !g.crates.includes(i)); if (c.length) { g.crates.push(c[rnd(c.length)]); say('crate','A mystery crate dropped!') } }
    g.snaps = [...g.snaps.slice(-1), { pos: g.P.map(p => p.pos), T: g.T.map(t => ({...t})), crates: [...g.crates], traps: [...g.traps] }]
    if (g.off?.sudden) return
    if (g.round==11) say('sudden','Sudden death next round!')
    if (g.round>=12 && g.round%2==0 && g.ring<5) {
      const edge = where(i => Math.min(i/N|0, i%N, N-1-(i/N|0), N-1-i%N)==g.ring && g.T[i].k!='rock')
      for (const i of edge) g.T[i] = {k:'',v:2,x:0}
      g.crates = g.crates.filter(i => !edge.includes(i)); g.traps = g.traps.filter(i => !edge.includes(i))
      g.ring++; say('sudden','The edge is collapsing!')
    }
  }
  /** Fill the Super meter. Whoever is in last place fills it twice as fast. */
  function charge(p: Player, amount: number) {
    if (p.super) return
    p.meter += amount * (g.P.every(q => q.score>=p.score) && g.P.some(q => q.score>p.score) ? 2 : 1)
    if (p.meter>=10) { p.meter = 0; p.super = SUPERS[rnd(SUPERS.length)]; say('revive',p.name+' earned a SUPERCARD!') }
  }
  let trail = { from: 0, to: 0 }
  /** Keep the three biggest moments of the match, one per kind of story where possible. */
  function record(kind: Moment['kind'], text: string, worth: number, who: Player, extra: { victim?: number, value?: number, card?: Super } = {}) {
    const clamp = (n: number) => Math.max(0,Math.min(N-7,n-3))
    const top = clamp(trail.to/N|0), left = clamp(trail.to%N)
    const tiles = Array.from({length:49}, (_,i) => ({ ...g.T[(top+(i/7|0))*N+left+i%7] }))
    const all = [...(g.reel ?? []), { kind, text, worth, value: 0, round: g.round, who: who.id, ...trail, top, left, tiles, ...extra }].sort((a,b) => b.worth-a.worth)
    g.reel = all.filter((m,i) => all.findIndex(o => o.kind==m.kind)==i).concat(all.filter((m,i) => all.findIndex(o => o.kind==m.kind)!=i)).slice(0,3)
  }
  const ruin = (i: number) => { if (g.T[i].k!='rock' && g.T[i].k!='home') g.T[i] = {k:'',v:2,x:0}; g.crates = g.crates.filter(x => x!=i); g.traps = g.traps.filter(x => x!=i) }
  const all = () => where(() => true)
  function useSuper() {
    const p = me(), k = p.super
    if (!k || why(k)) return
    const use = () => { p.super = undefined; g.usedPower = true; p.played++; g.discard = k; emit('super',k); g.log.push(p.name+' unleashed '+CARDS[k][0]+'!'); trail = {from:p.pos,to:p.pos}; record('super', p.name+' unleashed '+CARDS[k][0], 60, p, {card:k}) }
    const aim = (text: string, fn: (i: number) => void) => { g.prompt = { text, cells: all(), pick: fn } }
    if (k=='midas') { use(); p.midas = 2; return after() }
    if (k=='titan') { use(); p.titan = 2; return after() }
    if (k=='rewind') { use(); const s = g.snaps[0]; if (s) { g.T = s.T.map(t => ({...t})); g.crates = [...s.crates]; g.traps = [...s.traps]; g.P.forEach(q => { if (q.alive) { q.pos = s.pos[q.id]; emit('step',String(q.id),q.pos) } }) } return after() }
    if (k=='meteor') return aim('Tap where the meteor strikes.', i => { use()
      const hit = all().filter(j => Math.abs((j/N|0)-(i/N|0))<2 && Math.abs(j%N-i%N)<2), caught = g.P.filter(q => q.alive && hit.includes(q.pos))
      hit.forEach(ruin); caught.forEach(q => land(q,homeOf(q),1)); after() })
    if (k=='blackhole') return aim('Tap where the black hole opens.', i => { use()
      for (const q of rivals(p)) { let moved = false
        for (let n=0;n<2;n++) { const dr = Math.sign((i/N|0)-(q.pos/N|0)), dc = Math.sign(i%N-q.pos%N), j = off(q,dr,dc); if ((!dr && !dc) || j==null || at(j)) break; q.pos = j; moved = true }
        if (moved) land(q,q.pos,1) }
      after() })
    return aim('Tap a tile on the line to split.', i => { g.prompt = { text:'Split which way?', cells:[], options:['Row','Column'].map((label,d) => ({ label, run: () => { use()
      for (let n=0;n<N;n++) ruin(d ? n*N+i%N : (i/N|0)*N+n); after() } })) } })
  }
  function revive() {
    const p = me(); p.charges -= 4; p.revived = true; p.alive = true; if (g.doom!=null) p.left = 2
    if (!p.hand.length) p.hand.push(draw(),draw())
    say('revive',p.name+' rose from the dead!'); land(p,homeOf(p)); next()
  }
  /** Everything a stomp earns. */
  function credit(p: Player, v: Player) {
    p.stomps++; spin(p); charge(p,4); record('stomp', p.name+' stomped '+v.name, 50, p, {victim:v.id})
    if (p.nemesis==v.id) { p.score += 25; p.nemesis = undefined; say('revenge',`REVENGE! ${p.name} +25`); record('revenge', p.name+' took revenge on '+v.name, 90, p, {victim:v.id}) }
    v.nemesis = p.id
  }
  /** A collapsed corner sends you to the nearest tile still standing. */
  function homeOf(p: Player) {
    const h = g.homes[p.id]; if (!hole(h)) return h
    const far = (i: number) => Math.abs((i/N|0)-(h/N|0))+Math.abs(i%N-h%N)
    return where(i => (g.T[i].k=='' || g.T[i].k=='pt') && open(p,i) && !at(i) && !g.traps.includes(i) && !g.crates.includes(i)).sort((a,b) => far(a)-far(b))[0] ?? h
  }
  function land(p: Player, i: number, depth = 0) {
    trail = { from: p.pos, to: i }
    const v = at(i)
    if (v && v.id!=p.id) { if (p.id==g.cur) credit(p,v); kill(v,' got stomped by '+(p.id==g.cur?p.name:'a shove')+'!'); emit('stomp',v.name+' got stomped!') }
    p.pos = i; emit('step',String(p.id),i)
    if (!depth) g.log.push(`${p.name} moved to row ${(i/N|0)+1}, column ${i%N+1}.`)
    if (p.titan) for (const q of rivals(p)) if (Math.abs((q.pos/N|0)-(i/N|0))<2 && Math.abs(q.pos%N-i%N)<2) { credit(p,q); kill(q,' was crushed by a Titan!'); emit('stomp',q.name+' crushed!') }
    if (g.crates.includes(i)) { g.crates = g.crates.filter(c => c!=i); const c = pickEpic(); p.hand.push(c); charge(p,2); say('crate',p.name+' cracked open a crate: '+CARDS[c][0]+'!') }
    if (g.traps.includes(i) && depth<4) { g.traps = g.traps.filter(c => c!=i); say('trap',p.name+' sprang a ghost trap!'); return land(p,homeOf(p),depth+1) }
    const t = g.T[i]
    if (fresh(i)) { if (!t.v) { p.trail++; charge(p,1); if (p.midas) { p.score += 10; say('points','Midas: +10!') } } t.v++; if (t.k=='pt' && !t.got) { t.got = true; const m = Math.min(3,p.streak+1); p.gold = true; p.score += t.x*m; say('points',p.name+' grabbed '+t.x*m+'!'); charge(p,2); record('gold', `${p.name} grabbed ${t.x*m}`, t.x*m, p, {value:t.x*m}); if (m>1) say('combo',`COMBO ×${m}!`) } }
    if (t.k=='ret') { say('home',p.name+' is sent home.'); land(p,homeOf(p),depth+1) }
    if (t.k=='pad' && depth<4) { const j = off(p,D[t.x][0]*3,D[t.x][1]*3); if (j!=null) { say('launch',p.name+' launches '+DIRS[t.x]+'!'); land(p,j,depth+1) } else say('blocked','Launch pad blocked: '+p.name+' stays put.') }
    if (t.k=='swp') { const o = rivals(p); if (o.length) { const q = o[rnd(o.length)]; [p.pos,q.pos] = [q.pos,p.pos]; for (const x of [p,q]) emit('step',String(x.id),x.pos); say('swap',p.name+' and '+q.name+' swap places!') } }
  }
  function finish() {
    g.phase = 'over'; g.prompt = null; g.P.forEach(p => p.total = p.score-held(p)); g.trophies = []
    for (const [title,key] of [['Top Stomper','stomps'],['Trailblazer','trail'],['Card Shark','played']] as const) {
      const top = Math.max(...g.P.map(p => p[key])); if (!top) continue
      const won = g.P.filter(p => p[key]==top); won.forEach(p => p.total += 30); g.trophies.push([title,won.map(p => p.name).join(' & ')])
    }
  }
  function check() {
    const a = g.P.filter(p => p.alive)
    if (a.length>1) return false
    if (a[0] && g.doom==null) { a[0].score += 40; g.log.push(a[0].name+' is the last one standing: +40.') }
    finish(); return true
  }
  const canMove = (p: Player) => (['step',...p.hand.filter(isMove)] as const).some(k => targets(p,k).length)

  const holes = () => where(i => fresh(i) && hole(i))
  const victims = (p: Player, k: Card) => rivals(p).filter(q => (k!='steal' && k!='trade') || q.hand.length>0)
  const rescue = (p: Player) => !g.usedPower && !p.frozen && (p.hand.includes('swap') || (holes().length>0 && (p.special=='mason' || p.hand.includes('patch'))) || (p.special=='phantom' && targets(p,'phantom').length>0))
  function why(k: Card|Special|Super): string {
    const p = me(), power = !MOVES.includes(k as Card)
    if (power && g.usedPower && !g.free) return 'One power per turn'
    if (power && p.frozen) return 'You are frozen'
    if (SUPERS.includes(k as Super)) return k=='rewind' && !g.snaps.length ? 'Nothing to rewind yet' : ''
    if (k=='patch' && !holes().length) return 'No holes yet'
    if ((k=='steal'||k=='trade') && !victims(p,k).length) return 'Rivals have no cards'
    if (k=='mason' && !holes().length) return 'No holes yet'
    if (k=='doom' && g.round<6) return 'Locked until round 6'
    if (k=='neuro' && !p.hand.some(isMove)) return 'Needs a movement card'
    if (k=='phantom' && !targets(p,k).length) return 'Nowhere to float'
    return ''
  }
  function movement(p: Player, k: Move|'step'|'phantom', done: () => void) {
    g.via = k
    if (k=='leap') g.prompt = {text:`Which way does ${p.name} leap?`, cells:[], options:DIRS.map((n,d) => ({label:n, run:() => {
      const r = 1+rnd(6), j = off(p,D[d][0]*r,D[d][1]*r)
      g.log.push(`Rolled ${r} going ${n}.`); emit('roll','',r)
      g.prompt = {text:`Rolled ${r}…`, cells:[], busy:true}
      later(() => { if (j!=null) land(p,j); else say('blocked','No landing spot, so no move.'); done() }) }}))}
    else if (k=='warp') { const c = targets(p,k); g.prompt = {text:`Warp ${p.name} to a random tile?`, cells:[], options:[{label:'Warp!', run:() => { if (c.length) land(p,c[rnd(c.length)]); done() }}]} }
    else { const c = targets(p,k); g.prompt = {text:c.length?`Tap a glowing tile for ${p.name}.`:'Nowhere to go with that.', cells:c, pick:i => { land(p,i); done() }} }
  }
  const step = () => movement(me(),'step',end)
  function after() { g.prompt = null; if (check()) return; if (!me().alive) end() }
  const choose = (text: string, list: Player[], fn: (q: Player) => void) => { g.prompt = {text, cells:[], options:list.map(q => ({label:q.name, run:() => fn(q)}))} }

  function play(n: number) {
    const p = me(), k = p.hand[n]
    if (why(k)) return
    const toss = () => { g.discard = k; emit('card','') }
    if (isMove(k)) return movement(p,k,() => { p.hand.splice(n,1); p.played++; toss(); end() })
    const spend = () => { p.hand.splice(n,1); p.played++; g.usedPower = true; toss() }
    if (k=='draw') { spend(); p.hand.push(draw(),draw()); g.log.push(p.name+' drew 2 cards.'); return after() }
    if (k=='jackpot') { spend(); p.score += 15; say('points',p.name+' hit a jackpot: +15!'); return after() }
    if (k=='encore') { spend(); g.extra = true; say('card',p.name+' will move twice!'); return after() }
    if (k=='patch') { g.prompt = {text:'Tap a hole to repair.', cells:holes(), pick:i => { spend(); g.T[i].v = 0; after() }}; return }
    choose(CARDS[k][0]+': pick a rival.', victims(p,k), q => {
      spend()
      if (k=='swap') { [p.pos,q.pos] = [q.pos,p.pos]; for (const x of [p,q]) emit('step',String(x.id),x.pos); say('swap',p.name+' swapped with '+q.name+'.') }
      else if (k=='recall') { say('home',p.name+' recalled '+q.name+'!'); land(q,homeOf(q),1) }
      else if (k=='freeze') { q.frozen = true; say('blocked',q.name+' is frozen!') }
      else if (k=='quake') {
        for (const d of [...D,...DI]) { const r = (q.pos/N|0)+d[0], c = q.pos%N+d[1], i = r*N+c
          if (r>=0 && r<N && c>=0 && c<N && fresh(i) && !g.T[i].v && !at(i)) g.T[i].v = 1 }
        say('stomp',p.name+' shook the ground around '+q.name+'!')
      } else {
        const got = q.hand.length ? q.hand.splice(rnd(q.hand.length),1)[0] : undefined
        if (k=='trade') { if (!p.hand.length) p.hand.push(draw()); q.hand.push(p.hand.splice(rnd(p.hand.length),1)[0]) }
        if (got) p.hand.push(got)
        g.log.push(p.name+' raided '+q.name+'’s cards.')
      }
      after()
    })
  }
  function special() {
    const p = me(), k = p.special!
    if (why(k)) return
    const use = () => { p.special = null; g.usedPower = true; g.discard = k; emit('card',''); g.log.push(p.name+' used '+CARDS[k][0]+'!') }
    if (k=='doom') { use(); g.P.forEach(q => q.left = q.alive?2:0); g.doom = 2*g.P.filter(q => q.alive).length; return after() }
    if (k=='phantom') return movement(p,'phantom',() => { use(); end() })
    if (k=='mason') {
      let left = 3
      const repair = () => {
        const c = where(i => fresh(i) && hole(i))
        if (!left || !c.length) { if (left<3) return after(); g.prompt = null; return }
        g.prompt = {text:`Tap a hole to repair (${left} left).`, cells:c, done:left<3?after:undefined, pick:i => { if (left==3) use(); g.T[i].v = 0; left--; repair() }}
      }
      return repair()
    }
    const moves = [...new Set(p.hand.filter(isMove))]
    g.prompt = {text:moves.length?'Which movement card will you use on a rival?':'You need a movement card in hand.', cells:[], options:moves.map(m => ({label:CARDS[m][0], run:() => choose('Who gets pushed?', rivals(p), q => {
      if (!targets(q,m).length) { g.prompt = {text:q.name+' can’t be moved with that card.', cells:[]}; return }
      movement(q,m,() => { use(); g.discard = p.hand.splice(p.hand.indexOf(m),1)[0]; after() })
    })}))}
  }
  function end() {
    g.prompt = null
    if (check()) return
    if (g.extra && me().alive) { g.extra = false; if (canMove(me())) return }
    g.extra = false; me().frozen = false; me().streak = me().gold ? me().streak+1 : 0; me().gold = false; me().titan = Math.max(0,me().titan-1); me().midas = Math.max(0,me().midas-1)
    if (g.doom!=null) {
      if (me().counted) me().left = (me().left ?? 0)-1
      g.doom = g.P.reduce((a,q) => a+(q.alive?Math.max(0,q.left ?? 0):0),0)
      if (!g.doom) return finish()
    }
    next()
  }
  function next() {
    g.cur = (g.cur+1)%g.P.length
    if (!g.cur) { g.round++; events() }
    const p = me()
    g.prompt = null
    if (!p.alive) { g.phase = 'pass'; return }
    g.recap = g.log.slice(g.mark); g.mark = g.log.length
    g.usedPower = false; g.prompt = null
    g.P.forEach(q => q.counted = false); p.counted = g.doom!=null
    g.phase = 'pass'
  }
  function trap() {
    const p = me()
    g.prompt = {text:'Tap a tile to hide your trap.', cells:where(i => g.T[i].k=='' && !hole(i) && !at(i) && !g.traps.includes(i)), pick:i => { p.charges -= 2; g.traps.push(i); say('trap',p.name+'’s ghost set a trap!'); next() }, done:next}
  }
  function ghost() {
    const p = me()
    p.charges++
    g.prompt = {ghost:true, options:[...(p.charges>=2 ? [{label:'Set a trap (2 charges)', run:trap}] : []), ...(p.charges>=4 && !p.revived ? [{label:'Return to life (4 charges)', run:revive}] : [])], text:`${p.name}’s ghost: crack a fresh tile.`, cells:where(i => fresh(i) && !g.T[i].v && !at(i)), pick:i => { p.pos = i; emit('haunt','',i); g.T[i].v = 1; g.log.push(`${p.name}’s ghost cracked row ${(i/N|0)+1}, column ${i%N+1}.`); next() }, done:next}
  }
  function reveal() {
    const p = me()
    if (!p.alive) { g.phase = 'turn'; return ghost() }
    if (p.hand.length<5) p.hand.push(draw())
    g.phase = 'turn'
    if (!canMove(p) && !rescue(p)) { kill(p,' has no moves and is out.'); end() }
  }
  function start(names: string[], destiny = true, map: MapId = 'classic') {
    const pool: Special[] = (['neuro','doom','mason','phantom'] as Special[]).filter(s => destiny || s!='doom')
    const homes = map=='random' && names.length==3 ? HOMES3 : HOME
    g.P = names.map((name,id) => ({id,name,pos:homes[id],score:0,total:0,alive:true,counted:false,stomps:0,streak:0,charges:0,meter:0,titan:0,midas:0,trail:0,played:0,hand:[draw(),draw(),draw(),draw()],special:pool.splice(rnd(pool.length),1)[0] ?? null}))
    Object.assign(g,{homes,ring:0,crates:[],traps:[],snaps:[],reel:[],free:false,extra:false,trophies:[],map,T:makeBoard(map,names.length),log:[],doom:null,discard:undefined,recap:[],mark:0,usedPower:false}); g.round = 0; g.cur = names.length-1; next()
  }
  const toggle = (rule: 'sudden'|'crates') => { g.off = { ...g.off, [rule]: !g.off?.[rule] } }
  const reset = () => { Object.assign(g,newState()) }
  const giveUp = () => { kill(me(),' is stuck and out.'); end() }
  const cancel = () => { g.prompt = null }
  /** Testing shortcuts. Using any of them unlocks unlimited power plays for this match. */
  const act = (fn: () => void) => () => { if (g.phase!='turn' || g.prompt) return; g.free = true; fn() }
  const dev = {
    give: (k: Card|Special|Super) => act(() => { if ((SUPERS as string[]).includes(k)) me().super = k as Super; else if (k in RARITY) me().hand.push(k as Card); else me().special = k as Special })(),
    points: act(() => { me().score += 50 }),
    clear: act(() => { me().hand = [] }),
    round: act(() => { g.round++; events() }),
    sudden: act(() => { g.round = 12; events() }),
    crate: act(() => { const c = where(i => g.T[i].k=='' && !hole(i) && !at(i)); g.crates.push(c[rnd(c.length)]) }),
    holes: act(() => { for (const d of [...D,...DI]) { const i = off(me(),d[0]*2,d[1]*2); if (i!=null && fresh(i) && !at(i)) g.T[i].v = 2 } }),
    ghost: act(() => { const r = rivals(me()); if (r.length>1) kill(r[0],' was ghosted by the dev.'); else g.log.push('Need 3+ players to keep the match going.') }),
    end: act(finish),
  }
  /** For a player who has left: pass their turn without playing it. */
  const skip = () => { if (g.phase!='turn') return; g.prompt = null; g.extra = false; g.log.push(me().name+'’s turn was skipped.'); if (me().alive) end(); else next() }
  return { skip, dev, toggle, useSuper, launch, targets, holes, why, rescue, ghost, start, reset, reveal, step, play, special, giveUp, cancel, at, hole, canMove }
}
