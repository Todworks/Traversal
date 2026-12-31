/**
 * Developer tools are locked. In production they can only be opened if the build was given
 * VITE_DEV_KEY_HASH (see `npm run dev-key`), and unlocking lasts only for this browser tab.
 * This stops players and friends; it cannot stop someone who edits the game's code.
 */
const HASH: string = import.meta.env.VITE_DEV_KEY_HASH ?? ''
const local = import.meta.env.DEV
export const available = local || !!HASH
const read = () => { try { return sessionStorage.getItem('traversal-devkey') } catch { return null } }
export const dev = $state({ unlocked: false, prompt: false })

export async function hashKey(phrase: string) {
  const enc = new TextEncoder()
  const base = await crypto.subtle.importKey('raw', enc.encode(phrase), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name:'PBKDF2', hash:'SHA-256', salt: enc.encode('traversal-dev'), iterations: 310000 }, base, 256)
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2,'0')).join('')
}
let fails = 0
export async function unlock(phrase: string) {
  // Each wrong guess makes the next one slower.
  await new Promise(r => setTimeout(r, Math.min(30000, fails*fails*500)))
  const hash = await hashKey(phrase)
  if (!local && hash!==HASH) { fails++; return false }
  fails = 0; dev.unlocked = true; dev.prompt = false
  try { sessionStorage.setItem('traversal-devkey',phrase) } catch {}
  return true
}
export const lock = () => { dev.unlocked = false; try { sessionStorage.removeItem('traversal-devkey') } catch {} }
// After a reload in the same tab, prove the passphrase again.
const kept = read()
if (available && kept) hashKey(kept).then(h => { if (local || h==HASH) dev.unlocked = true })
