/** The wire protocol over WebRTC. PeerJS only introduces the devices. */
import Peer, { type DataConnection, type PeerOptions } from 'peerjs'
import type { Fx } from '../core/engine.ts'
import type { Intent, View } from '../core/match.ts'
import { COLORS, MODELS, TRAILS, HATS, FACES, PATTERNS, LANDINGS, type SeatLook } from '../game/cosmetics.ts'

export type Profile = SeatLook & { name: string }
/** `since` is when the phone went quiet (0 while connected). `open` lets a new phone take the seat. */
export type Seat = Profile & { token: string, online: boolean, since: number, open?: boolean }
export type PublicSeat = Omit<Seat,'token'>
export type Lobby = { seats: PublicSeat[], map: string, running: boolean }
export const TAUNTS = ['Nice one!','Oh no…','You’ll regret that','Hurry up!','Good game']
export type FxEvent = { t: Fx, text: string, n?: number, actor: number, card?: string }
export type ToHost = { type: 'join', token: string, profile: Profile } | { type: 'leave' } | { type: 'act', intent: Intent } | { type: 'say', i: number } | { type: 'pong' }
export type ToPhone = { type: 'lobby', you: number, lobby: Lobby } | { type: 'refused', reason: string } | { type: 'game', view: View, seats: PublicSeat[] } | { type: 'ping' } | { type: 'fx', e: FxEvent }

const PREFIX = 'traversal-game-', QUIET = 8000
/** A self-hosted matchmaking server can be set here; otherwise the free PeerJS one is used. */
function options(): PeerOptions { try { return JSON.parse(localStorage.getItem('traversal-peer') ?? '{}') } catch { return {} } }
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => LETTERS[n % LETTERS.length]).join('')

/** Messages from other devices are untrusted: keep only known, short values. */
function clean(p: Profile): Profile|null {
  const name = String(p?.name ?? '').replace(/[<>&]/g,'').trim().slice(0,12)
  if (!name || !Object.hasOwn(MODELS,p.model) || !COLORS.includes(p.color) || !Object.hasOwn(TRAILS,p.trail)) return null
  const pick = (table: object, v: string, d: string) => Object.hasOwn(table,v) ? v : d
  return { name, model: p.model, color: p.color, trail: p.trail, hat: pick(HATS,p.hat,'none'), face: pick(FACES,p.face,'none'), pattern: pick(PATTERNS,p.pattern,'solid'), landing: pick(LANDINGS,p.landing,'dust') }
}

