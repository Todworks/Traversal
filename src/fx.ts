/** Canvas particles and synth jingles. Purely cosmetic: never touches game state. */
type Bit = { x:number, y:number, vx:number, vy:number, life:number, size:number, color:string, spin:number, coin:boolean, to?:[number,number] }
let ctx: CanvasRenderingContext2D, bits: Bit[] = [], running = false, audio: AudioContext|undefined
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function attach(c: HTMLCanvasElement) {
  const size = () => { c.width = innerWidth; c.height = innerHeight }
  size(); addEventListener('resize',size); ctx = c.getContext('2d')!
  return { destroy: () => removeEventListener('resize',size) }
}
/** 0 calm, 1 uneasy, 2 danger, 3 mayhem. */
export const chaos = { level: 0 }
export function burst(x: number, y: number, colors: string[], n = 40, opts: { coin?: boolean, to?: [number,number], power?: number } = {}) {
  if (calm()) return
  n = Math.round(n*(1+chaos.level*.6)); opts = { ...opts, power: (opts.power ?? 1)*(1+chaos.level*.2) }
  for (let i=0;i<n;i++) { const a = Math.random()*6.3, v = (2+Math.random()*7)*(opts.power ?? 1)
    bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-4,life:60+Math.random()*50,size:4+Math.random()*7,color:colors[i%colors.length],spin:Math.random()*6,coin:!!opts.coin,to:opts.to}) }
  if (!running) { running = true; requestAnimationFrame(tick) }
}
export function confetti() { for (let i=0;i<7;i++) setTimeout(() => burst(Math.random()*innerWidth, innerHeight*.35, ['#ffd35c','#e2604a','#6fd0c0','#b98cf0','#fff'], 60, {power:1.4}), i*350) }
function tick() {
  ctx.clearRect(0,0,innerWidth,innerHeight)
  bits = bits.filter(b => --b.life>0)
  for (const b of bits) {
    if (b.to && b.life<60) { b.vx = (b.to[0]-b.x)*.12; b.vy = (b.to[1]-b.y)*.12 } else b.vy += .25
    b.x += b.vx; b.y += b.vy; b.spin += .2; ctx.fillStyle = b.color; ctx.beginPath()
    if (b.coin) ctx.ellipse(b.x,b.y,Math.abs(Math.cos(b.spin))*b.size+1,b.size,0,0,6.3); else ctx.rect(b.x,b.y,b.size,b.size*Math.abs(Math.sin(b.spin)))
    ctx.fill()
  }
  if (bits.length) requestAnimationFrame(tick); else running = false
}
export const vol = { sfx: 1, music: .4, heat: 0 }
let beat = 0, loop = 0
/** A tiny generative loop: heat (streaks, sudden death) makes it faster and higher. */
export function music() {
  if (loop) return
  const next = () => {
    if (vol.music && audio) { const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime
      o.type = 'sine'; o.frequency.value = [220,262,330,392,330,262,294,349][beat++%8]*(1+vol.heat*.25); v.gain.setValueAtTime(.06*vol.music,t); v.gain.exponentialRampToValueAtTime(.001,t+.3); o.connect(v).connect(audio.destination); o.start(); o.stop(t+.32) }
    loop = window.setTimeout(next, 320-vol.heat*60)
  }
  audio ??= new AudioContext(); next()
}
export function play(notes: number[], type: OscillatorType = 'triangle', gap = .07) {
  try { audio ??= new AudioContext()
    notes.forEach((f,i) => { const o = audio!.createOscillator(), v = audio!.createGain(), t = audio!.currentTime+i*gap
      o.type = type; o.frequency.value = f; v.gain.setValueAtTime(.1*vol.sfx+.001,t); v.gain.exponentialRampToValueAtTime(.001,t+.22); o.connect(v).connect(audio!.destination); o.start(t); o.stop(t+.25) })
  } catch {}
}

