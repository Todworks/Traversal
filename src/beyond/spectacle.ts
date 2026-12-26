/** 3D set pieces for the ten power cards. Each builds its props once, then animates from k = 0 to 1. */
import * as THREE from 'three'
export type CamFx = { dist?: number, orbit?: number, height?: number, roll?: number, focus?: THREE.Vector3 }
export type Stage = { root: THREE.Group, at: THREE.Vector3, burst: (p: THREE.Vector3, c: string, n: number) => void, shake: (n: number) => void }
export type Act = { dur: number, tick: (k: number, t: number) => CamFx }

const glow = (c: string, x = 2.5) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(x) })
const solid = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .4, ...o })
const ease = (x: number) => 1-Math.pow(1-Math.min(1,Math.max(0,x)),3)
const rnd = (n: number) => (Math.random()-.5)*n

export function perform(id: string, s: Stage): Act {
  const add = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D = s.root) => { parent.add(o); return o }
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent?: THREE.Object3D) => { const o = add(new THREE.Mesh(g,m), parent); o.castShadow = true; return o }
  const swarm = (n: number, g: THREE.BufferGeometry, m: THREE.Material) => Array.from({length:n}, () => mesh(g,m))
  const lamp = (c: string, y = 3) => { const l = add(new THREE.PointLight(c,0,22)); l.position.copy(s.at).setY(y); return l }
  const ring = (c: string) => { const o = mesh(new THREE.TorusGeometry(1,.09,8,80), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3), transparent: true })); o.rotation.x = Math.PI/2; o.position.copy(s.at).setY(.45); o.visible = false; return o }
  const wave = (o: THREE.Mesh, k: number) => { o.visible = k>0 && k<1; o.scale.setScalar(.2+ease(k)*13); (o.material as THREE.MeshBasicMaterial).opacity = 1-k }
  let fired = false
  const once = (fn: () => void) => { if (!fired) { fired = true; fn() } }

  if (id=='meteor') {
    const rock = mesh(new THREE.DodecahedronGeometry(1.5,1), solid('#3a1c10', { emissive:'#ff4a00', emissiveIntensity:1.6, flatShading:true })), l = lamp('#ff6a00'), w = ring('#ff8a00'), from = new THREE.Vector3(-14,19,-12)
    return { dur: 3.4, tick: k => { const f = Math.min(1,k/.45)
      rock.visible = f<1; rock.position.lerpVectors(from, s.at, f*f); rock.rotation.x += .2
      if (rock.visible) { s.burst(rock.position,'#ff7a00',6); l.position.copy(rock.position); l.intensity = 80 }
      else { once(() => { s.burst(s.at,'#ffb000',220); s.burst(s.at,'#4a2a18',120); s.shake(5) }); l.position.copy(s.at).setY(2); l.intensity = 400*(1-k) }
      wave(w,(k-.45)/.4); return { dist: k<.45 ? .75 : .65, height: .55, focus: s.at } } }
  }
  if (id=='blackhole') {
    const core = mesh(new THREE.SphereGeometry(1,32,24), new THREE.MeshBasicMaterial({ color:'#000' })), discs = ['#a35bff','#ff4fd8','#4fd8ff'].map(c => mesh(new THREE.TorusGeometry(1,.1,8,90), glow(c)))
    const dust = swarm(160, new THREE.BoxGeometry(.12,.12,.4), glow('#c9a0ff',2)), l = lamp('#8a4dff')
    return { dur: 3.8, tick: (k,t) => { const size = ease(k*3)*(k>.85 ? 1-(k-.85)/.15 : 1)
      core.position.copy(s.at).setY(2.2); core.scale.setScalar(1.6*size+.001)
      discs.forEach((d,i) => { d.position.copy(core.position); d.scale.setScalar((2.3+i*.8)*size+.001); d.rotation.set(1.25+i*.12, t*(2+i), t*3) })
      dust.forEach((p,i) => { const r = 11*(1-((t*.7+i/160)%1)), a = i*2.4+t*3+(11-r)*.5; p.position.set(s.at.x+Math.cos(a)*r, .4+(1-r/11)*1.8, s.at.z+Math.sin(a)*r); p.lookAt(core.position) })
      l.intensity = 90*size; if (k>.9) once(() => { s.burst(core.position,'#e0c8ff',200); s.shake(3) })
      return { orbit: k*2.2, dist: .7, height: .6, focus: s.at } } }
  }
  if (id=='midas') {
    const gold = solid('#ffc21a', { metalness:1, roughness:.15, emissive:'#5a3a00' }), crown = add(new THREE.Group())
    mesh(new THREE.CylinderGeometry(1.5,1.3,1,32,1,true), gold, crown).material.side = THREE.DoubleSide
    for (let i=0;i<7;i++) { const c = mesh(new THREE.ConeGeometry(.32,1.2,12), gold, crown); c.position.set(Math.cos(i*.898)*1.4,1,Math.sin(i*.898)*1.4); mesh(new THREE.SphereGeometry(.17), glow('#ff2b6d',1.5), crown).position.set(c.position.x,1.65,c.position.z) }
    const coins = swarm(170, new THREE.CylinderGeometry(.22,.22,.06,16), gold), seeds = coins.map(() => [rnd(15),Math.random()*14+2,rnd(15),Math.random()*9]), l = lamp('#ffd000',5)
    return { dur: 3.6, tick: (k,t) => { crown.position.copy(s.at).setY(11-8.5*ease(k*2.2)); crown.rotation.y = t*1.5; l.intensity = 110*Math.sin(k*Math.PI)
      coins.forEach((c,i) => { const [x,y,z,p] = seeds[i], h = y+4-k*24; c.position.set(x, h<.25 ? .25 : h, z); c.rotation.set(h<.25 ? 0 : t*6+p, p, 0) })
      return { orbit: Math.sin(k*3)*.5, dist: .85, focus: s.at.clone().multiplyScalar(.5) } } }
  }
  if (id=='rewind') {
    const clock = add(new THREE.Group()), cyan = glow('#2ff5e0',2)
    mesh(new THREE.TorusGeometry(6.5,.18,12,100), cyan, clock)
    for (let i=0;i<12;i++) { const m = mesh(new THREE.BoxGeometry(.25,.9,.25), cyan, clock); m.position.set(Math.sin(i*.524)*5.7, Math.cos(i*.524)*5.7, 0); m.rotation.z = -i*.524 }
    const hands = [[5,.18],[3.4,.3]].map(([len,w]) => { const p = add(new THREE.Group(), clock); mesh(new THREE.BoxGeometry(w,len,w), glow('#ffffff',1.6), p).position.y = len/2; return p })
    clock.rotation.x = -Math.PI/2
    return { dur: 3.4, tick: (k,t) => { clock.position.y = 1.4+Math.sin(t*9)*.08; clock.scale.setScalar(ease(k*4)*(k>.85 ? 1-(k-.85)/.15 : 1)+.001)
      hands[0].rotation.z = ease(k)*38; hands[1].rotation.z = ease(k)*8; if (k<.8) s.burst(new THREE.Vector3(rnd(13),.4,rnd(13)),'#7df9ff',1)
      return { orbit: -ease(k)*Math.PI*2, height: 1.15 } } }
  }
  if (id=='titan') {
    const stone = solid('#b86a45', { roughness:.8, flatShading:true }), fist = add(new THREE.Group()), l = lamp('#ff3020'), w = [ring('#ff3020'), ring('#ffb000')]
    mesh(new THREE.BoxGeometry(3,2,2.4), stone, fist)
    for (let i=0;i<4;i++) mesh(new THREE.BoxGeometry(.66,1.1,1), stone, fist).position.set(-1.1+i*.74,-1.3,.6)
    mesh(new THREE.CylinderGeometry(1,1.3,5,8), stone, fist).position.y = 3.4
    const cracks = Array.from({length:14}, (_,i) => { const c = mesh(new THREE.BoxGeometry(1,.06,.14), glow('#ff5a1f',3)); c.rotation.y = -i*.449; c.visible = false; return c })
    return { dur: 3.6, tick: k => { const hit = k>.35; fist.position.copy(s.at).setY(hit ? 1.8+ease((k-.6)/.4)*20 : 1.8+Math.pow(1-k/.35,2)*18)
      if (hit) once(() => { s.shake(7); s.burst(s.at,'#8a6a48',260) })
      cracks.forEach((c,i) => { c.visible = hit && k<.92; const len = ease((k-.35)*4)*(4+i%3*1.6); c.scale.x = len+.001; c.position.set(s.at.x+Math.cos(i*.449)*len/2, .3, s.at.z+Math.sin(i*.449)*len/2) })
      w.forEach((o,i) => wave(o,(k-.35-i*.12)/.4)); l.intensity = hit ? 160*(1-k) : 50
      return { dist: .7, height: .4, focus: s.at, roll: hit ? Math.sin(k*60)*.03*(1-k) : 0 } } }
  }
  if (id=='splitter') {
    const pts = Array.from({length:17}, (_,i) => new THREE.Vector3(-8+i, .4, s.at.z+(i%2 ? .5 : -.5)+rnd(.5)))
    const bolt = pts.slice(1).map((b,i) => { const a = pts[i], m = mesh(new THREE.CylinderGeometry(.13,.13,a.distanceTo(b),6), glow('#b6ff3d',3.5)); m.position.lerpVectors(a,b,.5); m.lookAt(b); m.rotateX(Math.PI/2); m.visible = false; return m })
    const sky = mesh(new THREE.CylinderGeometry(.1,.4,18,6), glow('#f0ffc0',4)), l = lamp('#8dff3a'), debris = swarm(50, new THREE.DodecahedronGeometry(.3), solid('#6b4a2a', { flatShading:true }))
    return { dur: 3.2, tick: (k,t) => { sky.visible = k>.1 && k<.3; sky.position.copy(s.at).setY(9); bolt.forEach((b,i) => { b.visible = k>.2+i*.012 && k<.9 })
      if (k>.2) once(() => { s.shake(5); pts.forEach(p => s.burst(p,'#b6ff3d',10)) })
      debris.forEach((d,i) => { const f = Math.max(0,k-.25); d.position.set(-8+i*.33, f ? Math.sin(Math.min(1,f*1.8)*Math.PI)*(2+i%5)-.2 : -2, s.at.z+(i%2 ? 1 : -1)*f*(2+i%4)); d.rotation.set(t*4+i,i,t*3) })
      l.intensity = k>.2 ? 140*(1-k) : 0; return { dist: .8, height: .7, focus: s.at } } }
  }
  if (id=='neuro') {
    const brain = add(new THREE.Group()), flesh = solid('#e86fc4', { emissive:'#5a1070', roughness:.35, flatShading:true })
    for (const x of [-.75,.75]) { const g = new THREE.IcosahedronGeometry(1.1,3), p = g.attributes.position; for (let i=0;i<p.count;i++) { const v = new THREE.Vector3().fromBufferAttribute(p,i), b = 1+Math.sin(v.x*9)*Math.sin(v.y*9)*Math.sin(v.z*9)*.18; p.setXYZ(i,v.x*b,v.y*b,v.z*b*1.25) } g.computeVertexNormals(); mesh(g,flesh,brain).position.x = x }
    const home = s.at.clone().setY(4.5), arms = Array.from({length:9}, (_,i) => { const a = i*.698, end = s.at.clone().add(new THREE.Vector3(Math.cos(a)*.3,.5,Math.sin(a)*.3)); return mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(home, home.clone().add(new THREE.Vector3(Math.cos(a)*5,0,Math.sin(a)*5)), end),40,.09,6), glow(i%2 ? '#b44dff' : '#3a006a',2.5)) })
    const rings = [0,1,2,3].map(() => ring('#b44dff')), l = lamp('#b44dff',4)
    return { dur: 3.6, tick: (k,t) => { brain.position.copy(home); brain.scale.setScalar(ease(k*4)*(1+Math.sin(t*12)*.08)*(k>.88 ? 1-(k-.88)/.12 : 1)+.001); brain.rotation.y = Math.sin(t*2)*.6
      arms.forEach((a,i) => { const g = a.geometry as THREE.TubeGeometry; g.setDrawRange(0, Math.floor(g.index!.count*ease((k-.2-i*.02)*3))); a.visible = k<.88 })
      rings.forEach((r,i) => wave(r,(k*2.2-i*.3)%1)); l.intensity = 90*Math.sin(k*Math.PI)
      return { roll: Math.sin(t*3)*.13*Math.sin(k*Math.PI), orbit: Math.sin(t*2)*.3, dist: .75+Math.sin(t*5)*.06, focus: s.at } } }
  }
  if (id=='mason') {
    const bricks = swarm(36, new THREE.BoxGeometry(.9,.45,.45), solid('#c8602f', { roughness:.8 }))
    return { dur: 3.2, tick: k => { bricks.forEach((b,i) => { const row = i/9|0, a = (i%9)*.698+row*.35, f = Math.min(1,Math.max(0,(k-i*.016)*4))
      b.visible = f>0 && k<.9; b.position.set(s.at.x+Math.cos(a)*1.6, .45+row*.47+(1-f*f)*14, s.at.z+Math.sin(a)*1.6); b.rotation.y = -a+Math.PI/2
      if (f==1 && !b.userData.hit) { b.userData.hit = true; s.shake(.8); s.burst(b.position,'#d9a066',4) } })
      if (k>.9) once(() => s.burst(s.at.clone().setY(1.5),'#c8602f',160)); return { orbit: k*1.4, dist: .65, height: .65, focus: s.at } } }
  }
  if (id=='phantom') {
    const veil = new THREE.MeshStandardMaterial({ color:'#cffcff', emissive:'#2ab8c8', transparent:true, opacity:.55 }), shape = new THREE.LatheGeometry([[.75,0],[.6,.4],[.65,1.2],[.45,1.75],[0,2]].map(([x,y]) => new THREE.Vector2(x,y)),20)
    const ghosts = Array.from({length:8}, () => { const g = mesh(shape, veil); for (const x of [-.22,.22]) mesh(new THREE.SphereGeometry(.11), new THREE.MeshBasicMaterial({ color:'#04222a' }), g).position.set(x,1.35,.55); return g }), l = lamp('#5ff0ff')
    return { dur: 3.6, tick: (k,t) => { ghosts.forEach((g,i) => { const a = i*.785+t*2.4, r = 2+Math.sin(k*Math.PI)*5; g.position.set(s.at.x+Math.cos(a)*r, .6+Math.sin(t*3+i)*.6+k*k*5, s.at.z+Math.sin(a)*r); g.rotation.y = -a; g.scale.setScalar(ease(k*4)*(1-k*k*k)+.001) })
      l.intensity = 80*Math.sin(k*Math.PI); return { orbit: -k*1.8, dist: .85, focus: s.at } } }
  }
  // Final Destiny: a colossal hourglass rises while the sky falls.
  const glass = add(new THREE.Group()), bronze = solid('#c9942a', { metalness:1, roughness:.25 })
  mesh(new THREE.LatheGeometry([[2.2,-3],[2,-2.4],[.25,0],[2,2.4],[2.2,3]].map(([x,y]) => new THREE.Vector2(x,y)),48), new THREE.MeshPhysicalMaterial({ color:'#ffd9b0', transparent:true, opacity:.28, roughness:.05, side:THREE.DoubleSide }), glass)
  for (const y of [-3.2,3.2]) mesh(new THREE.CylinderGeometry(2.7,2.7,.4,40), bronze, glass).position.y = y
  for (let i=0;i<4;i++) mesh(new THREE.CylinderGeometry(.14,.14,6.4,10), bronze, glass).position.set(Math.cos(i*1.571+.785)*2.5,0,Math.sin(i*1.571+.785)*2.5)
  const top = mesh(new THREE.ConeGeometry(1.7,2.2,32), glow('#ffb000',1.6), glass), pile = mesh(new THREE.ConeGeometry(1.9,2.4,32), glow('#ffb000',1.6), glass), stream = mesh(new THREE.CylinderGeometry(.08,.08,3,8), glow('#ffd35c',3), glass)
  top.rotation.x = Math.PI; stream.position.y = -1.4
  const fire = swarm(30, new THREE.DodecahedronGeometry(.45), glow('#ff4a00',2.5)), halos = [0,1,2].map(() => ring('#ff2a1a')), l = add(new THREE.PointLight('#ff2a1a',0,40)); l.position.y = 7
  return { dur: 6, tick: (k,t) => { glass.position.y = -5+9.5*ease(k*2.5); glass.rotation.y = t*.7; glass.rotation.z = Math.sin(t*14)*.04*(k>.55 ? 1 : 0)
    const sand = Math.min(1,k/.62); top.scale.setScalar(1-sand+.001); top.position.y = 1.3-sand*.6; pile.scale.setScalar(sand+.001); pile.position.y = -2.9+1.2*sand; stream.visible = sand<1
    fire.forEach((f,i) => { const p = (t*.55+i/30)%1; f.visible = k>.25; f.position.set(Math.sin(i*12.9)*11+p*4, 18*(1-p), Math.cos(i*7.7)*11); if (p>.96) { s.burst(f.position,'#ff7a00',5); s.shake(.6) } })
    halos.forEach((h,i) => { h.position.set(0,.5,0); wave(h,(k-.62-i*.07)/.3) }); l.intensity = 260*Math.sin(k*Math.PI)
    if (k>.62) once(() => { s.shake(7); s.burst(new THREE.Vector3(0,4,0),'#ffd35c',350) })
    return { orbit: ease(k)*Math.PI*2, dist: k>.62 ? 1.35 : 1.1, height: .55+k*.3, focus: new THREE.Vector3(0,4,0), roll: k>.62 ? Math.sin(t*40)*.025*(1-k) : 0 } } }
}