type Table = {
  code: string, restore: Seat[], settings: () => { map: string }, running: () => boolean,
  changed: (seats: Seat[]) => void, status: (text: string) => void, act: (seat: number, intent: Intent) => void, sync: (seat: number) => void, said: (seat: number, text: string) => void,
}
export function host(t: Table) {
  const seats: Seat[] = t.restore.map(s => ({ ...s, online: false, since: Date.now() }))
  const links = new Map<string, DataConnection>(), seen = new Map<string, number>(), spoke = new Map<string, number>()
  let peer: Peer, closed = false, retries = 0
  const publicSeats = (): PublicSeat[] => seats.map(({ token, ...s }) => s)
  const send = (i: number, message: ToPhone) => { const c = links.get(seats[i]?.token); if (c?.open) c.send(message) }
  const publish = () => {
    const lobby: Lobby = { ...t.settings(), running: t.running(), seats: publicSeats() }
    seats.forEach((_,i) => send(i, { type:'lobby', you:i, lobby }))
    t.changed(seats.map(s => ({ ...s })))
  }
  function open() {
    peer = new Peer(PREFIX+t.code, options())
    peer.on('open', () => { retries = 0; t.status('ready') })
    peer.on('error', err => {
      // Right after a refresh the old session can still hold the room code for a moment.
      if (err.type=='unavailable-id' && ++retries<20) { peer.destroy(); t.status('Reclaiming the room…'); setTimeout(() => { if (!closed) open() }, 3000) }
      else t.status('Matchmaking is unreachable ('+err.type+'). Check the connection and reload.')
    })
    peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect() })
    peer.on('connection', accept)
  }
  function accept(c: DataConnection) {
    let token = ''
    const refuse = (reason: string) => c.send({ type:'refused', reason } satisfies ToPhone)
    const mine = () => links.get(token)===c ? seats.findIndex(s => s.token==token) : -1
    const bind = (id: string, i: number) => { token = id; links.set(id,c); seen.set(id,Date.now()); Object.assign(seats[i], { token:id, online:true, since:0, open:false }); publish(); if (t.running()) t.sync(i) }
    c.on('data', raw => {
      const m = raw as ToHost, i = mine()
      if (i>=0) { seen.set(token,Date.now()); if (!seats[i].online) { seats[i].online = true; seats[i].since = 0; publish(); if (t.running()) t.sync(i) } }
      if (m?.type=='act') { if (i>=0 && t.running()) t.act(i,m.intent) }
      else if (m?.type=='say') { const text = TAUNTS[m.i]; if (i>=0 && text && Date.now()-(spoke.get(token) ?? 0)>2500) { spoke.set(token,Date.now()); t.said(i,text) } }
      else if (m?.type=='leave') { if (i>=0 && !t.running()) { seats.splice(i,1); links.delete(token); publish() } }
      else if (m?.type=='join') {
        const id = String(m.token).slice(0,64), at = seats.findIndex(s => s.token==id)
        if (t.running()) {
          // Seats are fixed mid-match: owners return, or a new phone takes a seat the host opened.
          const i = at>=0 ? at : seats.findIndex(s => s.open)
          return i<0 ? refuse('A match is already running.') : bind(id,i)
        }
        const p = clean(m.profile); if (!p) return refuse('Please choose a name.')
        const others = seats.filter((_,i) => i!=at)
        if (at<0 && seats.length>=4) return refuse('The table is full.')
        if (others.some(s => s.name.toLowerCase()==p.name.toLowerCase())) return refuse('Someone already uses that name.')
        if (others.some(s => s.color==p.color)) return refuse('That color is taken.')
        if (at<0) seats.push({ ...p, token:id, online:true, since:0 }); else Object.assign(seats[at],p)
        bind(id, at<0 ? seats.length-1 : at)
      }
    })
  }
  const heartbeat = setInterval(() => {
    let dirty = false
    seats.forEach((s,i) => { send(i,{ type:'ping' }); if (s.online && Date.now()-(seen.get(s.token) ?? 0)>QUIET) { s.online = false; s.since = Date.now(); dirty = true } })
    if (dirty) publish()
  }, 2000)
  open()
  return {
    publish, send,
    broadcast: (message: ToPhone) => seats.forEach((_,i) => send(i,message)),
    kick: (i: number) => { const s = seats[i]; if (!s) return; send(i,{ type:'refused', reason:'The host removed your seat.' }); seats.splice(i,1); links.delete(s.token); publish() },
    release: (i: number) => { const s = seats[i]; if (!s) return; send(i,{ type:'refused', reason:'Your seat was handed to another phone.' }); links.delete(s.token); Object.assign(s, { token:'open-'+i, online:false, open:true }); publish() },
    close: () => { closed = true; clearInterval(heartbeat); peer.destroy() },
  }
}

export function join(code: string, receive: (m: Exclude<ToPhone,{type:'ping'}>) => void, status: (s: 'connecting'|'open'|'lost'|'noroom') => void) {
  const peer = new Peer(options())
  let link: DataConnection|undefined, timer = 0, closed = false, heard = Date.now()
  const retry = () => { if (closed) return; clearTimeout(timer); timer = window.setTimeout(() => connect(), 2500) }
  function connect(force = false) {
    if (closed || (link?.open && !force)) return
    if (peer.disconnected && !peer.destroyed) peer.reconnect()
    status('connecting'); heard = Date.now()
    const old = link; link = undefined; old?.close()
    const c = link = peer.connect(PREFIX+code, { reliable: true })
    c.on('open', () => { if (link===c) { heard = Date.now(); status('open') } })
    c.on('data', d => { if (link!==c) return; heard = Date.now(); const m = d as ToPhone; if (m.type=='ping') c.send({ type:'pong' } satisfies ToHost); else receive(m) })
    c.on('close', () => { if (link===c) { status('lost'); retry() } })
  }
  peer.on('open', () => connect())
  peer.on('error', err => { status(err.type=='peer-unavailable' ? 'noroom' : 'lost'); retry() })
  // The table pings every two seconds; silence means the link is dead even if nobody said so.
  const watch = setInterval(() => { if (peer.open && Date.now()-heard>QUIET) { status('lost'); connect(true) } }, 3000)
  const wake = () => { if (document.visibilityState=='visible' && Date.now()-heard>4000) connect(true) }
  document.addEventListener('visibilitychange', wake)
  return { send: (m: ToHost) => { if (link?.open) link.send(m) }, close: () => { closed = true; clearTimeout(timer); clearInterval(watch); document.removeEventListener('visibilitychange', wake); peer.destroy() } }
}
