/** Short-lived 3D events: coin showers, the thrown die, crumbling floors and portals. */
import * as THREE from 'three'
export type Fleeting = { obj: THREE.Object3D, start: number, dur: number, tick: (k: number, age: number) => void }
const now = () => performance.now()
const make = (obj: THREE.Object3D, dur: number, tick: Fleeting['tick']): Fleeting => ({ obj, dur, tick, start: now() })

export function coins(from: THREE.Vector3, to: () => THREE.Vector3): Fleeting {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color:'#ffc21a', metalness:1, roughness:.15, emissive:'#8a5a00' })
  const list = Array.from({length:34}, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.055,18), mat); m.userData = { v:new THREE.Vector3((Math.random()-.5)*5, 4+Math.random()*4, (Math.random()-.5)*5), d:Math.random()*.25 }; group.add(m); return m })
  return make(group, 1.9, (_,age) => { const end = to(); for (const m of list) { const { v, d } = m.userData, up = Math.min(age,.7)
    m.position.set(from.x+v.x*up, from.y+v.y*up-7*up*up, from.z+v.z*up)
    const home = Math.max(0,Math.min(1,(age-.7-d*2)/.6)); m.position.lerp(end, home*home); m.scale.setScalar(1-home*.6); m.visible = home<1
    m.rotation.set(age*9+d*20, age*6, 0) } })
}

export function die(n: number): Fleeting {
  const face = (v: number) => { const el = document.createElement('canvas'); el.width = el.height = 128; const c = el.getContext('2d')!; c.fillStyle = '#fff6df'; c.fillRect(0,0,128,128); c.fillStyle = '#2a1b12'
    const P = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][v-1]; for (const i of P) { c.beginPath(); c.arc(30+(i%3)*34, 30+(i/3|0)*34, 13, 0, 7); c.fill() }
    const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshPhysicalMaterial({ map:t, roughness:.3, clearcoat:1 }) }
  const cube = new THREE.Mesh(new THREE.BoxGeometry(2.4,2.4,2.4), [2,5,1,6,3,4].map(face)); cube.castShadow = true
  const rest = [[0,0,0],[0,0,Math.PI/2],[-Math.PI/2,0,0],[Math.PI/2,0,0],[0,0,-Math.PI/2],[Math.PI,0,0]][n-1]
  return make(cube, 2.1, (k,age) => { const f = Math.min(1,age/.95), left = Math.pow(1-f,2)
    cube.position.set(-left*9, 1.6+left*9+Math.abs(Math.sin(f*Math.PI*3))*(1-f)*2.5, left*4)
    cube.rotation.set(rest[0]+left*14, rest[1]+left*11, rest[2]+left*7); cube.scale.setScalar(k>.88 ? (1-k)/.12+.001 : 1) })
}

export function crumble(at: THREE.Vector3, color: string): Fleeting {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color, roughness:.8, flatShading:true })
  const bits = Array.from({length:12}, (_,i) => { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(.2+Math.random()*.16), mat); m.position.copy(at).add(new THREE.Vector3((i%4)*.22-.33, 0, (i/4|0)*.3-.3)); m.userData.v = new THREE.Vector3((Math.random()-.5)*2.4, 1+Math.random()*3, (Math.random()-.5)*2.4); group.add(m); return m })
  let last = 0
  return make(group, 1.4, (_,age) => { const dt = age-last; last = age; for (const m of bits) { m.userData.v.y -= 15*dt; m.position.addScaledVector(m.userData.v,dt); m.rotation.x += dt*7; m.rotation.z += dt*5 } })
}

export function portal(at: THREE.Vector3, color: string): Fleeting {
  const group = new THREE.Group()
  const rings = [0,1,2,3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(.6,.06,8,40), new THREE.MeshBasicMaterial({ color:new THREE.Color(color).multiplyScalar(3), transparent:true })); m.rotation.x = Math.PI/2; group.add(m); return m })
  group.position.copy(at)
  return make(group, .9, k => rings.forEach((r,i) => { const p = Math.min(1,Math.max(0,k*1.5-i*.12)); r.position.y = p*2.2; r.scale.setScalar(1.3-p); r.rotation.z = p*9; (r.material as THREE.MeshBasicMaterial).opacity = 1-p }))
}
