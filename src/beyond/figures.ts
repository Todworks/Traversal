/** Sculpted miniatures, built from primitives. Feet at y = 0, facing +z. */
import * as THREE from 'three'
import type { Model } from '../game/cosmetics.ts'
export function makeFigure(model: Model, color: string) {
  const g = new THREE.Group()
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness:.25, clearcoat:1, metalness:.15 })
  const gold = new THREE.MeshStandardMaterial({ color:'#e8bd62', metalness:1, roughness:.2 })
  const white = new THREE.MeshStandardMaterial({ color:'#fff6df' }), ink = new THREE.MeshStandardMaterial({ color:'#140b06', roughness:.2 })
  const add = (geo: THREE.BufferGeometry, x=0, y=0, z=0, m: THREE.Material = paint) => { const o = new THREE.Mesh(geo,m); o.position.set(x,y,z); o.castShadow = true; g.add(o); return o }
  const turn = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([x,y]) => new THREE.Vector2(x,y)), 28)
  const ball = (r: number) => new THREE.SphereGeometry(r,24,18), cone = (r: number, h: number, s=20) => new THREE.ConeGeometry(r,h,s), tube = (a: number, b: number, h: number) => new THREE.CylinderGeometry(a,b,h,24)
  const eyes = (y: number, z: number, gap = .11) => { for (const x of [-gap,gap]) { add(ball(.065),x,y,z,white); add(ball(.035),x,y,z+.052,ink) } }
  add(turn([[0,0],[.44,0],[.44,.09],[.36,.16],[0,.16]]))
  add(new THREE.TorusGeometry(.4,.025,8,32),0,.1,0,gold).rotation.x = Math.PI/2
  const body = () => add(turn([[0,.14],[.32,.14],[.22,.35],[.14,.7],[.24,.76],[0,.8]]))
  if (model=='pawn') { body(); add(ball(.28),0,1,0); eyes(1.04,.24) }
  if (model=='knight') { body(); add(tube(.14,.2,.5),0,.92,-.03).rotation.x = .25; add(new THREE.CapsuleGeometry(.17,.36,6,16),0,1.2,.14).rotation.x = 1.9; for (const x of [-.11,.11]) add(cone(.07,.22),x,1.43,-.02); for (let i=0;i<4;i++) add(cone(.08,.2,4),0,1.3-i*.14,-.2-i*.015,gold).rotation.x = -1.2; eyes(1.27,.17,.14) }
  if (model=='crown') { body(); add(ball(.24),0,.98,0); add(tube(.24,.21,.14),0,1.2,0,gold); for (let i=0;i<6;i++) add(cone(.06,.22,8),Math.cos(i*1.047)*.2,1.37,Math.sin(i*1.047)*.2,gold); eyes(1,.2,.09) }
  if (model=='cat') { add(turn([[0,.14],[.3,.14],[.32,.35],[.18,.68],[0,.74]])); add(ball(.3),0,.95,0); for (const x of [-.18,.18]) add(cone(.11,.26,4),x,1.25,0).rotation.z = -x*1.6; add(new THREE.TorusGeometry(.28,.06,8,24,4),.18,.4,-.3).rotation.y = 1.2; eyes(.99,.26); add(ball(.035),0,.9,.3,gold) }
  if (model=='ghost') { add(turn([[0,.2],[.36,.2],[.3,.4],[.33,.85],[.26,1.15],[0,1.3]])); eyes(.98,.3,.13); add(ball(.07),0,.76,.31,ink) }
  if (model=='rocket') { add(turn([[0,.28],[.2,.28],[.3,.6],[.28,.95],[.16,1.25],[0,1.45]])); for (let i=0;i<3;i++) { const a = i*2.094; add(new THREE.BoxGeometry(.06,.42,.24),Math.sin(a)*.33,.36,Math.cos(a)*.33,gold).rotation.y = a } add(ball(.11),0,.85,.24,white); add(cone(.14,.2),0,.2,0,new THREE.MeshBasicMaterial({ color:new THREE.Color(4,1.5,.2) })).rotation.x = Math.PI }
  if (model=='mushroom') { add(tube(.17,.24,.65),0,.46,0,white); add(new THREE.SphereGeometry(.48,28,16,0,6.283,0,1.571),0,.76,0); for (let i=0;i<6;i++) add(ball(.07),Math.cos(i*1.047)*.33,1.08,Math.sin(i*1.047)*.33,white); add(ball(.08),0,1.23,0,white); eyes(.6,.2,.09) }
  if (model=='tower') { add(tube(.24,.32,.85),0,.56,0); add(tube(.34,.3,.18),0,1.07,0); for (let i=0;i<5;i++) add(new THREE.BoxGeometry(.14,.18,.14),Math.cos(i*1.257)*.26,1.25,Math.sin(i*1.257)*.26); add(new THREE.BoxGeometry(.13,.22,.05),0,.3,.3,ink); eyes(.75,.26,.09) }
  g.scale.setScalar(1)
  return g as THREE.Group & { userData: Record<string, any> }
}