/** One-off voice: a pitch slide, optionally wobbling. */
function voice(from: number, to: number, dur: number, type: OscillatorType = 'sine', at = 0, wobble = 0) {
  const a = audio!, t = a.currentTime+at, o = a.createOscillator(), v = a.createGain()
  o.type = type; o.frequency.setValueAtTime(from,t); o.frequency.exponentialRampToValueAtTime(to,t+dur)
  if (wobble) { const l = a.createOscillator(), d = a.createGain(); l.frequency.value = wobble; d.gain.value = from*.12; l.connect(d).connect(o.frequency); l.start(t); l.stop(t+dur) }
  v.gain.setValueAtTime(.001,t); v.gain.exponentialRampToValueAtTime(.14*vol.sfx+.001,t+.04); v.gain.exponentialRampToValueAtTime(.001,t+dur)
  o.connect(v).connect(a.destination); o.start(t); o.stop(t+dur)
}
/** Filtered noise for impacts, rumbles and whooshes. */
function noise(dur: number, cutoff: number, at = 0, level = .35) {
  const a = audio!, t = a.currentTime+at, buf = a.createBuffer(1, a.sampleRate*dur, a.sampleRate), d = buf.getChannelData(0)
  for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1
  const s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain()
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = cutoff; v.gain.setValueAtTime(level*vol.sfx+.001,t); v.gain.exponentialRampToValueAtTime(.001,t+dur)
  s.connect(f).connect(v).connect(a.destination); s.start(t)
}
const SCORES: Record<string, () => void> = {
  reel: () => { for (let i=0;i<14;i++) noise(.04,3000,i*.09,.18); voice(330,660,.8,'triangle',.5) },
  drumroll: () => { for (let i=0;i<34;i++) noise(.05,400+i*40,i*.064,.12+i*.012); voice(80,320,2.1,'sawtooth') },
  impact: () => { noise(1.1,700,0,1); voice(130,28,1.3,'sine'); for (const f of [220,277,330,440]) voice(f,f,1.4,'sawtooth',.12) },
  shutter: () => { noise(.06,6000,0,.6); noise(.08,2500,.11,.5); [523,659,784,1047].forEach((f,i) => voice(f,f,.9,'sine',.3+i*.16)) },
  cheer: () => { noise(2.4,1800,0,.3); [523,659,784,1047,784,1047,1319].forEach((f,i) => voice(f,f,.45,'square',i*.13)) },
  neuro: () => { voice(180,90,2.4,'sawtooth',0,7); voice(187,96,2.4,'sine',0,5); voice(1400,300,1.6,'sine',.2,13) },
  doom: () => { for (let i=0;i<7;i++) { const at = i*.55; voice(196,190,1.1,'sine',at); voice(466,455,.7,'triangle',at); voice(62,40,.3,'sine',at+.2) }
    voice(55,440,3.6,'sawtooth',0,9); noise(2,900,1.8,.25); noise(2.2,260,3.7,1); voice(110,24,2,'sine',3.7); for (const f of [147,175,220,294]) voice(f,f*.98,2,'sawtooth',3.75) },
  mason: () => { for (let i=0;i<8;i++) { noise(.09,1800,i*.17); voice(210,150,.09,'square',i*.17) } },
  phantom: () => { voice(500,900,1.2,'sine',0,6); voice(900,300,1.4,'sine',.9,5); noise(2,600,0,.12) },
  meteor: () => { voice(1600,120,1.1,'sawtooth'); noise(1.6,500,1.1,.8); voice(90,30,1.4,'sine',1.1) },
  blackhole: () => { voice(600,25,2.6,'sawtooth',0,3); noise(2.4,200,0,.3) },
  midas: () => { [1047,1319,1568,2093,1568,2093,2637].forEach((f,i) => voice(f,f,.5,'triangle',i*.11)) },
  rewind: () => { for (let i=0;i<10;i++) voice(1500-i*90,200+i*40,.14,'square',i*.12) },
  titan: () => { for (let i=0;i<3;i++) { voice(420,620,.35,'square',i*.66); voice(620,420,.3,'square',i*.66+.33) } for (const at of [.3,1,1.7]) { noise(.6,180,at,.9); voice(75,28,.6,'sine',at) } },
  splitter: () => { noise(.35,5000,.4,.6); noise(1.4,250,.5,.8); voice(120,35,1.2,'sawtooth',.5) },
}
export function cast(id: string) { try { audio ??= new AudioContext(); SCORES[id]?.() } catch {} }
export function thud() { try { audio ??= new AudioContext(); noise(.35,160,0,.8); voice(80,30,.35) } catch {} }
export function heartbeat() { if (!audio) return; try { voice(72,42,.16); voice(62,38,.16,'sine',.2) } catch {} }
