/** Traversal: Beyond renderer. Draws the same game state; it never changes it. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { perform, type Act, type CamFx } from './spectacle.ts'
import { makeTension } from './tension.ts'
import type { Model } from '../game/cosmetics.ts'
import { makeFigure } from './figures.ts'
import { coins, die, crumble, portal, type Fleeting } from './moments.ts'
import { N } from '../core/maps.ts'
import type { Tile } from '../core/engine.ts'

export type Snapshot = { tiles: Tile[], pawns: { id: number, pos: number, alive: boolean, color: string, model: Model, titan: boolean }[],
  current: number, targets: number[], aim: number|null, crates: number[], traps: number[], map: string, heat: number, zoom: boolean, attract: boolean, via: string, spirits: { id: number, pos: number, color: string }[] }
type Spark = { m: THREE.Mesh, v: THREE.Vector3, life: number }
const THEMES: Record<string,[string,string]> = { classic:['#e9d3a0','#5a3418'], frost:['#d5ecf4','#31566b'], ember:['#c9a98a','#3b1408'], random:['#ddd59a','#2c3a1c'] }
const FACE: Record<string,string> = { pt:'#f2b824', ret:'#cf5b40', pad:'#4fae8c', swp:'#8f68c4', home:'#c9a45c' }
const at = (i: number, y = 0) => new THREE.Vector3(i%N-(N-1)/2, y, (i/N|0)-(N-1)/2)

function paint(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const el = document.createElement('canvas'); el.width = el.height = size; draw(el.getContext('2d')!, size)
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
const grain = (c: CanvasRenderingContext2D, s: number, base: string, lines = 40) => {
  c.fillStyle = base; c.fillRect(0,0,s,s)
  for (let i=0;i<lines;i++) { c.strokeStyle = `rgba(70,35,10,${Math.random()*.18})`; c.lineWidth = 1+Math.random()*3; const x = Math.random()*s
    c.beginPath(); c.moveTo(x,0); c.bezierCurveTo(x+12,s*.3,x-12,s*.6,x+4,s); c.stroke() }
}

export class Scene {
  private r: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private cam = new THREE.PerspectiveCamera(36, 1, .1, 120)
  private fx: EffectComposer
  private sun = new THREE.DirectionalLight('#ffe2b8', 2.4)
  private tiles: THREE.Mesh[] = []
  private keys: string[] = []
  private rings: THREE.Mesh[] = []
  private pawns = new Map<number, THREE.Group & { userData: Record<string, any> }>()
  private extras = new THREE.Group()
  private sparks: Spark[] = []
  private flames: THREE.PointLight[] = []
  private mats = new Map<string, THREE.Material>()
  private tileGeo = new RoundedBoxGeometry(.94,.34,.94,3,.07)
  private snap?: Snapshot
  private look = new THREE.Vector3()
  private pan = new THREE.Vector2()
  private dist = 1
  private quake = 0
  private fleeting: Fleeting[] = []
  private got: boolean[] = []
  private cracked: number[] = []
  private decor = new THREE.Group()
  private decorKey = ''
  private spirits = new THREE.Group()
  private spring = new Map<number, number>()
  private slow = 0
  private punch = { until: 0, at: new THREE.Vector3() }
  private acts: { act: Act, root: THREE.Group, start: number }[] = []
  private cin = { dist: 1, orbit: 0, height: 1, roll: 0, focus: new THREE.Vector3(), mix: 0 }
  private tension: ReturnType<typeof makeTension>
  private clock = new THREE.Clock()
  private watch: ResizeObserver
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(private canvas: HTMLCanvasElement, private onpick: (i: number) => void) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.r.setPixelRatio(Math.min(2, devicePixelRatio))
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap
    this.r.toneMapping = THREE.ACESFilmicToneMapping
    this.scene.background = new THREE.Color('#1b100a'); this.scene.fog = new THREE.Fog('#1b100a', 30, 60)
    this.scene.environment = new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), .04).texture
    this.scene.environmentIntensity = .35
    this.sun.position.set(-8,16,7); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048,2048)
    Object.assign(this.sun.shadow.camera, { left:-12, right:12, top:12, bottom:-12 }); this.sun.shadow.bias = -.0004
    this.scene.add(this.decor, this.spirits, this.sun, new THREE.HemisphereLight('#ffecc9','#2a1608',.6), this.extras)
    this.build()
    this.tension = makeTension(this.scene)
    this.fx = new EffectComposer(this.r)
    this.fx.addPass(new RenderPass(this.scene, this.cam))
    this.fx.addPass(new UnrealBloomPass(new THREE.Vector2(512,512), .45, .5, .85))
    this.fx.addPass(new OutputPass())
    this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(canvas); this.resize()
    this.controls()
    this.r.setAnimationLoop(() => this.frame())
  }

  /** The table, the board's frame and the candles around it. */
  private build() {
    const wood = paint(512, (c,s) => grain(c,s,'#6e4020',160)); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(4,4)
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.receiveShadow = m.castShadow = true; this.scene.add(m); return m }
    mesh(new THREE.BoxGeometry(70,1,70), new THREE.MeshStandardMaterial({ map: wood, roughness:.6 }), 0,-2.3,0)
    const oak = new THREE.MeshPhysicalMaterial({ map: wood, color:'#c99a6a', roughness:.45, clearcoat:.6 })
    for (const [x,z,w,d] of [[0,-8,17,1],[0,8,17,1],[-8,0,1,15],[8,0,1,15]]) mesh(new RoundedBoxGeometry(w,1.5,d,3,.18), oak, x,-.75,z)
    mesh(new THREE.BoxGeometry(15,.2,15), new THREE.MeshStandardMaterial({ color:'#0c0503' }), 0,-1.7,0)
    const brass = new THREE.MeshStandardMaterial({ color:'#d8a84a', metalness:1, roughness:.25 })
    for (const [x,z] of [[-9.6,-9.6],[9.6,-9.6],[-9.6,9.6],[9.6,9.6]]) {
      mesh(new THREE.CylinderGeometry(.55,.75,.3,24), brass, x,-1.65,z)
      mesh(new THREE.CylinderGeometry(.28,.3,1.7,20), new THREE.MeshStandardMaterial({ color:'#f3e6c4', roughness:.8 }), x,-.7,z)
      mesh(new THREE.ConeGeometry(.13,.5,12), new THREE.MeshBasicMaterial({ color:new THREE.Color(4,2,.5) }), x,.45,z).castShadow = false
      const l = new THREE.PointLight('#ff9a3c', 9, 9); l.position.set(x,.8,z); this.flames.push(l); this.scene.add(l)
    }
    const ring = new THREE.TorusGeometry(.33,.05,8,32), glow = new THREE.MeshBasicMaterial({ color:new THREE.Color(1.4,1.8,2.2) })
    for (let i=0;i<N*N;i++) {
      const t = new THREE.Mesh(this.tileGeo); t.position.copy(at(i)); t.receiveShadow = t.castShadow = true; t.userData.i = i; this.tiles.push(t)
      const o = new THREE.Mesh(ring, glow); o.rotation.x = -Math.PI/2; o.position.copy(at(i,.3)); o.visible = false; this.rings.push(o)
      this.scene.add(t,o)
    }
  }

  private safe = new THREE.MeshBasicMaterial({ color:new THREE.Color(1.4,1.8,2.2) })
  private danger = new THREE.MeshBasicMaterial({ color:new THREE.Color(4,.3,.2) })
  private material(t: Tile, theme: string) {
    const cracked = t.v>0, label = t.k=='pt' ? (t.got ? '✓' : String(t.x)) : t.k=='ret' || t.k=='home' ? '⌂' : t.k=='pad' ? '↑→↓←'[t.x] : t.k=='swp' ? '⇄' : ''
    const key = [theme,t.k,label,cracked].join()
    let m = this.mats.get(key)
    if (!m) {
      const [plain, edge] = THEMES[theme] ?? THEMES.classic
      const top = paint(128, (c,s) => {
        grain(c,s,t.got ? '#cdbf9b' : FACE[t.k] ?? plain,18); c.fillStyle = '#2a1b12'; c.textAlign = 'center'; c.textBaseline = 'middle'
        c.font = `900 ${t.k=='pt' ? 52 : 80}px Georgia`; c.fillText(label,s/2,s/2+4)
        if (cracked) { c.strokeStyle = '#2a1b12'; c.lineWidth = 4; c.beginPath(); c.moveTo(10,0); c.lineTo(52,50); c.lineTo(38,80); c.lineTo(76,96); c.lineTo(100,128); c.moveTo(52,50); c.lineTo(108,34); c.stroke() }
      })
      const side = new THREE.MeshStandardMaterial({ color: edge, roughness:.7 })
      m = new THREE.MeshPhysicalMaterial({ map: top, roughness:.5, clearcoat:.35, emissive: t.k=='pt' && !t.got ? '#6a4300' : '#000', emissiveIntensity:.7 })
      this.mats.set(key,m); this.mats.set(key+'side',side)
    }
    const side = this.mats.get(key+'side')!
    return { key, mats: [side,side,m,side,side,side] }
  }

  private add(f: Fleeting) { this.fleeting.push(f); this.scene.add(f.obj) }
  /** Throw a real die across the board. */
  roll(n: number) { this.add(die(n)) }
  /** A point in the world that sits under a player's plate on screen. */
  private plate(id: number) {
    const r = document.querySelectorAll('.bplate')[id]?.getBoundingClientRect(), b = this.canvas.getBoundingClientRect()
    const v = new THREE.Vector3(r ? (r.left+r.width/2-b.left)/b.width*2-1 : -1, r ? -(r.top+r.height/2-b.top)/b.height*2+1 : 1, .5).unproject(this.cam)
    return this.cam.position.clone().add(v.sub(this.cam.position).normalize().multiplyScalar(12))
  }
  private stomp(g: THREE.Object3D & { userData: Record<string, any> }, color: string) {
    const p = g.position.clone(); g.userData.dead = 0
    if (this.calm) return
    this.slow = 1.1; this.punch = { until: performance.now()+1500, at: p.clone() }
    this.burst(p, color, 50); this.add(crumble(p.clone().setY(.4),'#c99a6a')); this.add(crumble(p.clone().setY(.6),color)); this.add(portal(p,'#fff1cf')); this.shake(3)
  }
  /** Spinning swirls and hovering arrows over the special floor. */
  private decorate(tiles: Tile[]) {
    const key = tiles.map((t,i) => (t.k=='pad' || t.k=='swp') && t.v<2 ? i+t.k+t.x : '').join()
    if (key==this.decorKey) return
    this.decorKey = key; this.decor.clear()
    const teal = new THREE.MeshBasicMaterial({ color:new THREE.Color(.5,2,1.4) }), violet = new THREE.MeshBasicMaterial({ color:new THREE.Color(1.3,.6,2.4) })
    tiles.forEach((t,i) => {
      if (t.k=='pad') { const a = new THREE.Mesh(new THREE.ConeGeometry(.2,.45,4), teal); a.position.copy(at(i,.55)); a.rotation.set(0,-t.x*Math.PI/2,0); a.rotateX(-Math.PI/2); a.userData = { kind:'pad', i, dir:t.x }; this.decor.add(a) }
      if (t.k=='swp') { const a = new THREE.Mesh(new THREE.TorusKnotGeometry(.2,.04,48,6,2,3), violet); a.position.copy(at(i,.6)); a.userData = { kind:'swp', i }; this.decor.add(a) }
    })
  }

  update(s: Snapshot) {
    const first = !this.snap; this.snap = s
    s.tiles.forEach((t,i) => {
      const gone = t.v>1 && (t.k=='' || t.k=='pt') && !s.pawns.some(p => p.alive && p.pos==i), mesh = this.tiles[i]
      if (gone && !mesh.userData.gone) { mesh.userData.fall = first ? 9 : 0; if (!first && !this.calm) { this.add(crumble(at(i,.25),(THEMES[s.map] ?? THEMES.classic)[0])); this.shake(.7) } }
      if (!first && t.v==1 && !this.cracked[i]) this.burst(at(i,.3),'#cbb08a',8)
      this.cracked[i] = t.v
      if (!first && t.got && !this.got[i] && !this.calm) { this.add(coins(at(i,.6), () => this.plate(s.current))); const hero = this.pawns.get(s.current); if (hero) hero.userData.cheer = 2 }
      this.got[i] = !!t.got
      mesh.userData.gone = gone
      if (!gone) {
        const { key, mats } = this.material(t,s.map)
        if (this.keys[i]!=key) { this.keys[i] = key; mesh.material = mats }
        mesh.visible = true
        if (t.k=='rock' && !mesh.children.length) { const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.42,1), new THREE.MeshStandardMaterial({ color:'#77726a', roughness:.85, flatShading:true })); rock.position.y = .4; rock.rotation.set(i,i*2,0); rock.castShadow = true; mesh.add(rock) }
        if (t.k!='rock') mesh.clear()
      }
      this.rings[i].visible = s.targets.includes(i)
      const prey = s.pawns.some(p => p.alive && p.pos==i && p.id!=s.current)
      this.rings[i].material = prey ? this.danger : this.safe
      this.rings[i].scale.setScalar(s.aim==i ? 1.35 : 1)
    })
    this.decorate(s.tiles)
    for (const p of s.pawns) {
      const tag = p.model+p.color
      let g = this.pawns.get(p.id)
      if (g && g.userData.tag!=tag) { this.scene.remove(g); g = undefined }
      if (!g) { g = makeFigure(p.model,p.color)
        const halo = new THREE.Mesh(new THREE.TorusGeometry(.56,.06,8,40), new THREE.MeshBasicMaterial({ color:new THREE.Color(3,2.1,.5) })); halo.rotation.x = -Math.PI/2; halo.position.y = .06; halo.name = 'halo'; g.add(halo)
        g.userData = { tag, pos: p.pos, t: 1, from: at(p.pos,.17), drop: 8+p.id*2, alive: p.alive, dead: p.alive ? undefined : 9 }; g.position.copy(at(p.pos,8)); this.pawns.set(p.id,g); this.scene.add(g) }
      const u = g.userData
      if (p.alive && u.pos!=p.pos) {
        const under = s.tiles[u.pos]?.k
        u.style = under=='pad' ? 'pad' : under=='swp' ? 'warp' : s.via
        if (under=='pad') this.spring.set(u.pos, performance.now())
        if (u.style=='warp' && !this.calm) { this.add(portal(g.position.clone(),'#b47aff')); this.add(portal(at(p.pos,.2),'#4ff0ff')) }
        u.from = g.position.clone(); u.pos = p.pos; u.t = 0
      }
      if (u.alive && !p.alive) u.dying = performance.now()
      if (p.alive) { u.dead = u.dying = undefined }
      u.alive = p.alive; u.titan = p.titan; u.turn = p.id==s.current; u.color = p.color
    }
    this.spirits.clear()
    for (const q of s.spirits) { const f = makeFigure('ghost','#bff8ff'); f.position.copy(at(q.pos,1)); f.traverse(o => { if (o instanceof THREE.Mesh) { const m = o.material as THREE.MeshStandardMaterial; m.transparent = true; m.opacity = .45; m.emissive?.set(q.color) } }); this.spirits.add(f) }
    this.extras.clear()
    const box = (i: number, color: string, glow: string) => { const m = new THREE.Mesh(new RoundedBoxGeometry(.5,.5,.5,2,.06), new THREE.MeshStandardMaterial({ color, emissive: glow, emissiveIntensity:1.4 })); m.position.copy(at(i,.55)); m.castShadow = true; this.extras.add(m) }
    s.crates.forEach(i => box(i,'#a5611f','#7a4a00')); s.traps.forEach(i => box(i,'#3b2350','#8a3fd0'))
  }

  burst(from: THREE.Vector3, color: string, n: number) {
    if (this.calm) return
    const geo = new THREE.BoxGeometry(.11,.11,.11), mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity:.6 })
    for (let i=0;i<n;i++) { const m = new THREE.Mesh(geo,mat); m.position.copy(from); this.scene.add(m)
      this.sparks.push({ m, v: new THREE.Vector3((Math.random()-.5)*5, 2+Math.random()*5, (Math.random()-.5)*5), life: .7+Math.random()*.8 }) }
  }
  /** Play a power card's set piece at a tile. */
  perform(id: string, i: number) {
    if (this.calm) return
    const root = new THREE.Group(); this.scene.add(root)
    this.acts.push({ root, start: performance.now(), act: perform(id, { root, at: at(i), burst: (p,c,n) => this.burst(p.clone(),c,n), shake: n => this.shake(n) }) })
  }
  shake(power = 1) { if (!this.calm) this.quake = Math.max(this.quake, power*(1+(this.snap?.heat ?? 0)*.35)) }

  private frame() {
    const real = Math.min(.05, this.clock.getDelta()), time = this.clock.elapsedTime, s = this.snap
    // A stomp drops everything into slow motion for a moment.
    this.slow = Math.max(0,this.slow-real)
    const dt = this.slow>0 ? real*.28 : real
    for (const [n,m] of this.tiles.entries()) {
      if (m.userData.gone) { const f = m.userData.fall += dt; m.position.y = -f*f*7; m.rotation.x = f*2.2; m.rotation.z = f*1.4; if (m.position.y<-1.6) m.visible = false }
      else { const sprung = this.spring.get(n), k = sprung ? (performance.now()-sprung)/500 : 1
        m.position.y = (s?.targets.includes(n) ? .06+Math.sin(time*6)*.04 : 0)+(k<1 ? Math.sin(k*Math.PI*3)*(1-k)*.9 : 0); m.rotation.set(0,0,0) }
    }
    for (const g of this.pawns.values()) this.animate(g, time, dt)
    this.spirits.children.forEach((c,i) => { c.position.y = 1+Math.sin(time*2+i*2)*.3; c.rotation.y = Math.sin(time+i) })
    for (const d of this.decor.children) { const u = d.userData
      if (u.kind=='swp') d.rotation.set(time,time*2,0)
      else { const push = (time*1.4)%1*.28-.14, p = at(u.i,.55); d.position.set(p.x+[0,push,0,-push][u.dir], p.y, p.z+[-push,0,push,0][u.dir]) } }
    this.fleeting = this.fleeting.filter(f => { const age = (performance.now()-f.start)/1000
      if (age<f.dur) { f.tick(age/f.dur,age); return true }
      this.scene.remove(f.obj); f.obj.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose() }); return false })
    this.sparks = this.sparks.filter(p => { p.life -= dt; p.v.y -= 14*dt; p.m.position.addScaledVector(p.v,dt); p.m.rotation.x += dt*8; p.m.scale.setScalar(Math.min(1,p.life*2)); if (p.life>0) return true; this.scene.remove(p.m); return false })
    this.extras.children.forEach((c,i) => { c.rotation.y = time+i; c.position.y = .55+Math.sin(time*3+i)*.12 })
    this.flames.forEach((l,i) => { const h = s?.heat ?? 0; l.intensity = 8+h*1.5+Math.sin(time*(11+h*5)+i*2)*(1.5+h)+Math.random(); l.color.set(h>=2 ? '#ff3a1a' : '#ff9a3c') })
    // Set pieces may borrow the camera; it eases back when they finish.
    let want: CamFx|null = null
    this.acts = this.acts.filter(a => { const age = (performance.now()-a.start)/1000, k = age/a.act.dur
      if (k<1) { want = a.act.tick(k,age); return true }
      this.scene.remove(a.root); a.root.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } }); return false })
    const punching = performance.now()<this.punch.until
    if (!want && punching) want = { dist:.48, height:.6, orbit:.35, focus:this.punch.at }
    const c = this.cin, w = want as CamFx|null, ease = 1-Math.pow(.01,dt)
    c.mix += ((w ? 1 : 0)-c.mix)*ease
    if (w) { c.dist = w.dist ?? 1; c.orbit = w.orbit ?? 0; c.height = w.height ?? 1; c.roll = w.roll ?? 0; c.focus.copy(w.focus ?? new THREE.Vector3()) }
    const mix = (a: number, b: number) => a+(b-a)*c.mix
    const level = this.tension(s?.heat ?? 0, time, dt)
    // Otherwise the camera leans toward whoever is up, or circles slowly on the title screen.
    const cur = s?.pawns.find(p => p.id==s.current), focus = cur ? at(cur.pos) : new THREE.Vector3()
    focus.multiplyScalar(s?.zoom ? 1 : .05); focus.x += this.pan.x; focus.z += this.pan.y
    this.look.lerp(focus.lerp(c.focus, c.mix), 1-Math.pow(.02,dt))
    const far = (s?.zoom ? 13 : 31)*this.dist*Math.max(1, .95/this.cam.aspect)*mix(1,c.dist)
    this.quake = Math.max(0,this.quake-dt*2.5)
    const j = () => (Math.random()-.5)*this.quake*.3, spin = s?.attract ? time*.12 : mix(Math.sin(time*.25)*.02, c.orbit), tall = mix(1,c.height)
    this.cam.position.set(this.look.x+Math.sin(spin)*far*.56+j(), far*.83*tall+j(), this.look.z+Math.cos(spin)*far*.56)
    this.cam.up.set(Math.sin(c.roll*c.mix+Math.sin(time*1.3)*.006*Math.max(0,level-2)*3),1,0).normalize()
    const lift = s?.attract ? 0 : (1-c.mix)*far*.13
    this.cam.lookAt(this.look.x+Math.sin(spin)*lift+j(), 0, this.look.z+Math.cos(spin)*lift)
    this.r.toneMappingExposure = 1-level*.11
    this.sun.color.set(level>=2 ? '#ff8a60' : level>=1 ? '#ffc890' : '#ffe2b8')
    this.fx.render()
  }

  /** Hop, strike, cower and celebrate. */
  private animate(g: THREE.Group & { userData: Record<string, any> }, time: number, dt: number) {
    const u = g.userData, to = at(u.pos,.17), big = u.titan ? 1.7 : 1.05
    g.getObjectByName('halo')!.visible = u.turn && u.alive
    // The victim waits, trembling, until the attacker actually lands.
    if (u.dying) {
      const landed = [...this.pawns.values()].some(o => o!=g && o.userData.alive && o.userData.pos==u.pos && o.userData.t==1)
      if (landed || performance.now()-u.dying>1800) { u.dying = undefined; this.stomp(g,u.color) }
      else { g.position.x = to.x+Math.sin(time*60)*.05; return }
    }
    if (!u.alive) {
      const d = u.dead = (u.dead ?? 9)+dt
      if (d<.45) { g.scale.set(1.9,.14,1.9); return }
      const f = d-.45; g.scale.setScalar(1); g.position.set(to.x+f*6, .17+f*11-f*f*6, to.z-f*4); g.rotation.set(f*10,f*8,0); g.visible = f<1.8; return
    }
    g.visible = true
    let lean = -.2, spin = u.turn ? Math.sin(time*1.6)*.35 : 0, hide = 1
    if (u.drop>0) { u.drop = Math.max(0,u.drop-dt*14); g.position.set(to.x,.17+u.drop,to.z) }
    else if (u.t<1) {
      const style: string = u.style ?? 'step', far = u.from.distanceTo(to)
      const [speed, high] = ({ hop:[1.7,3.2], leap:[1.4,3.8], pad:[1.5,4.5], sprint:[3,.35], dash:[3,.5], glide:[1.6,.9], warp:[1.6,0], phantom:[1.3,1.6] } as Record<string,number[]>)[style] ?? [2.4,1.2+far*.15]
      u.t = Math.min(1,u.t+dt*speed*(u.titan ? .6 : 1))
      g.position.lerpVectors(u.from,to,u.t); g.position.y += Math.sin(u.t*Math.PI)*high
      lean = Math.sin(u.t*Math.PI*2)*.5
      if (style=='hop') spin = u.t*Math.PI*2
      if (style=='cross' || style=='stride') spin = u.t*Math.PI*4
      if (style=='leap' || style=='pad') lean = u.t*Math.PI*2
      if (style=='sprint' || style=='dash') { lean = .6; this.burst(g.position.clone(),'#e8d5ab',2) }
      if (style=='glide') { g.position.y += .5*Math.sin(u.t*Math.PI); this.burst(g.position.clone(),'#9ee8ff',2) }
      if (style=='warp') { hide = Math.abs(u.t*2-1); g.position.copy(u.t<.5 ? u.from : to); spin = u.t*18 }
      if (u.t==1) { u.squash = .25; this.burst(to.clone(),'#e8d5ab', u.titan ? 40 : 14); this.add(portal(to.clone(),'#ffe9a8')); if (u.titan || style=='leap' || style=='pad') this.shake(1.4) }
    } else {
      g.position.copy(to)
      // Victory dance after grabbing gold; a nervous tremble when the current pawn is next door.
      if (u.cheer>0) { u.cheer -= dt; g.position.y += Math.abs(Math.sin(u.cheer*9))*.9; spin = u.cheer*8 }
      else if (!u.turn && [...this.pawns.values()].some(o => o.userData.turn && o.position.distanceTo(to)<2.3)) { g.position.x += Math.sin(time*45)*.035; lean = -.45 }
      else if (u.turn) g.position.y += Math.abs(Math.sin(time*3))*.08
    }
    u.squash = Math.max(0,(u.squash ?? 0)-dt)
    const sq = u.squash*1.3
    g.scale.set(big*(1+sq)*hide+.001, big*(1-sq)*hide+.001, big*(1+sq)*hide+.001)
    g.rotation.set(lean,spin,0)
  }

  private resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight
    if (!w || !h) return
    this.r.setSize(w,h,false); this.fx.setSize(w,h); this.cam.aspect = w/h; this.cam.updateProjectionMatrix()
  }
  /** Tap to choose, drag to pan, wheel to zoom. */
  private controls() {
    let start: { x: number, y: number, pan: THREE.Vector2 }|null = null, moved = false
    this.canvas.onpointerdown = e => { start = { x:e.clientX, y:e.clientY, pan:this.pan.clone() }; moved = false }
    this.canvas.onpointermove = e => { if (!start) return; const dx = e.clientX-start.x, dy = e.clientY-start.y; if (Math.hypot(dx,dy)>8) moved = true
      if (moved) this.pan.set(THREE.MathUtils.clamp(start.pan.x-dx*.03,-8,8), THREE.MathUtils.clamp(start.pan.y-dy*.04,-8,8)) }
    this.canvas.onpointerup = e => { if (start && !moved) { const i = this.pick(e.clientX,e.clientY); if (i!=null) this.onpick(i) } start = null }
    this.canvas.onpointerleave = () => start = null
    this.canvas.onwheel = e => { e.preventDefault(); this.dist = THREE.MathUtils.clamp(this.dist+e.deltaY*.001,.45,1.4) }
  }
  pick(x: number, y: number): number|null {
    const b = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2((x-b.left)/b.width*2-1, -(y-b.top)/b.height*2+1), this.cam)
    return ray.intersectObjects(this.tiles,false)[0]?.object.userData.i ?? null
  }
  /** Where a tile is on screen, so 2D effects can line up with it. */
  project(i: number) {
    const v = at(i,.4).project(this.cam), b = this.canvas.getBoundingClientRect()
    return [b.left+(v.x+1)/2*b.width, b.top+(1-v.y)/2*b.height] as const
  }
  destroy() { this.r.setAnimationLoop(null); this.watch.disconnect(); this.r.dispose() }
}
