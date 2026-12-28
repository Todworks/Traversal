/** Stage 2: the lobby's wire protocol over WebRTC (PeerJS only introduces the devices). */
import Peer, { type DataConnection, type PeerOptions } from 'peerjs'
import type { Intent, View } from '../core/match.ts'
import { COLORS, MODELS, TRAILS, type Model } from '../game/cosmetics.ts'

export type Profile = { name: string, model: Model, color: string, trail: string }
export type Seat = Profile & { token: string, online: boolean }
export type Lobby = { seats: Omit<Seat,'token'>[], map: string, beyond: boolean, running: boolean }
export type ToHost = { type: 'join', token: string, profile: Profile } | { type: 'leave' } | { type: 'act', intent: Intent }
export type ToPhone = { type: 'lobby', you: number, lobby: Lobby } | { type: 'refused', reason: string } | { type: 'game', view: View, seats: Omit<Seat,'token'>[] }

const PREFIX = 'traversal-game-'
/** A self-hosted matchmaking server can be set here; otherwise the free PeerJS one is used. */
function options(): PeerOptions { try { return JSON.parse(localStorage.getItem('traversal-peer') ?? '{}') } catch { return {} } }
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => LETTERS[n % LETTERS.length]).join('')

/** Messages from other devices are untrusted: keep only known, short values. */
function clean(p: Profile): Profile|null {
  const name = String(p?.name ?? '').replace(/[<>&]/g,'').trim().slice(0,12)
  if (!name || !Object.hasOwn(MODELS,p.model) || !COLORS.includes(p.color) || !Object.hasOwn(TRAILS,p.trail)) return null
  return { name, model: p.model, color: p.color, trail: p.trail }
}

export function host(code: string, settings: () => { map: string, beyond: boolean }, changed: (seats: Seat[]) => void, status: (text: string) => void,
  match: { running: () => boolean, act: (seat: number, intent: Intent) => void, sync: (seat: number) => void }) {
  const peer = new Peer(PREFIX+code, options())
  const seats: Seat[] = [], links = new Map<string, DataConnection>()
  const publish = () => {
    const lobby: Lobby = { ...settings(), running: match.running(), seats: seats.map(({ token, ...s }) => s) }
    for (const [token,c] of links) if (c.open) c.send({ type:'lobby', you: seats.findIndex(s => s.token==token), lobby } satisfies ToPhone)
    changed(seats.map(s => ({ ...s })))
  }
  peer.on('open', () => status('ready'))
  peer.on('error', err => status(err.type=='unavailable-id' ? 'That room code is taken. Reload for a new one.' : 'Matchmaking is unreachable ('+err.type+'). Check the connection and reload.'))
  peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect() })
  peer.on('connection', c => {
    let token = ''
    const refuse = (reason: string) => c.send({ type:'refused', reason } satisfies ToPhone)
    c.on('data', raw => {
      const m = raw as ToHost
      if (m?.type=='act') { const i = seats.findIndex(s => s.token==token); if (i>=0 && links.get(token)===c && match.running()) match.act(i, m.intent); return }
      // Once a match starts, seats are fixed: only their owners may come back.
      if (match.running()) {
        if (m?.type!='join') return
        const id = String(m.token).slice(0,64), i = seats.findIndex(s => s.token==id)
        if (i<0) return refuse('A match is already running.')
        token = id; links.set(id,c); seats[i].online = true; publish(); return match.sync(i)
      }
      if (m?.type=='leave') { const i = seats.findIndex(s => s.token==token); if (i>=0) seats.splice(i,1); links.delete(token); return publish() }
      if (m?.type!='join') return
      const p = clean(m.profile); if (!p) return refuse('Please choose a name.')
      const id = String(m.token).slice(0,64), at = seats.findIndex(s => s.token==id), others = seats.filter((_,i) => i!=at)
      if (at<0 && seats.length>=4) return refuse('The table is full.')
      if (others.some(s => s.name.toLowerCase()==p.name.toLowerCase())) return refuse('Someone already uses that name.')
      if (others.some(s => s.color==p.color)) return refuse('That color is taken.')
      token = id; links.set(id,c)
      if (at<0) seats.push({ ...p, token: id, online: true }); else seats[at] = { ...p, token: id, online: true }
      publish()
    })
    c.on('close', () => { const s = seats.find(x => x.token==token); if (s && links.get(token)===c) { s.online = false; publish() } })
  })
  // A locked phone does not always say goodbye, so watch each connection's state.
  const watch = setInterval(() => { let dirty = false; for (const s of seats) { const state = links.get(s.token)?.peerConnection?.connectionState, on = state!='disconnected' && state!='failed' && state!='closed' && !!links.get(s.token)?.open; if (on!=s.online) { s.online = on; dirty = true } } if (dirty) publish() }, 2000)
  const send = (i: number, message: ToPhone) => { const c = links.get(seats[i]?.token); if (c?.open) c.send(message) }
  return { publish, send, kick: (i: number) => { const s = seats[i]; if (!s) return; const c = links.get(s.token); seats.splice(i,1); links.delete(s.token); c?.send({ type:'refused', reason:'The host removed your seat.' } satisfies ToPhone); publish() }, close: () => { clearInterval(watch); peer.destroy() } }
}

// The host leaves a match by sending a fresh lobby, which returns phones to the waiting screen.
export function join(code: string, receive: (m: ToPhone) => void, status: (s: 'connecting'|'open'|'lost'|'noroom') => void) {
  const peer = new Peer(options())
  let link: DataConnection|undefined, timer = 0, closed = false
  const retry = () => { if (closed) return; clearTimeout(timer); timer = window.setTimeout(connect, 2500) }
  function connect() {
    if (closed || link?.open) return
    if (peer.disconnected && !peer.destroyed) peer.reconnect()
    status('connecting')
    link?.close()
    link = peer.connect(PREFIX+code, { reliable: true })
    link.on('open', () => status('open'))
    link.on('data', d => receive(d as ToPhone))
    link.on('close', () => { status('lost'); retry() })
  }
  peer.on('open', connect)
  peer.on('error', err => { status(err.type=='peer-unavailable' ? 'noroom' : 'lost'); retry() })
  const wake = () => { if (document.visibilityState=='visible' && !link?.open) connect() }
  document.addEventListener('visibilitychange', wake)
  return { send: (m: ToHost) => { if (link?.open) link.send(m) }, close: () => { closed = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); peer.destroy() } }
}
