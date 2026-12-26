/** The world itself unravels as heat rises from 0 to 3. */
import * as THREE from 'three'
export function makeTension(scene: THREE.Scene) {
  const embers = Array.from({length:240}, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.08,.08,.08), new THREE.MeshBasicMaterial({ color:new THREE.Color(4,1.4,.2) })); m.userData = { x:(Math.random()-.5)*26, z:(Math.random()-.5)*22, o:Math.random(), v:.05+Math.random()*.12 }; scene.add(m); return m })
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(14.8,14.8), new THREE.MeshBasicMaterial({ color:'#ff4a00' })); lava.rotation.x = -Math.PI/2; lava.position.y = -1.55; scene.add(lava)
  const stone = new THREE.MeshStandardMaterial({ color:'#4a3428', emissive:'#601800', flatShading:true })
  const rocks = Array.from({length:26}, (_,i) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.25+Math.random()*.6), stone); m.castShadow = true; m.userData = { a:i*.483, r:10.5+Math.random()*3, y:1+Math.random()*4 }; scene.add(m); return m })
  const bolt = new THREE.DirectionalLight('#d8c8ff', 0); bolt.position.set(6,12,-6); scene.add(bolt)
  const sky = [new THREE.Color('#1b100a'), new THREE.Color('#241006'), new THREE.Color('#2e0804'), new THREE.Color('#3a0208')]
  let level = 0
  return (heat: number, t: number, dt: number) => {
    level += (heat-level)*Math.min(1,dt*1.5)
    ;(scene.background as THREE.Color).copy(sky[Math.round(level)]); (scene.fog as THREE.Fog).color.copy(sky[Math.round(level)])
    embers.forEach((m,i) => { const u = m.userData; m.visible = i<level*80; const p = (u.o+t*u.v*(1+level*.6))%1; m.position.set(u.x+Math.sin(t+i)*level*.3, -1+p*11, u.z); m.scale.setScalar((1-p)*(1+level*.35)) })
    lava.visible = level>.5; (lava.material as THREE.MeshBasicMaterial).color.setRGB(level*(.9+Math.sin(t*(2+level))*.35), level*.12, 0)
    rocks.forEach((m,i) => { const u = m.userData, rise = Math.max(0,level-1.2); m.visible = rise>0; const a = u.a+t*.12*level; m.position.set(Math.cos(a)*u.r, -3+rise*(u.y+2)*.7+Math.sin(t*2+i)*.3, Math.sin(a)*u.r); m.rotation.set(t+i,t*.7,i) })
    // A slow double flash every few seconds: dramatic, never a strobe.
    const phase = t%4.5; bolt.intensity = level>2.5 && (phase<.12 || (phase>.45 && phase<.55)) ? 5 : 0
    return level
  }
}
